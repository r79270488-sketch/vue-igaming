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
  primary_domain?: string | null
  payment_status?: 'ready' | 'configured' | 'not_configured' | 'error'
  gaming_status?: 'ready' | 'pending' | 'not_configured' | 'error'
  catalog?: {
    providers: number
    games: number
    tenant_games: number
    enabled_games: number
    last_sync: string | null
  }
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

export interface PlatformTenantDomain {
  id: number
  domain: string
  is_primary: boolean
  status: string
  verified_at?: string | null
}

export interface PlatformTenantAdmin {
  id: number
  name: string
  email: string
  role: string
  status: string
  last_login_at: string | null
}

export interface PlatformTenantPaymentChannel {
  id: string
  code: string
  display_name: string
  status: string
  config_status: string
  deposit_enabled: boolean
  withdrawal_enabled: boolean
  minimum_amount: string
  maximum_amount: string
}

export interface PlatformTenantManagement {
  tenant: PlatformTenant & { domains: PlatformTenantDomain[] }
  payment: {
    provider: string
    configuration_state: string
    enabled: boolean
    base_url: string | null
    api_credential: 'configured' | 'missing'
    webhook_secret: 'configured' | 'missing'
    callback_alias: string | null
    callback_url: string | null
    version: number | null
    activated_at: string | null
    channels: PlatformTenantPaymentChannel[]
  }
  gaming: {
    aggregator: string
    platform_connectivity: string
    provisioning_status: string
    agent_code: string | null
    agent_status: string
    credential_state: string
    credential_version: number | null
    last_provisioning_attempt: string | null
    last_error: string | null
    catalog: {
      providers: number
      games: number
      tenant_games: number
      enabled_games: number
      last_sync: string | null
    }
  }
  admins: PlatformTenantAdmin[]
  health: {
    tenant_active: boolean
    active_domains: number
    failed_jobs: number | null
    pending_jobs: number | null
  }
  audit: Array<{
    id: number
    action: string
    subject_type: string
    subject_id: string
    after: Record<string, unknown> | null
    created_at: string | null
  }>
}
