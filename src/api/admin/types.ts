export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  admin: AdminInfo
  token: string
  tenant: TenantInfo
  roles: RoleInfo[]
  permissions: PermissionInfo[]
}

export interface TenantLoginResponse {
  data: LoginResponse
}

export interface AdminInfo {
  id: number
  name: string
  email: string
  status: string
  last_login_at: string | null
  created_at: string
  updated_at: string
  avatar?: string
  nickname?: string
}

export interface AdminProfile {
  id: number
  name: string
  email: string
  status: string
  last_login_at: string | null
  created_at: string
  updated_at: string
  avatar?: string
  nickname?: string
  tenant?: TenantInfo
  roles?: RoleInfo[]
  permissions?: PermissionInfo[]
}

export interface TenantInfo {
  id: number
  name: string
  slug: string
  status: string
  default_currency: string
  default_locale: string
  timezone: string
}

export interface RoleInfo {
  id: number
  name: string
  guard_name: string
  display_name: string
  is_system: boolean
  is_owner: boolean
  permissions?: PermissionInfo[]
}

export interface PermissionInfo {
  id: number
  name: string
  guard_name: string
  display_name: string
  group: string
  description: string | null
}

export interface NavigationItem {
  key: string
  title: string
  path: string
  component: string
  icon: string
  permission: string | null
  children: NavigationItem[]
}
