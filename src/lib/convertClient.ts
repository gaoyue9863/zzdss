const DEFAULT_CONVERT_URL = '/api/convert/step'

export function getConvertUrl(): string {
  return import.meta.env.VITE_CONVERT_URL || DEFAULT_CONVERT_URL
}

/**
 * Upload STEP to the conversion service; returns a File containing binary STL.
 */
export async function convertStepToStlFile(file: File): Promise<File> {
  const url = getConvertUrl()
  const body = new FormData()
  body.append('file', file, file.name)

  let response: Response
  try {
    response = await fetch(url, { method: 'POST', body })
  } catch {
    throw new Error(
      `无法连接 STEP 转换服务（${url}）。请先启动：npm run dev:server`,
    )
  }

  if (!response.ok) {
    let message = `转换失败（HTTP ${response.status}）`
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      try {
        const data = (await response.json()) as { message?: string }
        if (data.message) message = data.message
      } catch {
        /* ignore */
      }
    }
    throw new Error(message)
  }

  const buffer = await response.arrayBuffer()
  if (!buffer.byteLength) {
    throw new Error('转换服务返回空文件')
  }

  const outName = file.name.replace(/\.(step|stp)$/i, '.stl') || 'converted.stl'
  return new File([buffer], outName, { type: 'model/stl' })
}

export async function checkConverterHealth(): Promise<boolean> {
  try {
    const base = getConvertUrl().replace(/\/convert\/step\/?$/, '')
    const response = await fetch(`${base}/health`)
    return response.ok
  } catch {
    return false
  }
}
