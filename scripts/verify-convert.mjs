import fs from 'node:fs'
import { meshesToBinaryStl } from '../server/src/toStl.mjs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const occt = await require('../server/node_modules/occt-import-js')()
const step = fs.readFileSync(new URL('../public/samples/cube.step', import.meta.url))
const result = occt.ReadStepFile(new Uint8Array(step), null)
if (!result?.success || !result.meshes?.length) throw new Error('STEP failed')
const stl = meshesToBinaryStl(result.meshes)
if (stl.length < 84) throw new Error('STL too small')
console.log(JSON.stringify({
  stepMeshes: result.meshes.length,
  stlBytes: stl.length,
  triangles: stl.readUInt32LE(80),
  ok: true,
}))
