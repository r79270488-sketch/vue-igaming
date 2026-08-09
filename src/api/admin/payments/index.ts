import request from '@/config/axios'
import type { PaginatedResponse } from '../index'

export interface ProviderCapabilityMap { [key: string]: boolean }
export interface ProviderConfigurationRequirement {
  key: string
  type: string
  required: boolean
  default?: string
}
export interface ProviderInstallation {
  installed: boolean
  configured: boolean
  enabled: boolean
  configuration_id: string | null
  active_channel_count: number
}
export interface PaymentProvider {
  code: string
  name: string
  type: string
  description: string
  available: boolean
  recommended?: boolean
  capabilities: ProviderCapabilityMap
  supported_channels: string[]
  configuration: ProviderConfigurationRequirement[]
  installation: ProviderInstallation
}
export interface PaymentChannel {
  id: string
  code: string
  display_name: string
  category: string | null
  masked_destination: string | null
  instructions: Record<string, unknown> | null
  minimum_amount: string | null
  maximum_amount: string | null
  deposit_enabled: boolean
  withdrawal_enabled: boolean
  status: string
}
export interface PaymentActionResponse<T> { data: T }
export interface PaymentPageQuery { page?: number; per_page?: number }
export interface PaymentRecord {
  id: string
  reference_no: string
  requested_amount: string
  fee_amount: string
  credited_amount?: string
  net_payout?: string
  bonus_amount?: string
  currency: string
  status: string
  payment_proof_metadata?: Record<string, unknown> | null
  destination_method?: string
  masked_account?: string | null
  created_at: string | null
}

const headers = (key: string) => ({ headers: { 'Idempotency-Key': key } })

export const getPaymentProviders = () => request.get<{ data: PaymentProvider[] }>({ url: '/admin/payments/providers' })
export const getPaymentProvider = (code: string) => request.get<{ data: PaymentProvider }>({ url: `/admin/payments/providers/${encodeURIComponent(code)}` })
export const getPaymentChannels = (params?: PaymentPageQuery) => request.get<PaginatedResponse<PaymentChannel>>({ url: '/admin/payments/channels', params: params as Record<string, unknown> })
export const getPaymentChannel = (id: string) => request.get<{ data: PaymentChannel }>({ url: `/admin/payments/channels/${encodeURIComponent(id)}` })
export const enablePaymentChannel = (id: string, key: string) => request.post<{ data: PaymentChannel }>({ url: `/admin/payments/channels/${encodeURIComponent(id)}/enable`, data: {}, ...headers(key) })
export const disablePaymentChannel = (id: string, key: string) => request.post<{ data: PaymentChannel }>({ url: `/admin/payments/channels/${encodeURIComponent(id)}/disable`, data: {}, ...headers(key) })
export const rotatePaymentChannelCredentials = (id: string, data: { provider_code: string; credentials: Record<string, string>; callback_alias: string }, key: string) => request.put<{ data: PaymentChannel }>({ url: `/admin/payments/channels/${encodeURIComponent(id)}/credentials`, data, ...headers(key) })
export const getDeposits = (params: PaymentPageQuery) => request.get<PaginatedResponse<PaymentRecord>>({ url: '/admin/deposits', params: params as Record<string, unknown> })
export const getDeposit = (id: string) => request.get<{ data: PaymentRecord }>({ url: `/admin/deposits/${encodeURIComponent(id)}` })
export type PaymentActionData = Record<string, unknown>

export const actOnDeposit = (id: string, action: 'review' | 'approve' | 'reject' | 'cancel', data: PaymentActionData, key: string) => request.post<{ data: PaymentRecord }>({ url: `/admin/deposits/${encodeURIComponent(id)}/${action}`, data, ...headers(key) })
export const getWithdrawals = (params: PaymentPageQuery) => request.get<PaginatedResponse<PaymentRecord>>({ url: '/admin/withdrawals', params: params as Record<string, unknown> })
export const getWithdrawal = (id: string) => request.get<{ data: PaymentRecord }>({ url: `/admin/withdrawals/${encodeURIComponent(id)}` })
export const actOnWithdrawal = (id: string, action: 'review' | 'approve' | 'reject' | 'cancel' | 'manual-completion', data: PaymentActionData, key: string) => request.post<{ data: PaymentRecord }>({ url: `/admin/withdrawals/${encodeURIComponent(id)}/${action}`, data, ...headers(key) })
export const createIdempotencyKey = () => crypto.randomUUID()
