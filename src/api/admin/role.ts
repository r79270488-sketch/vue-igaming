import request from '@/config/axios'
import type { PaginatedResponse, RoleItem, CreateRoleRequest, UpdateRoleRequest } from './index'

export const getRoleList = (params?: any) => {
  return request.get<PaginatedResponse<RoleItem>>({ url: '/admin/roles', params })
}

export const getRoleDetail = (id: number) => {
  return request.get<{ data: RoleItem }>({ url: `/admin/roles/${id}` })
}

export const createRole = (data: CreateRoleRequest) => {
  return request.post<{ data: RoleItem }>({ url: '/admin/roles', data })
}

export const updateRole = (id: number, data: UpdateRoleRequest) => {
  return request.patch<{ data: RoleItem }>({ url: `/admin/roles/${id}`, data })
}

export const getPermissionList = () => {
  return request.get<{ data: import('./types').PermissionInfo[] }>({ url: '/admin/permissions' })
}

export const getDelegablePermissions = () => {
  return request.get<{ data: import('./types').PermissionInfo[] }>({
    url: '/admin/permissions/delegable',
    suppressGlobalError: true
  })
}

export const getAssignableRoles = () => {
  return request.get<{ data: RoleItem[] }>({
    url: '/admin/roles/assignable',
    suppressGlobalError: true
  })
}
