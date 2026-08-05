import request from '@/config/axios'
import type { PaginatedResponse } from './index'

export type WalletStatus = 'active' | 'frozen'
export type WalletDirection = 'credit' | 'debit'
export type WalletAdjustmentStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'expired'
  | 'executing'
  | 'executed'
  | 'failed'
export type WalletResultType =
  | 'projection_mismatch'
  | 'missing_financial_event'
  | 'ledger_continuity_mismatch'
  | 'invalid_reversal_chain'
  | 'ownership_inconsistency'
  | 'ambiguous_opening_balance'
export type ReconciliationStatus =
  'open' | 'investigating' | 'resolution_pending' | 'resolved' | 'blocked'

export interface WalletSummary {
  id: string
  currency: string
  balance: string
  status: WalletStatus
  created_at: string | null
  updated_at: string | null
}

export interface WalletLedgerEntry {
  id: string
  direction: WalletDirection
  amount: string
  balance_before: string
  balance_after: string
  currency: string
  operation_type: string
  external_reference: string | null
  actor: { type: string; name: string | null }
  reason: string | null
  reversed: boolean
  is_reversal: boolean
  created_at: string | null
}

export interface WalletAdjustment {
  id: string
  direction: WalletDirection
  amount: string
  currency: string
  reason: string
  status: WalletAdjustmentStatus
  requested_by: { id: number; name: string | null }
  approved_by: { id: number; name: string | null } | null
  resulting_ledger_entry_id: string | null
  expires_at: string
  requested_at: string
  approved_at: string | null
  executed_at: string | null
  created_at: string | null
}

export interface WalletReconciliationCase {
  id: string
  result_type: WalletResultType
  projected_balance: string
  ledger_balance: string
  difference: string
  status: ReconciliationStatus
  detected_at: string | null
  resolved_at: string | null
  resolved_by: string | null
  resolution_request_id: string | null
  resolved_by_ledger_entry_id: string | null
}

export interface WalletPageQuery {
  page?: number
  per_page?: number
}
export interface WalletLedgerQuery extends WalletPageQuery {
  direction?: WalletDirection
  operation_type?: string
  created_from?: string
  created_to?: string
}
export interface WalletAdjustmentQuery extends WalletPageQuery {
  status?: WalletAdjustmentStatus
  direction?: WalletDirection
}
export interface WalletAdjustmentCreate {
  direction: WalletDirection
  amount: string
  reason: string
  expires_at?: string
}
export interface WalletReason {
  reason: string
}

export const createIdempotencyKey = (): string => crypto.randomUUID()

const mutationHeaders = (idempotencyKey: string) => ({
  headers: { 'Idempotency-Key': idempotencyKey }
})

export const getWalletSummary = (memberId: number) =>
  request.get<{ data: WalletSummary }>({ url: `/admin/members/${memberId}/wallet` })
export const getWalletLedger = (memberId: number, params: WalletLedgerQuery) =>
  request.get<PaginatedResponse<WalletLedgerEntry>>({
    url: `/admin/members/${memberId}/wallet/ledger`,
    params: params as Record<string, unknown>
  })
export const getWalletAdjustments = (memberId: number, params: WalletAdjustmentQuery) =>
  request.get<PaginatedResponse<WalletAdjustment>>({
    url: `/admin/members/${memberId}/wallet/adjustments`,
    params: params as Record<string, unknown>
  })
export const createWalletAdjustment = (
  memberId: number,
  data: WalletAdjustmentCreate,
  idempotencyKey: string
) =>
  request.post<{ data: WalletAdjustment }>({
    url: `/admin/members/${memberId}/wallet/adjustments`,
    data,
    ...mutationHeaders(idempotencyKey)
  })
export const getWalletAdjustment = (memberId: number, adjustmentId: string) =>
  request.get<{ data: WalletAdjustment }>({
    url: `/admin/members/${memberId}/wallet/adjustments/${adjustmentId}`
  })
export const approveWalletAdjustment = (
  memberId: number,
  adjustmentId: string,
  data: WalletReason,
  idempotencyKey: string
) =>
  request.post<{ data: WalletAdjustment }>({
    url: `/admin/members/${memberId}/wallet/adjustments/${adjustmentId}/approve`,
    data,
    ...mutationHeaders(idempotencyKey)
  })
export const rejectWalletAdjustment = (
  memberId: number,
  adjustmentId: string,
  data: WalletReason,
  idempotencyKey: string
) =>
  request.post<{ data: WalletAdjustment }>({
    url: `/admin/members/${memberId}/wallet/adjustments/${adjustmentId}/reject`,
    data,
    ...mutationHeaders(idempotencyKey)
  })
export const cancelWalletAdjustment = (
  memberId: number,
  adjustmentId: string,
  idempotencyKey: string
) =>
  request.post<{ data: WalletAdjustment }>({
    url: `/admin/members/${memberId}/wallet/adjustments/${adjustmentId}/cancel`,
    data: {},
    ...mutationHeaders(idempotencyKey)
  })
export const executeWalletAdjustment = (
  memberId: number,
  adjustmentId: string,
  idempotencyKey: string
) =>
  request.post<{ data: WalletAdjustment }>({
    url: `/admin/members/${memberId}/wallet/adjustments/${adjustmentId}/execute`,
    data: {},
    ...mutationHeaders(idempotencyKey)
  })
export const freezeWallet = (memberId: number, data: WalletReason, idempotencyKey: string) =>
  request.post<{ data: WalletSummary }>({
    url: `/admin/members/${memberId}/wallet/freeze`,
    data,
    ...mutationHeaders(idempotencyKey)
  })
export const unfreezeWallet = (memberId: number, data: WalletReason, idempotencyKey: string) =>
  request.post<{ data: WalletSummary }>({
    url: `/admin/members/${memberId}/wallet/unfreeze`,
    data,
    ...mutationHeaders(idempotencyKey)
  })
export const scanWalletReconciliation = (memberId: number, idempotencyKey: string) =>
  request.post<{ data: WalletReconciliationCase }>({
    url: `/admin/members/${memberId}/wallet/reconciliation/scan`,
    data: {},
    ...mutationHeaders(idempotencyKey)
  })
export const getWalletReconciliations = (memberId: number, params: WalletPageQuery) =>
  request.get<PaginatedResponse<WalletReconciliationCase>>({
    url: `/admin/members/${memberId}/wallet/reconciliation`,
    params: params as Record<string, unknown>
  })
export const getWalletReconciliation = (memberId: number, caseId: string) =>
  request.get<{ data: WalletReconciliationCase }>({
    url: `/admin/members/${memberId}/wallet/reconciliation/${caseId}`
  })
export const resolveWalletReconciliation = (
  memberId: number,
  caseId: string,
  data: WalletReason,
  idempotencyKey: string
) =>
  request.post<{ data: WalletReconciliationCase & { resolution_request_public_id?: string } }>({
    url: `/admin/members/${memberId}/wallet/reconciliation/${caseId}/resolve`,
    data,
    ...mutationHeaders(idempotencyKey)
  })
