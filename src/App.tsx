import { useCallback, useEffect, useRef, useState } from 'react'
import { ViewerCanvas } from './components/ViewerCanvas'
import { ViewerErrorBoundary } from './components/ViewerErrorBoundary'
import { formatBytes, formatLabel } from './lib/format'
import { loadModelFile, loadModelFromUrl } from './lib/loadModel'
import { preloadOcctModule } from './lib/occt'
import type { LoadSuccess, ViewerStatus } from './lib/types'

// Include uppercase CAD extensions; avoid overly-strict MIME filters that hide .STEP.
const ACCEPT =
  '.step,.STEP,.stp,.STP,.stl,.STL,application/step,application/stp,model/step,model/stl,application/sla,application/octet-stream'

export default function App() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<ViewerStatus>({ kind: 'idle' })
  const [fitToken, setFitToken] = useState(0)
  const [dragOver, setDragOver] = useState(false)

  useEffect(() => {
    preloadOcctModule()
  }, [])

  const model: LoadSuccess | null =
    status.kind === 'ready' ? status.model : null

  const runLoad = useCallback(async (file: File) => {
    setStatus({ kind: 'loading', fileName: file.name })
    const result = await loadModelFile(file)
    if (!result.ok) {
      setStatus({
        kind: 'error',
        fileName: result.fileName,
        message: result.message,
      })
      return
    }
    setStatus({ kind: 'ready', model: result })
    setFitToken((n) => n + 1)
  }, [])

  const onFiles = useCallback(
    (files: FileList | File[] | null) => {
      const file = files?.[0]
      if (!file) return
      void runLoad(file)
    },
    [runLoad],
  )

  const loadSample = useCallback(async (path: string, name: string) => {
    setStatus({ kind: 'loading', fileName: name })
    const result = await loadModelFromUrl(path, name)
    if (!result.ok) {
      setStatus({
        kind: 'error',
        fileName: result.fileName,
        message: result.message,
      })
      return
    }
    setStatus({ kind: 'ready', model: result })
    setFitToken((n) => n + 1)
  }, [])

  return (
    <div className="app-shell">
      <div className="bg-atmosphere" aria-hidden />

      <header className="top-bar">
        <div className="brand-block">
          <p className="brand">ZZDSS</p>
          <p className="brand-sub">STEP / STL Viewer</p>
        </div>

        <div className="toolbar">
          <button
            type="button"
            className="btn primary"
            onClick={() => inputRef.current?.click()}
          >
            打开文件
          </button>
          <button
            type="button"
            className="btn"
            disabled={!model}
            onClick={() => setFitToken((n) => n + 1)}
            title="Fit to view"
          >
            适应视图
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => void loadSample('/samples/cube.stl', 'cube.stl')}
          >
            示例 STL
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => void loadSample('/samples/cube.step', 'cube.step')}
          >
            示例 STEP
          </button>
        </div>
      </header>

      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept={ACCEPT}
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />

      <main className="stage">
        <div
          className={`viewport ${dragOver ? 'is-dragover' : ''}`}
          onDragEnter={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            if (e.currentTarget === e.target) setDragOver(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            onFiles(e.dataTransfer.files)
          }}
        >
          <ViewerErrorBoundary>
            <ViewerCanvas model={model} fitToken={fitToken} />
          </ViewerErrorBoundary>

          {status.kind === 'idle' && (
            <div className="overlay-panel idle">
              <h1>把零件拖到这里</h1>
              <p>
                支持 <strong>.step / .stp</strong> 与 <strong>.stl</strong>
                。轨道旋转 · 平移 · 滚轮缩放。
              </p>
              <button
                type="button"
                className="btn primary"
                onClick={() => inputRef.current?.click()}
              >
                选择本地文件
              </button>
            </div>
          )}

          {status.kind === 'loading' && (
            <div className="overlay-panel status" role="status">
              <div className="spinner" aria-hidden />
              <p>正在解析 {status.fileName}…</p>
              <p className="muted compact">
                STEP 首次打开需加载 WASM 引擎，可能需要几秒。
              </p>
            </div>
          )}

          {status.kind === 'error' && (
            <div className="overlay-panel error" role="alert">
              <p className="error-title">无法预览</p>
              <p className="error-file">{status.fileName}</p>
              <p>{status.message}</p>
              <button
                type="button"
                className="btn primary"
                onClick={() => inputRef.current?.click()}
              >
                换一个文件
              </button>
            </div>
          )}
        </div>

        <aside className="side-panel">
          <section>
            <h2>当前模型</h2>
            {model ? (
              <dl className="meta">
                <div>
                  <dt>文件</dt>
                  <dd title={model.fileName}>{model.fileName}</dd>
                </div>
                <div>
                  <dt>格式</dt>
                  <dd>{formatLabel(model.format)}</dd>
                </div>
                <div>
                  <dt>网格</dt>
                  <dd>{model.meshes.length}</dd>
                </div>
                <div>
                  <dt>三角面</dt>
                  <dd>{model.triangleCount.toLocaleString()}</dd>
                </div>
              </dl>
            ) : (
              <p className="muted">尚未加载模型。</p>
            )}
          </section>

          <section>
            <h2>操作</h2>
            <ul className="hints">
              <li>左键拖动：旋转</li>
              <li>右键 / 双指：平移</li>
              <li>滚轮 / 捏合：缩放</li>
              <li>「适应视图」：重新框选模型</li>
            </ul>
          </section>

          <section>
            <h2>许可摘要</h2>
            <p className="muted compact">
              本项目 MIT。渲染栈 three.js / R3F 为 MIT。STEP 通过
              occt-import-js（LGPL-2.1，可替换 WASM）加载。详见 README 与
              <a href="/licenses/license.occt-import-js.txt">许可证文件</a>。
            </p>
          </section>

          <section className="foot-note">
            <p className="muted compact">
              本地开发：<code>npm install && npm run dev</code>
              {status.kind === 'ready'
                ? ` · 已加载 ${formatBytes(
                    status.model.meshes.reduce(
                      (n, m) =>
                        n +
                        (m.geometry.getAttribute('position')?.array
                          .byteLength ?? 0),
                      0,
                    ),
                  )} 顶点数据`
                : null}
            </p>
          </section>
        </aside>
      </main>
    </div>
  )
}
