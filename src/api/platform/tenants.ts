import request from '@/config/axios'
import type { PlatformTenantListResponse } from './types'

export const getPlatformTenants = (params: { page?: number; per_page?: number } = {}) =>
  request.get<PlatformTenantListResponse>({ url: '/platform/tenants', params })
