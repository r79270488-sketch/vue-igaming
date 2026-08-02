import router, { registerDynamicRoute } from './router'
import { isRelogin } from '@/config/axios/service'
import { getAccessToken } from '@/utils/auth'
import { useTitle } from '@/hooks/web/useTitle'
import { useNProgress } from '@/hooks/web/useNProgress'
import { usePageLoading } from '@/hooks/web/usePageLoading'
import { useUserStoreWithOut } from '@/store/modules/user'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { safeRedirect } from '@/utils/safeRedirect'

const { start, done } = useNProgress()
const { loadStart, loadDone } = usePageLoading()

const whiteList = ['/login']

router.beforeEach(async (to, _from, next) => {
  start()
  loadStart()
  if (getAccessToken()) {
    if (to.path === '/login') {
      next({ path: '/admin' })
    } else {
      const userStore = useUserStoreWithOut()
      const permissionStore = usePermissionStoreWithOut()
      if (!userStore.getIsSetUser) {
        isRelogin.show = true
        try {
          await userStore.setUserInfoAction()
        } catch {
          isRelogin.show = false
          next('/login')
          return
        }
        isRelogin.show = false
        await permissionStore.generateRoutes()
        permissionStore.getAddRouters.forEach((route) => {
          registerDynamicRoute(route as never)
        })
        const redirect = safeRedirect(to.query.redirect, to.fullPath)
        next({ ...to, path: redirect, replace: true })
      } else {
        next()
      }
    }
  } else {
    if (whiteList.indexOf(to.path) !== -1) {
      next()
    } else {
      next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
    }
  }
})

router.afterEach((to) => {
  useTitle(to?.meta?.title as string)
  done()
  loadDone()
})
