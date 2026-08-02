import { store } from '@/store'
import { defineStore } from 'pinia'
import { getAccessToken, removeToken } from '@/utils/auth'
import { CACHE_KEY, useCache, deleteUserCache } from '@/hooks/web/useCache'
import { getAdminProfile, logout as logoutApi, getNavigation } from '@/api/admin/auth'
import type { AdminInfo, NavigationItem, PermissionInfo, RoleInfo, TenantInfo } from '@/api/admin/types'

const { wsCache } = useCache()

interface UserState {
  permissions: string[]
  roles: RoleInfo[]
  isSetUser: boolean
  user: AdminInfo | null
  tenant: TenantInfo | null
  navigation: NavigationItem[]
}

export const useUserStore = defineStore('admin-user', {
  state: (): UserState => ({
    permissions: [],
    roles: [],
    isSetUser: false,
    user: null,
    tenant: null,
    navigation: []
  }),
  getters: {
    getPermissions(): string[] {
      return this.permissions
    },
    getRoles(): RoleInfo[] {
      return this.roles
    },
    getIsSetUser(): boolean {
      return this.isSetUser
    },
    getUser(): AdminInfo | null {
      return this.user
    },
    getTenant(): TenantInfo | null {
      return this.tenant
    },
    getNavigation(): NavigationItem[] {
      return this.navigation
    }
  },
  actions: {
    async setUserInfoAction() {
      if (!getAccessToken()) {
        this.resetState()
        return null
      }
      try {
        const profile = await getAdminProfile()
        this.permissions = (profile?.permissions || []).map((p: PermissionInfo) => p.name)
        this.roles = profile?.roles || []
        this.user = {
          id: profile?.id,
          name: profile?.name,
          email: profile?.email,
          status: profile?.status,
          last_login_at: profile?.last_login_at,
          created_at: profile?.created_at,
          updated_at: profile.updated_at,
          avatar: profile.avatar,
          nickname: profile.nickname
        }
        this.tenant = profile?.tenant || null
        this.isSetUser = true

        const navRes = await getNavigation()
        this.navigation = navRes?.data || []
        wsCache.set(CACHE_KEY.ROLE_ROUTERS, this.navigation)
      } catch {
        this.resetState()
        throw new Error('Failed to load user profile')
      }
    },
    async loginOut() {
      try {
        await logoutApi()
      } catch {}
      removeToken()
      deleteUserCache()
      wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
      this.resetState()
    },
    resetState() {
      this.permissions = []
      this.roles = []
      this.isSetUser = false
      this.user = null
      this.tenant = null
      this.navigation = []
    }
  }
})

export const useUserStoreWithOut = () => {
  return useUserStore(store)
}
