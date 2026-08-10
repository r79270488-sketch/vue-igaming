import { useCache } from '@/hooks/web/useCache'

const PlatformAccessTokenKey = 'PLATFORM_ACCESS_TOKEN'
const { wsCache } = useCache()

export interface PlatformAdminInfo {
  id: number
  name: string
  email: string
  status: string
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export interface PlatformLoginPayload {
  admin: PlatformAdminInfo
  token: string
}

export const getPlatformAccessToken = (): string | null => {
  const token = wsCache.get(PlatformAccessTokenKey)
  return typeof token === 'string' && token !== '' ? token : null
}

export const setPlatformAccessToken = (token: string): void => {
  wsCache.set(PlatformAccessTokenKey, token)
}

export const removePlatformAccessToken = (): void => {
  wsCache.delete(PlatformAccessTokenKey)
}

export const normalizePlatformLoginResponse = (response: {
  data?: PlatformLoginPayload
} | PlatformLoginPayload): PlatformLoginPayload => {
  const payload = 'admin' in response ? response : response.data

  if (!payload?.token || !payload.admin) {
    throw new Error('No Platform Admin token received')
  }

  return payload
}

export const safePlatformRedirect = (value: unknown, fallback = '/platform/tenants'): string => {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/platform/') ||
    value.startsWith('//') ||
    value.startsWith('/platform/login')
  ) {
    return fallback
  }

  return value
}

export const platformLoginErrorMessage = (error: unknown): string => {
  if (!error || typeof error !== 'object') {
    return 'Platform login failed.'
  }

  const response = (error as { response?: { data?: { error?: { message?: unknown } } } }).response
  const message = response?.data?.error?.message

  return typeof message === 'string' && message !== '' ? message : 'Platform login failed.'
}
