import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getAccessToken: vi.fn(),
  getAdminProfile: vi.fn(),
  getNavigation: vi.fn(),
  removeToken: vi.fn(),
  deleteUserCache: vi.fn(),
  wsCache: {
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn()
  }
}))

vi.mock('@/utils/auth', () => ({
  getAccessToken: mocks.getAccessToken,
  removeToken: mocks.removeToken
}))

vi.mock('@/hooks/web/useCache', () => ({
  CACHE_KEY: { ROLE_ROUTERS: 'roleRouters', USER: 'user', VisitTenantId: 'visitTenantId' },
  useCache: () => ({ wsCache: mocks.wsCache }),
  deleteUserCache: mocks.deleteUserCache
}))

vi.mock('@/api/admin/auth', () => ({
  getAdminProfile: mocks.getAdminProfile,
  getNavigation: mocks.getNavigation,
  logout: vi.fn()
}))

vi.mock('@/config/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

import { useUserStoreWithOut } from '@/store/modules/user'

const profile = {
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
      is_system: true,
      is_owner: true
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

describe('Tenant Admin dashboard auth context', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getAccessToken.mockReturnValue('tenant-token')
    mocks.getAdminProfile.mockResolvedValue(profile)
    mocks.getNavigation.mockResolvedValue({ data: [] })
    useUserStoreWithOut().resetState()
  })

  it('reads the real admin email after profile hydration', async () => {
    const userStore = useUserStoreWithOut()
    await userStore.setUserInfoAction()

    expect(userStore.getUser?.email).toBe('tenant-admin@staging.invalid')
    expect(userStore.getUser?.name).toBe('Staging Tenant Admin')
  })

  it('reads the real tenant name', async () => {
    const userStore = useUserStoreWithOut()
    await userStore.setUserInfoAction()

    expect(userStore.getTenant?.name).toBe('Staging Walkthrough Tenant')
  })

  it('reads the real tenant default currency', async () => {
    const userStore = useUserStoreWithOut()
    await userStore.setUserInfoAction()

    expect(userStore.getTenant?.default_currency).toBe('IDR')
  })

  it('exposes the current role display name', async () => {
    const userStore = useUserStoreWithOut()
    await userStore.setUserInfoAction()

    expect(userStore.getRoles.map((role) => role.display_name)).toContain('Owner')
    expect(userStore.getRoles[0]?.display_name).toBe('Owner')
  })

  it('rehydrates dashboard context after a page refresh', async () => {
    const userStore = useUserStoreWithOut()
    await userStore.setUserInfoAction()
    const firstSnapshot = {
      email: userStore.getUser?.email,
      tenant: userStore.getTenant?.name,
      currency: userStore.getTenant?.default_currency,
      role: userStore.getRoles[0]?.display_name
    }

    userStore.resetState()
    expect(userStore.getUser).toBeNull()

    await userStore.setUserInfoAction()

    expect(userStore.getUser?.email).toBe(firstSnapshot.email)
    expect(userStore.getTenant?.name).toBe(firstSnapshot.tenant)
    expect(userStore.getTenant?.default_currency).toBe(firstSnapshot.currency)
    expect(userStore.getRoles[0]?.display_name).toBe(firstSnapshot.role)
  })
})
