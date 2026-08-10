import request from '@/config/axios'
import type { PlatformLoginResponse, PlatformProfileResponse } from './types'

export interface PlatformLoginRequest {
  email: string
  password: string
}

export const login = (data: PlatformLoginRequest) =>
  request.post<PlatformLoginResponse>({ url: '/platform/auth/login', data })

export const logout = () => request.post({ url: '/platform/auth/logout' })

export const getPlatformProfile = () =>
  request.get<PlatformProfileResponse>({ url: '/platform/auth/me' })
