import fs from 'node:fs'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'

const stlBuf = fs.readFileSync(new URL('../public/samples/cube.stl', import.meta.url))
const geo = new STLLoader().parse(
  stlBuf.buffer.slice(stlBuf.byteOffset, stlBuf.byteOffset + stlBuf.byteLength),
)
if (!geo.getAttribute('position')?.count) throw new Error('STL parse failed')

console.log(
  JSON.stringify({
    stlTriangles: geo.getAttribute('position').count / 3,
    frontend: 'MIT (no occt-import-js)',
    ok: true,
  }),
)
