import request from '@/config/axios'

export interface GamingSummary {
  active_players: number
  turnover: string
  pending_transfers: number
  pending_rewards: number
}

export interface GamingRow {
  id: string
  player?: string
  amount?: string
  currency?: string
  status?: string
  state?: string
  provider?: string
  game?: string
  type?: string
  created_at?: string
  payment_amount?: string
  payment_currency?: string
  coin_amount?: string
  coin_currency?: string
  coin_multiplier?: string
  payment_state?: string
  delivery_state?: string
  external_reference?: string | null
  paid_at?: string | null
  credited_at?: string | null
  payment_order?: { id: string; status: string } | null
}

export interface GamingProvider {
  id: string
  name: string
  code: string
  status: string
}

export interface GamingTimelineItem {
  source_type: string | null
  source_public_id: string | null
  operation_type: string | null
  direction: string | null
  amount: string | null
  balance_before: string | null
  balance_after: string | null
  status: string
  timestamp: string
  ledger: {
    id: number
    external_reference: string
    balance_before: string
    balance_after: string
  } | null
}

interface DataResponse<T> {
  data: T
}

export const getGamingOverview = () =>
  request.get<DataResponse<GamingSummary>>({ url: '/admin/gaming/overview' })
export const getGamingTopups = () =>
  request.get<DataResponse<GamingRow[]>>({ url: '/admin/gaming/credit/topups' })
export const getGamingTransfers = () =>
  request.get<DataResponse<GamingRow[]>>({ url: '/admin/gaming/transfers' })
export const getGamingTransactions = () =>
  request.get<DataResponse<GamingRow[]>>({ url: '/admin/gaming/transactions' })
export const getGamingRewards = () =>
  request.get<DataResponse<GamingRow[]>>({ url: '/admin/gaming/rewards' })
export const getGamingProviders = () =>
  request.get<DataResponse<GamingProvider[]>>({ url: '/admin/gaming/providers' })
export const getGamingTimeline = (memberId: number) =>
  request.get<DataResponse<GamingTimelineItem[]>>({
    url: '/admin/gaming/timeline',
    params: { member_id: memberId }
  })
