import type { ModelFormat } from './types'

const STEP_EXT = new Set(['.step', '.stp'])
const STL_EXT = new Set(['.stl'])

export function detectFormat(fileName: string): ModelFormat | null {
  const lower = fileName.toLowerCase()
  const dot = lower.lastIndexOf('.')
  if (dot < 0) return null
  const ext = lower.slice(dot)
  if (STEP_EXT.has(ext)) return 'step'
  if (STL_EXT.has(ext)) return 'stl'
  return null
}

/** Fallback when extension is missing/misleading (e.g. exported CAD blobs). */
export function sniffFormat(
  fileName: string,
  buffer: ArrayBuffer,
): ModelFormat | null {
  const byName = detectFormat(fileName)
  if (byName) return byName
  if (buffer.byteLength === 0) return null

  const headBytes = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 256))
  const head = new TextDecoder('latin1').decode(headBytes).trimStart()

  if (head.startsWith('ISO-10303-21')) return 'step'
  if (/^solid(\s|$)/i.test(head) && !head.includes('\0')) return 'stl'

  // Binary STL: 80-byte header + uint32 triangle count + 50 bytes/tri
  if (buffer.byteLength >= 84) {
    const view = new DataView(buffer)
    const tris = view.getUint32(80, true)
    if (tris > 0 && buffer.byteLength === 84 + tris * 50) return 'stl'
  }

  return null
}

export function formatLabel(format: ModelFormat): string {
  return format === 'step' ? 'STEP' : 'STL'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
