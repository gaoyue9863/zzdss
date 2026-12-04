import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
}

type State = {
  error: Error | null
}

export class ViewerErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Viewer crashed:', error, info)
  }

  render() {
    if (this.state.error) {
      const message = this.state.error.message || String(this.state.error)
      const isWebGL = /WebGL/i.test(message)
      return (
        <div className="overlay-panel error" role="alert" style={{ position: 'absolute' }}>
          <p className="error-title">视口不可用</p>
          <p>
            {isWebGL
              ? '当前环境无法创建 WebGL 上下文。请在支持 GPU/WebGL 的浏览器中打开本应用。'
              : message}
          </p>
        </div>
      )
    }
    return this.props.children
  }
}
