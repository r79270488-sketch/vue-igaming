import { describe, expect, it, vi } from 'vitest'
import { extractTenantLoginPayload, getAdminProfile } from '@/api/admin/auth'
import type { TenantLoginResponse } from '@/api/admin/types'

const axiosMocks = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/config/axios', () => ({
  default: {
    get: axiosMocks.get,
    post: vi.fn()
  }
}))

const payload = {
  admin: {
    id: 1,
    name: 'Tenant Admin',
    email: 'tenant@example.test',
    status: 'active',
    last_login_at: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z'
  },
  tenant: {
    id: 1,
    name: 'Demo Tenant',
    slug: 'demo-tenant',
    status: 'active',
    default_currency: 'IDR',
    default_locale: 'en',
    timezone: 'UTC'
  },
  roles: [],
  permissions: [],
  token: 'tenant-token'
}

describe('Tenant Admin login response contract', () => {
  it('accepts the Laravel data.token response and preserves auth context', () => {
    const result = extractTenantLoginPayload({ data: payload })

    expect(result.token).toBe('tenant-token')
    expect(result.admin).toEqual(payload.admin)
    expect(result.tenant).toEqual(payload.tenant)
    expect(result.roles).toEqual([])
    expect(result.permissions).toEqual([])
  })

  it('rejects a successful response without data.token safely', () => {
    expect(() =>
      extractTenantLoginPayload({ data: { ...payload, token: '' } } as TenantLoginResponse)
    ).toThrow('No token received')
  })

  it('does not accept the old top-level token shape', () => {
    expect(() =>
      extractTenantLoginPayload({ token: 'wrong-level' } as unknown as TenantLoginResponse)
    ).toThrow('No token received')
  })
})

describe('Tenant Admin /me profile normalization', () => {
  it('unwraps the Laravel data envelope so the dashboard receives real auth context', async () => {
    axiosMocks.get.mockResolvedValue({
      data: {
        id: 1,
        name: 'Staging Tenant Admin',
        email: 'tenant-admin@staging.invalid',
        status: 'active',
        last_login_at: null,
        created_at: '2026-08-10T16:35:07+00:00',
        updated_at: '2026-08-10T16:35:07+00:00',
        tenant: {
          id: 1,
          name: 'Staging Walkthrough Tenant',
          slug: 'staging-walkthrough',
          status: 'active',
          default_currency: 'IDR',
          default_locale: 'en',
          timezone: 'UTC'
        },
        roles: [
          {
            id: 1,
            name: 'owner',
            guard_name: 'web',
            display_name: 'Owner',
            is_system: 1,
            is_owner: 1
          }
        ],
        permissions: [
          {
            id: 1,
            name: 'staff.view',
            guard_name: 'web',
            display_name: 'View Staff',
            group: 'staff',
            description: null
          }
        ]
      }
    })

    const profile = await getAdminProfile()

    expect(axiosMocks.get).toHaveBeenCalledWith({ url: '/admin/auth/me' })
    expect(profile.email).toBe('tenant-admin@staging.invalid')
    expect(profile.tenant?.name).toBe('Staging Walkthrough Tenant')
    expect(profile.tenant?.default_currency).toBe('IDR')
    expect(profile.roles?.[0]?.display_name).toBe('Owner')
    expect(profile.permissions?.[0]?.name).toBe('staff.view')
  })
})
