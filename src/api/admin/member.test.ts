import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getMemberList,
  getMemberDetail,
  updateMemberProfile,
  updateMemberStatus,
  getMemberBankList,
  createMemberBank,
  getMemberBankDetail,
  updateMemberBank,
  getMemberAuditList
} from './member'
import {
  getWalletSummary,
  getWalletLedger,
  createWalletAdjustment,
  freezeWallet,
  scanWalletReconciliation,
  resolveWalletReconciliation
} from './wallet'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  del: vi.fn()
}))

vi.mock('@/config/axios', () => ({
  default: {
    get: mocks.get,
    post: mocks.post,
    patch: mocks.patch,
    delete: mocks.del,
    put: vi.fn(),
    download: vi.fn(),
    upload: vi.fn(),
    postOriginal: vi.fn()
  }
}))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.get.mockResolvedValue({ data: [], meta: { total: 0 } })
  mocks.post.mockResolvedValue({ data: {} })
  mocks.patch.mockResolvedValue({ data: {} })
})

describe('member API contracts', () => {
  it('uses GET /admin/members with approved query fields only', async () => {
    await getMemberList({
      search: 'alice',
      status: 'active',
      is_internal: false,
      created_from: '2026-01-01',
      created_to: '2026-12-31',
      sort: 'username',
      direction: 'asc',
      page: 2,
      per_page: 20
    })
    expect(mocks.get).toHaveBeenCalledWith({
      url: '/admin/members',
      params: {
        search: 'alice',
        status: 'active',
        is_internal: false,
        created_from: '2026-01-01',
        created_to: '2026-12-31',
        sort: 'username',
        direction: 'asc',
        page: 2,
        per_page: 20
      }
    })
  })

  it('uses GET /admin/members/{id} for member detail', async () => {
    await getMemberDetail(42)
    expect(mocks.get).toHaveBeenCalledWith({ url: '/admin/members/42' })
  })

  it('uses PATCH /admin/members/{id} with profile allowlist only', async () => {
    await updateMemberProfile(42, {
      nickname: 'Alice',
      gender: 'female',
      is_internal: true,
      locale: 'en'
    })
    expect(mocks.patch).toHaveBeenCalledWith({
      url: '/admin/members/42',
      data: { nickname: 'Alice', gender: 'female', is_internal: true, locale: 'en' }
    })
  })

  it('never sends tenant_id in a profile PATCH payload', async () => {
    await updateMemberProfile(42, { nickname: 'Alice' })
    const call = mocks.patch.mock.calls[0][0]
    expect(call.data).not.toHaveProperty('tenant_id')
    expect(call.data).not.toHaveProperty('legacy_id')
    expect(call.data).not.toHaveProperty('password')
    expect(call.data).not.toHaveProperty('status')
  })

  it('uses PATCH /admin/members/{id}/status with status and reason only', async () => {
    await updateMemberStatus(42, { status: 'inactive', reason: 'Policy violation' })
    expect(mocks.patch).toHaveBeenCalledWith({
      url: '/admin/members/42/status',
      data: { status: 'inactive', reason: 'Policy violation' }
    })
  })

  it('uses GET /admin/members/{member}/banks with pagination only', async () => {
    await getMemberBankList(42, { page: 1, per_page: 10 })
    expect(mocks.get).toHaveBeenCalledWith({
      url: '/admin/members/42/banks',
      params: { page: 1, per_page: 10 }
    })
  })

  it('uses POST /admin/members/{member}/banks for creation without status', async () => {
    await createMemberBank(42, {
      bank_code: '01',
      bank_name: 'Bank',
      account_number: '12345678',
      account_holder_name: 'Holder'
    })
    expect(mocks.post).toHaveBeenCalledWith({
      url: '/admin/members/42/banks',
      data: {
        bank_code: '01',
        bank_name: 'Bank',
        account_number: '12345678',
        account_holder_name: 'Holder'
      }
    })
    const data = mocks.post.mock.calls[0][0].data
    expect(data).not.toHaveProperty('status')
    expect(data).not.toHaveProperty('tenant_id')
  })

  it('uses GET /admin/members/{member}/banks/{bank} for bank detail', async () => {
    await getMemberBankDetail(42, 7)
    expect(mocks.get).toHaveBeenCalledWith({ url: '/admin/members/42/banks/7' })
  })

  it('uses PATCH /admin/members/{member}/banks/{bank} for update', async () => {
    await updateMemberBank(42, 7, {
      bank_name: 'New Bank',
      status: 'inactive',
      account_number: '99998888'
    })
    expect(mocks.patch).toHaveBeenCalledWith({
      url: '/admin/members/42/banks/7',
      data: { bank_name: 'New Bank', status: 'inactive', account_number: '99998888' }
    })
  })

  it('omits blank sensitive fields from bank update PATCH', async () => {
    await updateMemberBank(42, 7, { bank_name: 'New Bank', status: 'active' })
    const data = mocks.patch.mock.calls[0][0].data
    expect(data).not.toHaveProperty('account_number')
    expect(data).not.toHaveProperty('registered_phone')
    expect(data).not.toHaveProperty('account_holder_name')
  })

  it('uses GET /admin/members/{member}/audits with approved filters', async () => {
    await getMemberAuditList(42, {
      event: 'member.profile.updated',
      actor_id: 3,
      created_from: '2026-01-01',
      created_to: '2026-12-31',
      page: 1,
      per_page: 20
    })
    expect(mocks.get).toHaveBeenCalledWith({
      url: '/admin/members/42/audits',
      params: {
        event: 'member.profile.updated',
        actor_id: 3,
        created_from: '2026-01-01',
        created_to: '2026-12-31',
        page: 1,
        per_page: 20
      }
    })
  })

  it('uses wallet endpoints with explicit idempotency and no tenant fields', async () => {
    await getWalletSummary(42)
    await getWalletLedger(42, { page: 1, per_page: 10 })
    await createWalletAdjustment(
      42,
      { direction: 'credit', amount: '10.00', reason: 'Manual correction' },
      'key-create'
    )
    await freezeWallet(42, { reason: 'Security review' }, 'key-freeze')
    await scanWalletReconciliation(42, 'key-scan')
    await resolveWalletReconciliation(
      42,
      'case-uuid',
      { reason: 'Investigated correction' },
      'key-resolve'
    )
    expect(mocks.get).toHaveBeenCalledWith({ url: '/admin/members/42/wallet' })
    expect(mocks.get).toHaveBeenCalledWith({
      url: '/admin/members/42/wallet/ledger',
      params: { page: 1, per_page: 10 }
    })
    expect(mocks.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/admin/members/42/wallet/adjustments',
        data: { direction: 'credit', amount: '10.00', reason: 'Manual correction' },
        headers: { 'Idempotency-Key': 'key-create' }
      })
    )
    expect(mocks.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/admin/members/42/wallet/freeze',
        headers: { 'Idempotency-Key': 'key-freeze' }
      })
    )
    expect(mocks.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/admin/members/42/wallet/reconciliation/scan',
        headers: { 'Idempotency-Key': 'key-scan' }
      })
    )
    expect(mocks.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/admin/members/42/wallet/reconciliation/case-uuid/resolve',
        data: { reason: 'Investigated correction' },
        headers: { 'Idempotency-Key': 'key-resolve' }
      })
    )
    const calls = mocks.post.mock.calls.map(([value]) => value)
    expect(calls.every((value) => !Object.hasOwn(value.data || {}, 'tenant_id'))).toBe(true)
  })

  it('exposes exactly nine endpoints and never DELETE', async () => {
    const allCalls = [
      getMemberList({}),
      getMemberDetail(1),
      updateMemberProfile(1, {}),
      updateMemberStatus(1, { status: 'inactive', reason: 'test reason' }),
      getMemberBankList(1, {}),
      createMemberBank(1, {
        bank_code: '01',
        bank_name: 'B',
        account_number: '12345678',
        account_holder_name: 'H'
      }),
      getMemberBankDetail(1, 1),
      updateMemberBank(1, 1, {}),
      getMemberAuditList(1, {})
    ]
    await Promise.all(allCalls)
    expect(mocks.get).toHaveBeenCalledTimes(5)
    expect(mocks.post).toHaveBeenCalledTimes(1)
    expect(mocks.patch).toHaveBeenCalledTimes(3)
    expect(mocks.del).not.toHaveBeenCalled()
  })
})

describe('navigation allowlist for members.index', () => {
  it('maps members.index through the static component allowlist', async () => {
    const mod = await import('@/store/modules/permission')
    const allowlist = (mod as any).componentAllowlist
    expect(allowlist).toBeDefined()
    expect(allowlist).toHaveProperty('members.index')
    expect(typeof allowlist['members.index']).toBe('function')
    const routes = mod.convertNavigationToRoutes(
      [
        {
          key: 'members',
          title: 'Members',
          path: '/members',
          component: 'members.index',
          icon: '',
          permission: 'members.view',
          children: []
        }
      ],
      '/admin'
    )
    expect(routes).toHaveLength(1)
    expect(routes[0].name).toBe('members')
    expect(routes[0].meta?.permission).toBe('members.view')
  })

  it('rejects unknown component keys', async () => {
    const mod = await import('@/store/modules/permission')
    const routes = mod.convertNavigationToRoutes(
      [
        {
          key: 'evil',
          title: 'Evil',
          path: '/evil',
          component: 'wallet.index',
          icon: '',
          permission: null,
          children: []
        }
      ],
      '/admin'
    )
    expect(routes).toHaveLength(0)
  })
})
