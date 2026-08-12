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
  payment_order?: {
    id: string
    status: string
    provider_order_reference?: string | null
    provider_payment_reference?: string | null
    provider_status?: string | null
    payment_instruction?: { type: string; channel?: string; qr_string?: string; url?: string; checkout_url?: string; expires_at?: string } | null
  } | null
}

export interface GamingProvider {
  id: string
  name: string
  code: string
  status: string
}

export interface GamingGame {
  id: string
  provider: string | null
  code: string
  title: string
  status: string
  tenant_enabled: boolean | null
  tenant_status: string | null
  tenant_game_id: string | null
}

export interface GamingPageResponse<T> {
  data: T[]
  meta?: { current_page: number; last_page: number; per_page: number; total: number }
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
export const getGamingTopup = (id: string) =>
  request.get<DataResponse<GamingRow>>({ url: `/admin/gaming/credit/topups/${id}` })
export const getGamingTransfers = () =>
  request.get<DataResponse<GamingRow[]>>({ url: '/admin/gaming/transfers' })
export const getGamingTransactions = () =>
  request.get<DataResponse<GamingRow[]>>({ url: '/admin/gaming/transactions' })
export const getGamingRewards = () =>
  request.get<DataResponse<GamingRow[]>>({ url: '/admin/gaming/rewards' })
export const getGamingProviders = () =>
  request.get<DataResponse<GamingProvider[]>>({ url: '/admin/gaming/providers' })
export const getGamingGames = (params: { provider_id?: string; search?: string; per_page?: number; page?: number }) =>
  request.get<GamingPageResponse<GamingGame>>({ url: '/admin/gaming/games', params })
export const enableGamingGame = (id: string) => request.post({ url: `/admin/gaming/games/${id}/enable`, data: {} })
export const disableGamingGame = (id: string) => request.post({ url: `/admin/gaming/games/${id}/disable`, data: {} })
export const createGamingTopup = (channelId: string, amount: string, idempotencyKey: string) =>
  request.post<DataResponse<GamingRow>>({ url: '/admin/gaming/credit/topups', data: { channel_id: channelId, amount }, headers: { 'Idempotency-Key': idempotencyKey } })
export const getGamingTimeline = (memberId: number) =>
  request.get<DataResponse<GamingTimelineItem[]>>({
    url: '/admin/gaming/timeline',
    params: { member_id: memberId }
  })
