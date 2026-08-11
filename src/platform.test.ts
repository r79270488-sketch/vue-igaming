import { beforeEach, describe, expect, it, vi } from 'vitest'
import remainingRouter from '@/router/modules/remaining'
import { login } from '@/api/platform/auth'
import {
  configurePlatformPayment,
  getPlatformTenantManagement,
  getPlatformTenants,
  recoverPlatformGamingProvisioning,
  syncPlatformGamingCatalog
} from '@/api/platform/tenants'
import {
  getPlatformAccessToken,
  normalizePlatformLoginResponse,
  platformLoginErrorMessage,
  removePlatformAccessToken,
  setPlatformAccessToken
} from '@/utils/platformAuth'
import { platformGuardRedirect, tenantGuardRedirect } from '@/router/guards'

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn(),
  put: vi.fn()
}))

vi.mock('@/config/axios', () => ({ default: { post: mocks.post, get: mocks.get, put: mocks.put } }))

const admin = {
  id: 1,
  name: 'Platform Admin',
  email: 'platform@example.test',
  status: 'active',
  last_login_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z'
}

describe('Platform Admin frontend contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    removePlatformAccessToken()
  })

  it('registers the Platform login and tenant routes', () => {
    expect(remainingRouter.some((route) => route.path === '/platform/login')).toBe(true)
    expect(remainingRouter.some((route) => route.path === '/platform/tenants')).toBe(true)
    expect(remainingRouter.some((route) => route.path === '/platform/tenants/:id')).toBe(true)
  })

  it('redirects unauthenticated Platform routes to the Platform login', () => {
    expect(platformGuardRedirect('/platform/tenants', false)).toBe(
      '/platform/login?redirect=%2Fplatform%2Ftenants'
    )
    expect(platformGuardRedirect('/platform/tenants', true)).toBeNull()
  })

  it('keeps Tenant and Platform guards separate', () => {
    expect(tenantGuardRedirect('/admin', false)).toBe('/login?redirect=%2Fadmin')
    expect(tenantGuardRedirect('/admin', true)).toBeNull()
    expect(platformGuardRedirect('/platform/tenants', false)).not.toBeNull()
    expect(platformGuardRedirect('/platform/tenants', true)).toBeNull()
  })

  it('sends Platform login to the exact backend endpoint', async () => {
    mocks.post.mockResolvedValue({ data: { admin, token: 'platform-token' } })

    await login({ email: admin.email, password: 'secret' })

    expect(mocks.post).toHaveBeenCalledWith({
      url: '/platform/auth/login',
      data: { email: admin.email, password: 'secret' }
    })
  })

  it('stores a successful Platform token independently', () => {
    const payload = normalizePlatformLoginResponse({ data: { admin, token: 'platform-token' } })
    setPlatformAccessToken(payload.token)

    expect(getPlatformAccessToken()).toBe('platform-token')
  })

  it('keeps invalid credential errors safe and user-facing', () => {
    expect(
      platformLoginErrorMessage({
        response: { data: { error: { message: 'The provided credentials are invalid.' } } }
      })
    ).toBe('The provided credentials are invalid.')
    expect(platformLoginErrorMessage({ response: { data: {} } })).toBe('Platform login failed.')
  })

  it('requests the existing Platform tenant list without a mock fallback', async () => {
    const response = {
      data: [],
      links: {},
      meta: { current_page: 1, last_page: 1, per_page: 100, total: 0 }
    }
    mocks.get.mockResolvedValue(response)

    await expect(getPlatformTenants({ per_page: 100 })).resolves.toBe(response)
    expect(mocks.get).toHaveBeenCalledWith({ url: '/platform/tenants', params: { per_page: 100 } })
  })

  it('requests authoritative tenant management data', async () => {
    const response = {
      data: { tenant: { id: 1 }, payment: {}, gaming: {}, admins: [], health: {}, audit: [] }
    }
    mocks.get.mockResolvedValue(response)

    await expect(getPlatformTenantManagement(1)).resolves.toBe(response)
    expect(mocks.get).toHaveBeenCalledWith({ url: '/platform/tenants/1/management' })
  })

  it('uses existing Platform action endpoints and does not invent client-side state', async () => {
    mocks.post.mockResolvedValue({ data: {} })

    await recoverPlatformGamingProvisioning(1)
    await syncPlatformGamingCatalog(1)

    expect(mocks.post).toHaveBeenNthCalledWith(1, {
      url: '/platform/tenants/1/gaming/provisioning/recover'
    })
    expect(mocks.post).toHaveBeenNthCalledWith(2, {
      url: '/platform/tenants/1/gaming/catalog/sync'
    })
  })

  it('submits write-only payment credentials only to the existing backend path', async () => {
    mocks.put.mockResolvedValue({ data: {} })

    await configurePlatformPayment(1, {
      channel_id: 'channel-id',
      provider_code: 'ownpay',
      callback_alias: 'tenant-ownpay',
      credentials: {
        api_key: 'write-only-api-key',
        gateway: 'gspay',
        webhook_secret: 'write-only-secret'
      }
    })

    expect(mocks.put).toHaveBeenCalledWith({
      url: '/platform/tenants/1/payment/configuration',
      headersType: 'application/json',
      data: expect.objectContaining({
        provider_code: 'ownpay',
        callback_alias: 'tenant-1-ownpay',
        credentials: {
          api_key: 'write-only-api-key',
          gateway: 'gspay',
          webhook_secret: 'write-only-secret'
        }
      })
    })
    expect(mocks.put.mock.calls[0][0].data.callback_alias).not.toContain('https://')
  })

  it('does not treat an unsafe redirect as a Platform landing route', () => {
    expect(platformGuardRedirect('/platform/login', true)).toBe('/platform/tenants')
    expect(platformGuardRedirect('/admin', true)).toBeNull()
  })
})
