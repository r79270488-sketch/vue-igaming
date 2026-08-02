import request from '@/config/axios'
import type { LoginRequest, LoginResponse, AdminProfile, NavigationItem } from './types'

export const login = (data: LoginRequest) => {
  return request.post<LoginResponse>({ url: '/admin/auth/login', data })
}

export const logout = () => {
  return request.post({ url: '/admin/auth/logout' })
}

export const getAdminProfile = () => {
  return request.get<AdminProfile>({ url: '/admin/auth/me' })
}

export const getNavigation = () => {
  return request.get<{ data: NavigationItem[] }>({ url: '/admin/navigation' })
}
