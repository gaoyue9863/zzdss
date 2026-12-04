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

export function formatLabel(format: ModelFormat): string {
  return format === 'step' ? 'STEP' : 'STL'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
