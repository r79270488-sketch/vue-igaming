import request from '@/config/axios'
import type { PlatformTenantListResponse, PlatformTenantManagement } from './types'

export const getPlatformTenants = (params: { page?: number; per_page?: number } = {}) =>
  request.get<PlatformTenantListResponse>({ url: '/platform/tenants', params })

export const createPlatformTenant = (data: Record<string, unknown>) =>
  request.post<{ data: { id: number } }>({ url: '/platform/tenants', data })

export const getPlatformTenantManagement = (tenantId: number) =>
  request.get<{ data: PlatformTenantManagement }>({
    url: `/platform/tenants/${tenantId}/management`
  })

export const updatePlatformTenant = (tenantId: number, data: Record<string, unknown>) =>
  request.patch({ url: `/platform/tenants/${tenantId}`, data })

export const createPlatformTenantDomain = (
  tenantId: number,
  data: { domain: string; is_primary?: boolean }
) => request.post({ url: `/platform/tenants/${tenantId}/domains`, data })

export const updatePlatformTenantDomain = (
  tenantId: number,
  domainId: number,
  data: Record<string, unknown>
) => request.patch({ url: `/platform/tenants/${tenantId}/domains/${domainId}`, data })

export const createPlatformTenantAdmin = (tenantId: number, data: Record<string, unknown>) =>
  request.post({ url: `/platform/tenants/${tenantId}/admins`, data })

export const updatePlatformTenantAdmin = (
  tenantId: number,
  adminId: number,
  data: Record<string, unknown>
) => request.patch({ url: `/platform/tenants/${tenantId}/admins/${adminId}`, data })

export const recoverPlatformGamingProvisioning = (tenantId: number) =>
  request.post({ url: `/platform/tenants/${tenantId}/gaming/provisioning/recover` })

export const checkPlatformGamingStatus = (tenantId: number) =>
  request.post({ url: `/platform/tenants/${tenantId}/gaming/status` })

export const syncPlatformGamingCatalog = (tenantId: number) =>
  request.post({ url: `/platform/tenants/${tenantId}/gaming/catalog/sync` })

export interface PlatformPaymentConfigurationPayload {
  channel_id: string
  provider_code: 'ownpay'
  credential_key_version?: string
  callback_alias: string
  credentials: {
    api_key: string
    gateway: 'gspay'
    webhook_secret: string
  }
}

export const configurePlatformPayment = (
  tenantId: number,
  data: PlatformPaymentConfigurationPayload
) =>
  request.put({
    url: `/platform/tenants/${tenantId}/payment/configuration`,
    headersType: 'application/json',
    data: {
      ...data,
      credentials: {
        api_key: data.credentials.api_key,
        gateway: data.credentials.gateway,
        webhook_secret: data.credentials.webhook_secret
      }
    }
  })
export const togglePlatformPaymentChannel = (tenantId: number, channelId: string, enabled: boolean) =>
  request.post({ url: `/platform/tenants/${tenantId}/payment/channels/${channelId}/${enabled ? 'enable' : 'disable'}`, data: {} })
