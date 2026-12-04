import type { ModelFormat } from './types'

const STL_EXT = new Set(['.stl'])
const GLTF_EXT = new Set(['.gltf', '.glb'])
const STEP_EXT = new Set(['.step', '.stp'])

export type DetectedKind = 'stl' | 'gltf' | 'step' | null

export function detectKind(fileName: string): DetectedKind {
  const lower = fileName.toLowerCase()
  const dot = lower.lastIndexOf('.')
  if (dot < 0) return null
  const ext = lower.slice(dot)
  if (STL_EXT.has(ext)) return 'stl'
  if (GLTF_EXT.has(ext)) return 'gltf'
  if (STEP_EXT.has(ext)) return 'step'
  return null
}

/** Fallback when extension is missing/misleading. */
export function sniffKind(fileName: string, buffer: ArrayBuffer): DetectedKind {
  const byName = detectKind(fileName)
  if (byName) return byName
  if (buffer.byteLength === 0) return null

  const headBytes = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 256))
  const head = new TextDecoder('latin1').decode(headBytes).trimStart()

  if (head.startsWith('ISO-10303-21')) return 'step'
  if (/^solid(\s|$)/i.test(head) && !head.includes('\0')) return 'stl'
  if (head.startsWith('glTF')) return 'gltf'

  if (buffer.byteLength >= 84) {
    const view = new DataView(buffer)
    const tris = view.getUint32(80, true)
    if (tris > 0 && buffer.byteLength === 84 + tris * 50) return 'stl'
  }

  return null
}

export function formatLabel(format: ModelFormat): string {
  if (format === 'stl') return 'STL'
  if (format === 'gltf') return 'glTF'
  return 'STEP→STL'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
