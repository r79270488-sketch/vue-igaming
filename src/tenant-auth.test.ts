import { describe, expect, it } from 'vitest'
import { extractTenantLoginPayload } from '@/api/admin/auth'
import type { TenantLoginResponse } from '@/api/admin/types'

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
