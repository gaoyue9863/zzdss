import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
} from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { sniffFormat } from './format'
import { getOcctModule, type OcctMesh } from './occt'
import type { LoadResult, LoadedMesh, ModelFormat } from './types'

function countTriangles(meshes: LoadedMesh[]): number {
  return meshes.reduce((sum, mesh) => {
    const index = mesh.geometry.getIndex()
    if (index) return sum + index.count / 3
    const pos = mesh.geometry.getAttribute('position')
    return sum + (pos ? pos.count / 3 : 0)
  }, 0)
}

function isUsableOcctMesh(mesh: OcctMesh | undefined): mesh is OcctMesh {
  return Boolean(
    mesh?.attributes?.position?.array?.length && mesh?.index?.array?.length,
  )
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
  geometry.setIndex(Array.from(mesh.index.array))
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

const STEP_PARAM_TRIES: Array<Record<string, unknown> | null> = [
  {
    linearUnit: 'millimeter',
    linearDeflectionType: 'bounding_box_ratio',
    linearDeflection: 0.001,
    angularDeflection: 0.5,
  },
  {
    linearUnit: 'millimeter',
    linearDeflectionType: 'bounding_box_ratio',
    linearDeflection: 0.01,
    angularDeflection: 1.0,
  },
  null,
]

async function loadStep(buffer: ArrayBuffer, fileName: string): Promise<LoadResult> {
  try {
    const occt = await getOcctModule()
    const bytes = new Uint8Array(buffer)

    let lastSuccess = false
    let meshes: LoadedMesh[] = []

    for (const params of STEP_PARAM_TRIES) {
      const result = occt.ReadStepFile(bytes, params)
      lastSuccess = Boolean(result?.success)
      const usable = (result?.meshes ?? []).filter(isUsableOcctMesh)
      if (lastSuccess && usable.length) {
        meshes = usable.map(meshFromOcct)
        break
      }
    }

    if (!meshes.length) {
      return {
        ok: false,
        fileName,
        message: lastSuccess
          ? 'STEP 已读入，但没有可显示的三角网格（可能只有空壳/装配结构，无可三角化实体）。'
          : 'STEP 解析失败：文件可能损坏、编码异常、或不是可三角化的实体 STEP（.step/.stp）。可先试「示例 STEP」确认环境正常。',
      }
    }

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

    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()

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
  const buffer = await file.arrayBuffer()
  if (buffer.byteLength === 0) {
    return {
      ok: false,
      fileName: file.name,
      message: '文件为空，无法预览。',
    }
  }

  const format: ModelFormat | null = sniffFormat(file.name, buffer)
  if (!format) {
    return {
      ok: false,
      fileName: file.name,
      message:
        '无法识别格式。请选择 .step / .STEP / .stp / .STL 文件（STEP 内容通常以 ISO-10303-21 开头）。',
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
