import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getGamingProviders,
  getGamingOverview,
  getGamingTimeline,
  getGamingTopups
} from './gaming'

const mocks = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/config/axios', () => ({ default: { get: mocks.get } }))

beforeEach(() => vi.clearAllMocks())

describe('gaming API contracts', () => {
  it('uses admin gaming routes and typed response envelopes', async () => {
    mocks.get.mockResolvedValue({ data: [] })

    await getGamingOverview()
    await getGamingTopups()
    await getGamingProviders()
    await getGamingTimeline(42)

    expect(mocks.get).toHaveBeenNthCalledWith(1, { url: '/admin/gaming/overview' })
    expect(mocks.get).toHaveBeenNthCalledWith(2, { url: '/admin/gaming/credit/topups' })
    expect(mocks.get).toHaveBeenNthCalledWith(3, { url: '/admin/gaming/providers' })
    expect(mocks.get).toHaveBeenNthCalledWith(4, { url: '/admin/gaming/timeline', params: { member_id: 42 } })
  })
})
