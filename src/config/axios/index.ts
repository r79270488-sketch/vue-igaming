import { service } from './service'

import { config } from './config'

const { default_headers } = config

interface RequestOption {
  url: string
  method?: string
  data?: unknown
  params?: Record<string, unknown>
  headersType?: string
  headers?: Record<string, string | boolean>
  responseType?: 'blob' | 'arraybuffer'
  suppressGlobalError?: boolean
}

const request = <T>(option: RequestOption): Promise<T> => {
  const { headersType, headers, suppressGlobalError, ...otherOption } = option
  return service({
    ...otherOption,
    suppressGlobalError,
    headers: {
      'Content-Type': headersType || default_headers,
      ...headers
    }
  }) as Promise<T>
}
export default {
  get: <T = unknown>(option: RequestOption) => request<T>({ method: 'GET', ...option }),
  post: <T = unknown>(option: RequestOption) => request<T>({ method: 'POST', ...option }),
  postOriginal: async (option: any) => {
    const res = await request({ method: 'POST', ...option })
    return res
  },
  delete: <T = unknown>(option: RequestOption) => request<T>({ method: 'DELETE', ...option }),
  put: <T = unknown>(option: RequestOption) => request<T>({ method: 'PUT', ...option }),
  patch: <T = unknown>(option: RequestOption) => request<T>({ method: 'PATCH', ...option }),
  download: async <T = any>(option: any) => {
    const res = await request({ method: 'GET', responseType: 'blob', ...option })
    return res as unknown as Promise<T>
  },
  upload: async <T = any>(option: any) => {
    option.headersType = 'multipart/form-data'
    const res = await request({ method: 'POST', ...option })
    return res as unknown as Promise<T>
  }
}
