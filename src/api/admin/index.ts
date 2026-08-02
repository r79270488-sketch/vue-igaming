export interface PaginatedResponse<T> {
  data: T[]
  links: {
    first: string | null
    last: string | null
    prev: string | null
    next: string | null
  }
  meta: {
    current_page: number
    from: number | null
    last_page: number
    per_page: number
    to: number | null
    total: number
  }
}

export interface StaffMember {
  id: number
  name: string
  email: string
  status: string
  last_login_at: string | null
  created_at: string
  updated_at: string
  roles?: import('./types').RoleInfo[]
  permissions?: import('./types').PermissionInfo[]
}

export interface CreateStaffRequest {
  name: string
  email: string
  password: string
  role_ids?: number[]
}

export interface UpdateStaffRequest {
  name?: string
  email?: string
  password?: string
  status?: string
  role_ids?: number[]
}

export interface RoleItem {
  id: number
  name: string
  guard_name: string
  display_name: string
  is_system: boolean
  is_owner: boolean
  permissions?: import('./types').PermissionInfo[]
  created_at: string
  updated_at: string
}

export interface CreateRoleRequest {
  name: string
  display_name: string
  permission_ids: number[]
}

export interface UpdateRoleRequest {
  display_name?: string
  permission_ids?: number[]
}

export * from './types'
