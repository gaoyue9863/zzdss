/**
 * Build a binary STL buffer from occt-import-js mesh JSON.
 * @param {Array<{ attributes: { position: { array: number[] }, normal?: { array: number[] } }, index: { array: number[] } }>} meshes
 */
export function meshesToBinaryStl(meshes) {
  let triCount = 0
  for (const mesh of meshes) {
    triCount += Math.floor((mesh.index?.array?.length || 0) / 3)
  }

  const buffer = Buffer.alloc(84 + triCount * 50)
  buffer.write('ZZDSS STEP→STL (occt-import-js)', 0, 'ascii')
  buffer.writeUInt32LE(triCount, 80)

  let offset = 84
  for (const mesh of meshes) {
    const pos = mesh.attributes.position.array
    const nrm = mesh.attributes.normal?.array
    const idx = mesh.index.array
    for (let t = 0; t < idx.length; t += 3) {
      const i0 = idx[t] * 3
      const i1 = idx[t + 1] * 3
      const i2 = idx[t + 2] * 3

      let nx = 0
      let ny = 0
      let nz = 0
      if (nrm?.length) {
        nx = (nrm[i0] + nrm[i1] + nrm[i2]) / 3
        ny = (nrm[i0 + 1] + nrm[i1 + 1] + nrm[i2 + 1]) / 3
        nz = (nrm[i0 + 2] + nrm[i1 + 2] + nrm[i2 + 2]) / 3
      } else {
        const ax = pos[i1] - pos[i0]
        const ay = pos[i1 + 1] - pos[i0 + 1]
        const az = pos[i1 + 2] - pos[i0 + 2]
        const bx = pos[i2] - pos[i0]
        const by = pos[i2 + 1] - pos[i0 + 1]
        const bz = pos[i2 + 2] - pos[i0 + 2]
        nx = ay * bz - az * by
        ny = az * bx - ax * bz
        nz = ax * by - ay * bx
        const len = Math.hypot(nx, ny, nz) || 1
        nx /= len
        ny /= len
        nz /= len
      }

      buffer.writeFloatLE(nx, offset)
      buffer.writeFloatLE(ny, offset + 4)
      buffer.writeFloatLE(nz, offset + 8)
      offset += 12

      for (const base of [i0, i1, i2]) {
        buffer.writeFloatLE(pos[base], offset)
        buffer.writeFloatLE(pos[base + 1], offset + 4)
        buffer.writeFloatLE(pos[base + 2], offset + 8)
        offset += 12
      }
      buffer.writeUInt16LE(0, offset)
      offset += 2
    }
  }

  return buffer
}
