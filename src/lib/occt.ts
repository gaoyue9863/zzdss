type OcctMesh = {
  name?: string
  color?: number[]
  attributes: {
    position: { array: number[] }
    normal?: { array: number[] }
  }
  index: { array: number[] }
}

type OcctResult = {
  success: boolean
  meshes?: OcctMesh[]
}

type OcctModule = {
  ReadStepFile: (
    content: Uint8Array,
    params: Record<string, unknown> | null,
  ) => OcctResult
}

type OcctFactory = (config?: {
  locateFile?: (path: string, scriptDirectory: string) => string
}) => Promise<OcctModule>

declare global {
  interface Window {
    occtimportjs?: OcctFactory
  }
}

let occtPromise: Promise<OcctModule> | null = null

function loadOcctScript(): Promise<void> {
  if (typeof window.occtimportjs === 'function') {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-occt-import-js]',
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('无法加载 occt-import-js 脚本')),
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.src = '/occt/occt-import-js.js'
    script.async = true
    script.dataset.occtImportJs = 'true'
    script.onload = () => resolve()
    script.onerror = () =>
      reject(new Error('无法加载 occt-import-js 脚本（LGPL WASM 模块）'))
    document.head.appendChild(script)
  })
}

export async function getOcctModule(): Promise<OcctModule> {
  if (!occtPromise) {
    occtPromise = (async () => {
      await loadOcctScript()
      const factory = window.occtimportjs
      if (typeof factory !== 'function') {
        throw new Error('occt-import-js 未正确初始化')
      }
      return factory({
        locateFile: (path) => `/occt/${path}`,
      })
    })()
  }
  return occtPromise
}

export type { OcctMesh, OcctResult, OcctModule }
