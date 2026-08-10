import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'

const mocks = vi.hoisted(() => ({
  message: vi.fn(),
  getAccessToken: vi.fn(),
  getPlatformAccessToken: vi.fn(),
  removeToken: vi.fn(),
  resetRouter: vi.fn(),
  deleteUserCache: vi.fn(),
  resetUser: vi.fn(),
  resetPermission: vi.fn()
}))

vi.mock('element-plus', () => ({ ElMessage: { error: mocks.message } }))
vi.mock('@/utils/auth', () => ({ getAccessToken: mocks.getAccessToken, removeToken: mocks.removeToken }))
vi.mock('@/utils/platformAuth', () => ({
  getPlatformAccessToken: mocks.getPlatformAccessToken,
  removePlatformAccessToken: vi.fn()
}))
vi.mock('@/router', () => ({ resetRouter: mocks.resetRouter }))
vi.mock('@/hooks/web/useCache', () => ({ deleteUserCache: mocks.deleteUserCache }))
vi.mock('@/store/modules/user', () => ({
  useUserStoreWithOut: () => ({ resetState: mocks.resetUser })
}))
vi.mock('@/store/modules/permission', () => ({
  usePermissionStoreWithOut: () => ({ resetState: mocks.resetPermission })
}))

import { resetUnauthorizedCleanup, service, sessionNavigation } from './service'

const request401 = (url: string) =>
  service.request({
    url,
    adapter: async (config) => {
      throw new AxiosError(
        'Unauthorized',
        'ERR_BAD_REQUEST',
        config,
        {},
        {
          status: 401,
          statusText: 'Unauthorized',
          data: {},
          headers: {},
          config,
          request: {}
        }
      )
    }
  })

describe('axios unauthorized interceptor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getAccessToken.mockReturnValue(null)
    mocks.getPlatformAccessToken.mockReturnValue(null)
    resetUnauthorizedCleanup()
    window.history.replaceState({}, '', '/admin/staff?active=1')
    vi.spyOn(sessionNavigation, 'redirect').mockImplementation(() => undefined)
  })

  it('cleans concurrent protected 401 responses once', async () => {
    const requests = [request401('/admin/auth/me'), request401('/admin/navigation')]
    await Promise.all(requests.map((request) => request.catch(() => undefined)))
    await Promise.resolve()
    expect(mocks.removeToken).toHaveBeenCalledTimes(1)
    expect(mocks.resetRouter).toHaveBeenCalledTimes(1)
    expect(mocks.resetUser).toHaveBeenCalledTimes(1)
    expect(mocks.resetPermission).toHaveBeenCalledTimes(1)
    expect(mocks.deleteUserCache).toHaveBeenCalledTimes(1)
    expect(mocks.message).toHaveBeenCalledTimes(1)
    expect(sessionNavigation.redirect).toHaveBeenCalledTimes(1)
    expect(sessionNavigation.redirect).toHaveBeenCalledWith(
      '/login?redirect=%2Fadmin%2Fstaff%3Factive%3D1'
    )
  })

  it('keeps login 401 local without session cleanup or notification', async () => {
    vi.clearAllMocks()
    resetUnauthorizedCleanup()
    const error = await request401('/admin/auth/login').catch((reason) => reason)
    await Promise.resolve()
    expect(error).toBeInstanceOf(AxiosError)
    expect(error.response?.status).toBe(401)
    expect(mocks.removeToken).toHaveBeenCalledTimes(0)
    expect(mocks.resetRouter).toHaveBeenCalledTimes(0)
    expect(mocks.resetUser).toHaveBeenCalledTimes(0)
    expect(mocks.resetPermission).toHaveBeenCalledTimes(0)
    expect(mocks.deleteUserCache).toHaveBeenCalledTimes(0)
    expect(mocks.message).toHaveBeenCalledTimes(0)
    expect(sessionNavigation.redirect).toHaveBeenCalledTimes(0)
  })

  it('attaches the persisted Tenant token to subsequent admin requests', async () => {
    mocks.getAccessToken.mockReturnValue('tenant-token')
    let requestConfig: any

    await service.request({
      url: '/admin/members',
      adapter: async (config) => {
        requestConfig = config
        return {
          data: { data: [] },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          request: { responseType: undefined }
        }
      }
    })

    expect(requestConfig.headers.Authorization).toBe('Bearer tenant-token')
  })
})
