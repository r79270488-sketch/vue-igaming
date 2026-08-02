import axios, { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import qs from 'qs'
import { config } from '@/config/axios/config'
import { getAccessToken, removeToken } from '@/utils/auth'
import { resetRouter } from '@/router'
import { deleteUserCache } from '@/hooks/web/useCache'
import { useUserStoreWithOut } from '@/store/modules/user'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { extractValidationMessage, isLoginRequest } from './errors'
import { safeRedirect } from '@/utils/safeRedirect'

declare module 'axios' {
  export interface AxiosRequestConfig {
    suppressGlobalError?: boolean
  }

  export interface InternalAxiosRequestConfig {
    suppressGlobalError?: boolean
  }
}

const { base_url, request_timeout } = config

export const isRelogin = { show: false }
export const sessionNavigation = {
  redirect: (url: string) => window.location.assign(url)
}
let unauthorizedCleanup: Promise<void> | null = null

export const cleanUnauthorizedSession = () => {
  if (unauthorizedCleanup) return unauthorizedCleanup
  unauthorizedCleanup = Promise.resolve().then(() => {
    const current = window.location.pathname + window.location.search + window.location.hash
    const redirect = safeRedirect(current, '')
    resetRouter()
    useUserStoreWithOut().resetState()
    usePermissionStoreWithOut().resetState()
    deleteUserCache()
    removeToken()
    ElMessage.error('Your session has expired. Please sign in again.')
    sessionNavigation.redirect(
      redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login'
    )
  })
  return unauthorizedCleanup
}

export const resetUnauthorizedCleanup = () => {
  unauthorizedCleanup = null
}

const whiteList: string[] = ['/auth/login']

const service: AxiosInstance = axios.create({
  baseURL: base_url,
  timeout: request_timeout,
  withCredentials: false,
  paramsSerializer: (params) => {
    return qs.stringify(params, { allowDots: true })
  }
})

service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    let isToken = (config!.headers || {}).isToken !== false
    if (isToken && whiteList.some((v) => config.url?.includes(v))) {
      isToken = false
    }
    if (getAccessToken() && isToken) {
      config.headers.Authorization = 'Bearer ' + getAccessToken()
    }
    if (config.method?.toUpperCase() === 'GET') {
      config.headers['Cache-Control'] = 'no-cache'
      config.headers['Pragma'] = 'no-cache'
    }
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

service.interceptors.response.use(
  (response: AxiosResponse<any>) => {
    const data = response.data

    if (
      response.request.responseType === 'blob' ||
      response.request.responseType === 'arraybuffer'
    ) {
      return response.data
    }

    return data
  },
  (error: AxiosError) => {
    if (!error.response) {
      if (!error.config?.suppressGlobalError)
        ElMessage.error('Network Error - unable to reach server')
      return Promise.reject(error)
    }

    const status = error.response.status
    const responseData = error.response.data as any

    if (status === 401) {
      if (!isLoginRequest(error)) void cleanUnauthorizedSession()
      return Promise.reject(error)
    }

    if (error.config?.suppressGlobalError) return Promise.reject(error)

    if (status === 403) {
      const msg =
        responseData?.error?.message ||
        responseData?.message ||
        'You do not have permission to perform this action.'
      ElMessage.error(msg)
      return Promise.reject(error)
    }

    if (status === 422) {
      ElMessage.error(extractValidationMessage(responseData))
      return Promise.reject(error)
    }

    if (status === 404) {
      ElMessage.error(
        responseData?.error?.message || responseData?.message || 'Resource not found.'
      )
      return Promise.reject(error)
    }

    if (status === 429) {
      ElMessage.error('Too many requests. Please try again later.')
      return Promise.reject(error)
    }

    if (status >= 500) {
      ElMessage.error(
        responseData?.error?.message ||
          responseData?.message ||
          'Server error. Please try again later.'
      )
      return Promise.reject(error)
    }

    ElMessage.error(responseData?.error?.message || responseData?.message || 'Request failed.')
    return Promise.reject(error)
  }
)

export { service }
