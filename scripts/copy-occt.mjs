import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'node_modules', 'occt-import-js', 'dist')
const occtOut = join(root, 'public', 'occt')
const licOut = join(root, 'public', 'licenses')

mkdirSync(occtOut, { recursive: true })
mkdirSync(licOut, { recursive: true })

for (const name of ['occt-import-js.js', 'occt-import-js.wasm']) {
  copyFileSync(join(dist, name), join(occtOut, name))
}
for (const name of ['license.occt.txt', 'license.occt-import-js.txt']) {
  copyFileSync(join(dist, name), join(licOut, name))
}
console.log('Copied occt-import-js assets to public/')
