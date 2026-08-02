import request from '@/config/axios'
import type { PaginatedResponse, StaffMember, CreateStaffRequest, UpdateStaffRequest } from './index'

export const getStaffList = (params: any) => {
  return request.get<PaginatedResponse<StaffMember>>({ url: '/admin/staff', params })
}

export const getStaffDetail = (id: number) => {
  return request.get<{ data: StaffMember }>({ url: `/admin/staff/${id}` })
}

export const createStaff = (data: CreateStaffRequest) => {
  return request.post<{ data: StaffMember }>({ url: '/admin/staff', data })
}

export const updateStaff = (id: number, data: UpdateStaffRequest) => {
  return request.patch<{ data: StaffMember }>({ url: `/admin/staff/${id}`, data })
}
