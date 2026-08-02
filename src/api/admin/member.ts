import request from '@/config/axios'
import type { PaginatedResponse } from './index'

export type MemberStatus = 'active' | 'inactive'
export type MemberGender = 'unspecified' | 'male' | 'female'
export type MemberBankStatus = 'active' | 'inactive'
export type MemberAuditEventValue =
  | 'member.profile.updated'
  | 'member.status.changed'
  | 'member.bank.created'
  | 'member.bank.updated'
  | 'member.bank.status_changed'

export type MemberSortField = 'username' | 'status' | 'created_at' | 'updated_at'
export type SortDirection = 'asc' | 'desc'

export interface MemberListItem {
  id: number
  username: string
  nickname: string | null
  email_masked: string | null
  phone_masked: string | null
  gender: MemberGender
  locale: string | null
  status: MemberStatus
  is_internal: boolean
  created_at: string | null
  updated_at: string | null
}

export interface MemberDetail {
  id: number
  username: string
  nickname: string | null
  real_name: string | null
  email: string | null
  phone: string | null
  qq: string | null
  line: string | null
  facebook: string | null
  gender: MemberGender
  locale: string | null
  registration_ip: string | null
  registration_area: string | null
  registration_source: string | null
  status: MemberStatus
  is_internal: boolean
  created_at: string | null
  updated_at: string | null
}

export interface UpdateMemberProfileRequest {
  nickname?: string | null
  real_name?: string | null
  email?: string | null
  phone?: string | null
  qq?: string | null
  line?: string | null
  facebook?: string | null
  gender?: MemberGender
  locale?: string | null
  is_internal?: boolean
}

export interface UpdateMemberStatusRequest {
  status: MemberStatus
  reason: string
}

export interface MemberBank {
  id: number
  bank_code: string
  bank_name: string
  account_number_masked: string
  account_holder_name_masked: string
  registered_phone_masked: string | null
  status: MemberBankStatus
  created_at: string | null
  updated_at: string | null
}

export interface CreateMemberBankRequest {
  bank_code: string
  bank_name: string
  account_number: string
  account_holder_name: string
  registered_phone?: string | null
  branch_address?: string | null
  administrative_note?: string | null
}

export interface UpdateMemberBankRequest {
  bank_code?: string
  bank_name?: string
  account_number?: string
  registered_phone?: string | null
  account_holder_name?: string
  branch_address?: string | null
  administrative_note?: string | null
  status?: MemberBankStatus
}

export interface MemberAudit {
  id: number
  event: string
  subject: { type: string; id: number }
  actor: { type: string; id: number | null; name: string | null; email: string | null }
  changed_fields: string[]
  before: Record<string, unknown>
  after: Record<string, unknown>
  request_id: string | null
  created_at: string | null
}

export interface MemberListQuery {
  search?: string
  status?: MemberStatus
  is_internal?: boolean
  created_from?: string
  created_to?: string
  sort?: MemberSortField
  direction?: SortDirection
  page?: number
  per_page?: number
}

export interface BankListQuery {
  page?: number
  per_page?: number
}

export interface AuditListQuery {
  event?: MemberAuditEventValue
  actor_id?: number
  created_from?: string
  created_to?: string
  page?: number
  per_page?: number
}

export const getMemberList = (params: MemberListQuery) => {
  return request.get<PaginatedResponse<MemberListItem>>({ url: '/admin/members', params: params as Record<string, unknown> })
}

export const getMemberDetail = (id: number) => {
  return request.get<{ data: MemberDetail }>({ url: `/admin/members/${id}` })
}

export const updateMemberProfile = (id: number, data: UpdateMemberProfileRequest) => {
  return request.patch<{ data: MemberDetail }>({ url: `/admin/members/${id}`, data })
}

export const updateMemberStatus = (id: number, data: UpdateMemberStatusRequest) => {
  return request.patch<{ data: MemberDetail }>({ url: `/admin/members/${id}/status`, data })
}

export const getMemberBankList = (memberId: number, params: BankListQuery) => {
  return request.get<PaginatedResponse<MemberBank>>({ url: `/admin/members/${memberId}/banks`, params: params as Record<string, unknown> })
}

export const createMemberBank = (memberId: number, data: CreateMemberBankRequest) => {
  return request.post<{ data: MemberBank }>({ url: `/admin/members/${memberId}/banks`, data })
}

export const getMemberBankDetail = (memberId: number, bankId: number) => {
  return request.get<{ data: MemberBank }>({ url: `/admin/members/${memberId}/banks/${bankId}` })
}

export const updateMemberBank = (memberId: number, bankId: number, data: UpdateMemberBankRequest) => {
  return request.patch<{ data: MemberBank }>({ url: `/admin/members/${memberId}/banks/${bankId}`, data })
}

export const getMemberAuditList = (memberId: number, params: AuditListQuery) => {
  return request.get<PaginatedResponse<MemberAudit>>({ url: `/admin/members/${memberId}/audits`, params: params as Record<string, unknown> })
}