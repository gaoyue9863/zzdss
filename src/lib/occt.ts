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
    script.src = `/occt/occt-import-js.js?v=0.0.23`
    script.async = true
    script.dataset.occtImportJs = 'true'
    script.onload = () => resolve()
    script.onerror = () =>
      reject(
        new Error(
          '无法加载 occt-import-js 脚本（/occt/occt-import-js.js）。请确认已执行 npm install。',
        ),
      )
    document.head.appendChild(script)
  })
}

export async function getOcctModule(): Promise<OcctModule> {
  if (!occtPromise) {
    occtPromise = (async () => {
      await loadOcctScript()
      const factory = window.occtimportjs
      if (typeof factory !== 'function') {
        throw new Error('occt-import-js 未正确初始化（全局 occtimportjs 缺失）')
      }
      return factory({
        locateFile: (path) => `/occt/${path}`,
      })
    })().catch((error) => {
      // Allow retry on next open if WASM/script failed once.
      occtPromise = null
      throw error
    })
  }
  return occtPromise
}

/** Warm the ~7MB STEP WASM so the first user open is faster. */
export function preloadOcctModule(): void {
  void getOcctModule().catch(() => {
    /* ignore preload errors; real open will surface them */
  })
}

export type { OcctMesh, OcctResult, OcctModule }
