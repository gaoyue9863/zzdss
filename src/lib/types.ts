import type { BufferGeometry, ColorRepresentation } from 'three'

export type ModelFormat = 'stl' | 'gltf' | 'step-converted'

export type LoadedMesh = {
  id: string
  name: string
  geometry: BufferGeometry
  color?: ColorRepresentation
}

export type LoadSuccess = {
  ok: true
  format: ModelFormat
  fileName: string
  meshes: LoadedMesh[]
  triangleCount: number
}

export type LoadFailure = {
  ok: false
  fileName: string
  message: string
}

export type LoadResult = LoadSuccess | LoadFailure

export type ViewerStatus =
  | { kind: 'idle' }
  | { kind: 'loading'; fileName: string }
  | { kind: 'ready'; model: LoadSuccess }
  | { kind: 'error'; fileName: string; message: string }
