import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { convertStepToStlFile } from './convertClient'
import { sniffKind } from './format'
import type { LoadResult, LoadedMesh, ModelFormat } from './types'

function countTriangles(meshes: LoadedMesh[]): number {
  return meshes.reduce((sum, mesh) => {
    const index = mesh.geometry.getIndex()
    if (index) return sum + index.count / 3
    const pos = mesh.geometry.getAttribute('position')
    return sum + (pos ? pos.count / 3 : 0)
  }, 0)
}

function cloneGeometry(geometry: BufferGeometry): BufferGeometry {
  const clean = new BufferGeometry()
  for (const name of Object.keys(geometry.attributes)) {
    const attr = geometry.getAttribute(name)
    clean.setAttribute(
      name,
      new BufferAttribute(
        (attr.array as Float32Array).slice(),
        attr.itemSize,
        attr.normalized,
      ),
    )
  }
  const index = geometry.getIndex()
  if (index) {
    clean.setIndex(
      new BufferAttribute((index.array as Uint16Array | Uint32Array).slice(), 1),
    )
  }
  clean.computeBoundingBox()
  clean.computeBoundingSphere()
  return clean
}

async function loadStl(
  buffer: ArrayBuffer,
  fileName: string,
  format: ModelFormat = 'stl',
): Promise<LoadResult> {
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

    const clean = cloneGeometry(geometry)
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
      format,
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

async function loadGltf(buffer: ArrayBuffer, fileName: string): Promise<LoadResult> {
  try {
    const loader = new GLTFLoader()
    const gltf = await loader.parseAsync(buffer, '')
    const root = gltf.scene || new Group()
    const meshes: LoadedMesh[] = []
    let i = 0

    root.traverse((obj) => {
      if (!(obj instanceof Mesh) || !obj.geometry) return
      const geometry = cloneGeometry(obj.geometry as BufferGeometry)
      if (!geometry.getAttribute('normal')) {
        geometry.computeVertexNormals()
      }
      let color: Color | undefined
      const mat = obj.material
      const candidate = Array.isArray(mat) ? mat[0] : mat
      if (candidate && 'color' in candidate && candidate.color) {
        color = (candidate.color as Color).clone()
      }
      meshes.push({
        id: `gltf-${i++}`,
        name: obj.name || `Mesh ${i}`,
        geometry,
        color: color ?? new Color('#c4ced8'),
      })
    })

    if (!meshes.length) {
      return {
        ok: false,
        fileName,
        message: 'glTF 中未找到可显示网格。',
      }
    }

    return {
      ok: true,
      format: 'gltf',
      fileName,
      meshes,
      triangleCount: Math.round(countTriangles(meshes)),
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      fileName,
      message: `glTF 加载出错：${detail}`,
    }
  }
}

async function loadStepViaServer(file: File): Promise<LoadResult> {
  try {
    const stlFile = await convertStepToStlFile(file)
    const buffer = await stlFile.arrayBuffer()
    const result = await loadStl(buffer, file.name, 'step-converted')
    if (result.ok) {
      return {
        ...result,
        fileName: `${file.name} → ${stlFile.name}`,
      }
    }
    return result
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      fileName: file.name,
      message: detail,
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

  const kind = sniffKind(file.name, buffer)
  if (!kind) {
    return {
      ok: false,
      fileName: file.name,
      message:
        '无法识别格式。浏览器端支持 .stl / .gltf / .glb；.step / .stp 需转换服务（npm run dev:server）。',
    }
  }

  if (kind === 'stl') return loadStl(buffer, file.name, 'stl')
  if (kind === 'gltf') return loadGltf(buffer, file.name)
  return loadStepViaServer(file)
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
