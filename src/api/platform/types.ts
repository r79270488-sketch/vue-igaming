import type { PlatformAdminInfo } from '@/utils/platformAuth'

export interface PlatformLoginResponse {
  data: {
    admin: PlatformAdminInfo
    token: string
  }
}

export interface PlatformProfileResponse {
  data: PlatformAdminInfo
}

export interface PlatformTenant {
  id: number
  name: string
  slug: string
  status: string
  default_currency: string
  default_locale: string
  timezone: string
  domains?: Array<{
    id: number
    domain: string
    is_primary: boolean
    status: string
  }>
  created_at: string
  updated_at: string
}

export interface PlatformTenantListResponse {
  data: PlatformTenant[]
  links: Record<string, string | null>
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}
