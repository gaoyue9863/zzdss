import fs from 'node:fs'
import { createRequire } from 'node:module'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'

const require = createRequire(import.meta.url)
const occtFactory = require('occt-import-js')

const stlBuf = fs.readFileSync(new URL('../public/samples/cube.stl', import.meta.url))
const geo = new STLLoader().parse(
  stlBuf.buffer.slice(stlBuf.byteOffset, stlBuf.byteOffset + stlBuf.byteLength),
)
if (!geo.getAttribute('position')?.count) throw new Error('STL parse failed')

const occt = await occtFactory()
const stepBuf = fs.readFileSync(new URL('../public/samples/cube.step', import.meta.url))
const result = occt.ReadStepFile(new Uint8Array(stepBuf), null)
if (!result?.success || !result.meshes?.length) throw new Error('STEP parse failed')

console.log(
  JSON.stringify({
    stlTriangles: geo.getAttribute('position').count / 3,
    stepMeshes: result.meshes.length,
    stepTriangles: result.meshes[0].index.array.length / 3,
    ok: true,
  }),
)
