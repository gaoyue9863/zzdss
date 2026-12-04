import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
} from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { detectFormat } from './format'
import { getOcctModule, type OcctMesh } from './occt'
import type { LoadResult, LoadedMesh } from './types'

function countTriangles(meshes: LoadedMesh[]): number {
  return meshes.reduce((sum, mesh) => {
    const index = mesh.geometry.getIndex()
    if (index) return sum + index.count / 3
    const pos = mesh.geometry.getAttribute('position')
    return sum + (pos ? pos.count / 3 : 0)
  }, 0)
}

function meshFromOcct(mesh: OcctMesh, index: number): LoadedMesh {
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(mesh.attributes.position.array, 3),
  )
  if (mesh.attributes.normal?.array?.length) {
    geometry.setAttribute(
      'normal',
      new Float32BufferAttribute(mesh.attributes.normal.array, 3),
    )
  } else {
    geometry.computeVertexNormals()
  }
  geometry.setIndex(mesh.index.array)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()

  const color =
    mesh.color && mesh.color.length >= 3
      ? new Color(mesh.color[0], mesh.color[1], mesh.color[2])
      : undefined

  return {
    id: `step-${index}`,
    name: mesh.name?.trim() || `Mesh ${index + 1}`,
    geometry,
    color,
  }
}

async function loadStep(buffer: ArrayBuffer, fileName: string): Promise<LoadResult> {
  try {
    const occt = await getOcctModule()
    const result = occt.ReadStepFile(new Uint8Array(buffer), {
      linearUnit: 'millimeter',
      linearDeflectionType: 'bounding_box_ratio',
      linearDeflection: 0.001,
      angularDeflection: 0.5,
    })

    if (!result?.success || !result.meshes?.length) {
      return {
        ok: false,
        fileName,
        message:
          'STEP 解析失败：文件可能损坏、为空，或不包含可三角化实体几何。',
      }
    }

    const meshes = result.meshes.map(meshFromOcct)
    return {
      ok: true,
      format: 'step',
      fileName,
      meshes,
      triangleCount: Math.round(countTriangles(meshes)),
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      fileName,
      message: `STEP 加载出错：${detail}`,
    }
  }
}

async function loadStl(buffer: ArrayBuffer, fileName: string): Promise<LoadResult> {
  try {
    const loader = new STLLoader()
    const geometry = loader.parse(buffer)

    if (!geometry.getAttribute('position')?.count) {
      return {
        ok: false,
        fileName,
        message: 'STL 解析失败：未找到有效顶点数据。',
      }
    }

    if (!geometry.getAttribute('normal')) {
      geometry.computeVertexNormals()
    }

    // STLLoader may return non-indexed geometry; ensure clean bounds.
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()

    // Clone attributes into a fresh BufferGeometry for disposal safety.
    const clean = new BufferGeometry()
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    clean.setAttribute(
      'position',
      new BufferAttribute(
        (position.array as Float32Array).slice(),
        position.itemSize,
      ),
    )
    if (normal) {
      clean.setAttribute(
        'normal',
        new BufferAttribute(
          (normal.array as Float32Array).slice(),
          normal.itemSize,
        ),
      )
    }
    clean.computeBoundingBox()
    clean.computeBoundingSphere()
    geometry.dispose()

    const meshes: LoadedMesh[] = [
      {
        id: 'stl-0',
        name: fileName,
        geometry: clean,
        color: new Color('#c4ced8'),
      },
    ]

    return {
      ok: true,
      format: 'stl',
      fileName,
      meshes,
      triangleCount: Math.round(countTriangles(meshes)),
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      fileName,
      message: `STL 加载出错：${detail}`,
    }
  }
}

export async function loadModelFile(file: File): Promise<LoadResult> {
  const format = detectFormat(file.name)
  if (!format) {
    return {
      ok: false,
      fileName: file.name,
      message: '不支持的格式。请选择 .step / .stp 或 .stl 文件。',
    }
  }

  const buffer = await file.arrayBuffer()
  if (buffer.byteLength === 0) {
    return {
      ok: false,
      fileName: file.name,
      message: '文件为空，无法预览。',
    }
  }

  return format === 'step'
    ? loadStep(buffer, file.name)
    : loadStl(buffer, file.name)
}

export async function loadModelFromUrl(
  url: string,
  fileName: string,
): Promise<LoadResult> {
  const format = detectFormat(fileName)
  if (!format) {
    return {
      ok: false,
      fileName,
      message: '不支持的格式。',
    }
  }

  try {
    const response = await fetch(url)
    if (!response.ok) {
      return {
        ok: false,
        fileName,
        message: `无法获取示例文件（HTTP ${response.status}）。`,
      }
    }
    const buffer = await response.arrayBuffer()
    const file = new File([buffer], fileName)
    return loadModelFile(file)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      fileName,
      message: `示例加载失败：${detail}`,
    }
  }
}
