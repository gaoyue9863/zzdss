import cors from 'cors'
import express from 'express'
import { createRequire } from 'node:module'
import multer from 'multer'
import { meshesToBinaryStl } from './toStl.mjs'

const require = createRequire(import.meta.url)
const occtFactory = require('occt-import-js')

const PORT = Number(process.env.PORT || 8787)
const MAX_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 80 * 1024 * 1024)

const app = express()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
})

let occtPromise = null

function getOcct() {
  if (!occtPromise) {
    occtPromise = occtFactory()
  }
  return occtPromise
}

app.use(cors())

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'zzdss-step-converter',
    engine: 'occt-import-js',
    license: 'LGPL-2.1 (server-side STEP)',
  })
})

/**
 * POST /api/convert/step
 * multipart field "file" → binary STL
 */
app.post('/api/convert/step', upload.single('file'), async (req, res) => {
  try {
    const file = req.file
    if (!file?.buffer?.length) {
      res.status(400).json({ ok: false, message: '缺少 STEP 文件（multipart 字段名: file）' })
      return
    }

    const name = (file.originalname || 'model.step').toLowerCase()
    if (!name.endsWith('.step') && !name.endsWith('.stp')) {
      // Still try if content looks like STEP
      const head = file.buffer.subarray(0, 32).toString('latin1')
      if (!head.includes('ISO-10303-21')) {
        res.status(400).json({
          ok: false,
          message: '请上传 .step / .stp 文件',
        })
        return
      }
    }

    const occt = await getOcct()
    const result = occt.ReadStepFile(new Uint8Array(file.buffer), {
      linearUnit: 'millimeter',
      linearDeflectionType: 'bounding_box_ratio',
      linearDeflection: 0.001,
      angularDeflection: 0.5,
    })

    const meshes = (result?.meshes || []).filter(
      (m) => m?.attributes?.position?.array?.length && m?.index?.array?.length,
    )

    if (!result?.success || !meshes.length) {
      res.status(422).json({
        ok: false,
        message: 'STEP 解析失败或无可三角化几何',
      })
      return
    }

    // Fallback looser tessellation if first pass somehow empty (already filtered)
    const stl = meshesToBinaryStl(meshes)
    const outName = (file.originalname || 'model.step').replace(
      /\.(step|stp)$/i,
      '.stl',
    )

    res.setHeader('Content-Type', 'model/stl')
    res.setHeader('Content-Disposition', `attachment; filename="${outName}"`)
    res.setHeader('X-ZZDSS-Mesh-Count', String(meshes.length))
    res.setHeader(
      'X-ZZDSS-Triangle-Count',
      String(Math.floor(stl.length > 84 ? (stl.readUInt32LE(80)) : 0)),
    )
    res.send(stl)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    console.error('[convert]', detail)
    res.status(500).json({ ok: false, message: `转换出错：${detail}` })
  }
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ZZDSS STEP converter listening on http://0.0.0.0:${PORT}`)
  console.log(`  POST /api/convert/step  (multipart field: file)`)
  console.log(`  GET  /api/health`)
  console.log(`  LGPL: occt-import-js runs only on this server, not in the browser.`)
  // Warm WASM
  getOcct()
    .then(() => console.log('  occt-import-js ready'))
    .catch((err) => console.error('  occt preload failed', err))
})
