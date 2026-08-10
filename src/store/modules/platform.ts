import { defineStore } from 'pinia'
import { store } from '@/store'
import { getPlatformProfile, logout as logoutApi } from '@/api/platform/auth'
import {
  getPlatformAccessToken,
  removePlatformAccessToken,
  type PlatformAdminInfo
} from '@/utils/platformAuth'

interface PlatformState {
  admin: PlatformAdminInfo | null
  isSetAdmin: boolean
}

export const usePlatformStore = defineStore('platform-admin', {
  state: (): PlatformState => ({
    admin: null,
    isSetAdmin: false
  }),
  getters: {
    getAdmin(): PlatformAdminInfo | null {
      return this.admin
    },
    getIsSetAdmin(): boolean {
      return this.isSetAdmin
    }
  },
  actions: {
    setAdmin(admin: PlatformAdminInfo): void {
      this.admin = admin
      this.isSetAdmin = true
    },
    async setPlatformInfoAction(): Promise<void> {
      if (!getPlatformAccessToken()) {
        this.resetState()
        return
      }

      const response = await getPlatformProfile()
      this.setAdmin(response.data)
    },
    async loginOut(): Promise<void> {
      try {
        await logoutApi()
      } catch {
        // The local platform token must still be removed when the API is unavailable.
      }
      removePlatformAccessToken()
      this.resetState()
    },
    resetState(): void {
      this.admin = null
      this.isSetAdmin = false
    }
  }
})

export const usePlatformStoreWithOut = () => usePlatformStore(store)
