import { useCache, CACHE_KEY } from '@/hooks/web/useCache'

const { wsCache } = useCache()

const AccessTokenKey = 'ACCESS_TOKEN'

export const getAccessToken = () => {
  const accessToken = wsCache.get(AccessTokenKey)
  return accessToken ? accessToken : wsCache.get('ACCESS_TOKEN')
}

export const setToken = (token: string) => {
  wsCache.set(AccessTokenKey, token)
}

export const removeToken = () => {
  wsCache.delete(AccessTokenKey)
}

export const formatToken = (token: string): string => {
  return 'Bearer ' + token
}

export const getCurrentUserId = (): number => {
  const user = wsCache.get(CACHE_KEY.USER)?.user
  return Number(user?.id) || 0
}

export const getRefreshToken = () => {
  return wsCache.get('REFRESH_TOKEN')
}
