import { describe, expect, it, vi, beforeEach } from 'vitest'
import { getDeposits, getPaymentProviders, getWithdrawals, rotatePaymentChannelCredentials } from './index'
const mocks = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }))
vi.mock('@/config/axios', () => ({ default: { get: mocks.get, put: mocks.put } }))
beforeEach(() => vi.clearAllMocks())
describe('payment API contracts', () => {
  it('loads the tenant provider catalog without tenant authority fields', async () => { await getPaymentProviders(); expect(mocks.get).toHaveBeenCalledWith({ url: '/admin/payments/providers' }); expect(mocks.get.mock.calls[0][0]).not.toHaveProperty('headers') })
  it('rotates only approved provider credentials with idempotency', async () => { await rotatePaymentChannelCredentials('channel', { provider_code: 'ownpay', credentials: { api_key: 'new', gateway: 'gspay', webhook_secret: 'secret' }, callback_alias: 'payments' }, 'key'); expect(mocks.put).toHaveBeenCalledWith(expect.objectContaining({ url: '/admin/payments/channels/channel/credentials', headers: { 'Idempotency-Key': 'key' } })); const data = mocks.put.mock.calls[0][0].data; expect(data).not.toHaveProperty('base_url'); expect(data).not.toHaveProperty('tenant_id') })
  it('does not send unsupported transaction filters', async () => { await getDeposits({ page: 2, per_page: 15 }); await getWithdrawals({ page: 3, per_page: 15 }); expect(mocks.get).toHaveBeenCalledWith({ url: '/admin/deposits', params: { page: 2, per_page: 15 } }); expect(mocks.get).toHaveBeenCalledWith({ url: '/admin/withdrawals', params: { page: 3, per_page: 15 } }); expect(JSON.stringify(mocks.get.mock.calls)).not.toContain('status'); expect(JSON.stringify(mocks.get.mock.calls)).not.toContain('search'); expect(JSON.stringify(mocks.get.mock.calls)).not.toContain('reference') })
})
