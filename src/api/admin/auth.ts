import request from '@/config/axios'
import type {
  LoginRequest,
  TenantLoginResponse,
  LoginResponse,
  AdminProfile,
  NavigationItem
} from './types'

export const login = (data: LoginRequest) => {
  return request.post<TenantLoginResponse>({ url: '/admin/auth/login', data })
}

export const extractTenantLoginPayload = (response: TenantLoginResponse): LoginResponse => {
  const payload = response.data
  if (!payload?.token) throw new Error('No token received')
  return payload
}

export const logout = () => {
  return request.post({ url: '/admin/auth/logout' })
}

export const getAdminProfile = () => {
  return request.get<{ data: AdminProfile }>({ url: '/admin/auth/me' }).then((res) => res.data)
}

export const getNavigation = () => {
  return request.get<{ data: NavigationItem[] }>({ url: '/admin/navigation' })
}
