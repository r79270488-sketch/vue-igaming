import { defineStore } from 'pinia'
import { store } from '@/store'
import { cloneDeep } from 'lodash-es'
import remainingRouter from '@/router/modules/remaining'
import { flatMultiLevelRoutes } from '@/utils/routerHelper'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import type { NavigationItem } from '@/api/admin/types'

const { wsCache } = useCache()

export const componentAllowlist: Record<string, () => Promise<any>> = {
  'dashboard.index': () => import('@/views/admin/dashboard/index.vue'),
  'staff.index': () => import('@/views/admin/staff/index.vue'),
  'roles.index': () => import('@/views/admin/roles/index.vue'),
  'permissions.index': () => import('@/views/admin/permissions/index.vue'),
  'members.index': () => import('@/views/admin/members/index.vue'),
  'payments.overview': () => import('@/views/admin/payments/overview.vue'),
  'payments.providers': () => import('@/views/admin/payments/providers.vue'),
  'payments.channels': () => import('@/views/admin/payments/channels.vue'),
  'payments.deposits': () => import('@/views/admin/payments/operations.vue'),
  'payments.withdrawals': () => import('@/views/admin/payments/operations.vue'),
  'payments.operations': () => import('@/views/admin/payments/operations.vue')
}

export interface PermissionState {
  routers: AppRouteRecordRaw[]
  addRouters: AppRouteRecordRaw[]
  menuTabRouters: AppRouteRecordRaw[]
  menuRootPath: string
}

export const usePermissionStore = defineStore('permission', {
  state: (): PermissionState => ({
    routers: [],
    addRouters: [],
    menuTabRouters: [],
    menuRootPath: ''
  }),
  getters: {
    getRouters(): AppRouteRecordRaw[] {
      return this.routers
    },
    getAddRouters(): AppRouteRecordRaw[] {
      return flatMultiLevelRoutes(cloneDeep(this.addRouters))
    },
    getMenuTabRouters(): AppRouteRecordRaw[] {
      return this.menuTabRouters
    },
    getMenuRootPath(): string {
      return this.menuRootPath
    }
  },
  actions: {
    async generateRoutes(): Promise<unknown> {
      return new Promise<void>(async (resolve) => {
        let navItems = wsCache.get(CACHE_KEY.ROLE_ROUTERS) as NavigationItem[] | null
        if (!navItems || !Array.isArray(navItems)) {
          navItems = []
        }

        const adminRoutes = convertNavigationToRoutes(navItems, '/admin')
        const paymentRoutes: AppRouteRecordRaw = {
          path: '/admin/payments',
          name: 'payments',
          redirect: '/admin/payments/overview',
          meta: { title: 'Payment', icon: 'money', permission: 'payments.channels.view' },
          children: [
            { path: 'overview', name: 'payments.overview', component: componentAllowlist['payments.overview'], meta: { title: 'Overview', permission: 'payments.channels.view' } },
            { path: 'providers', name: 'payments.providers', component: componentAllowlist['payments.providers'], meta: { title: 'Providers', permission: 'payments.channels.view' } },
            { path: 'channels', name: 'payments.channels', component: componentAllowlist['payments.channels'], meta: { title: 'Channels', permission: 'payments.channels.view' } },
            { path: 'deposits', name: 'payments.deposits', component: componentAllowlist['payments.operations'], meta: { title: 'Deposits', permission: 'deposits.view' } },
            { path: 'withdrawals', name: 'payments.withdrawals', component: componentAllowlist['payments.operations'], meta: { title: 'Withdrawals', permission: 'withdrawals.view' } }
          ]
        }

        const layoutComponent = () => import('@/layout/Layout.vue')

        const processedRoutes: AppRouteRecordRaw[] = [
          {
            path: '/admin',
            component: layoutComponent,
            redirect: adminRoutes[0]?.path || '/403',
            name: 'AdminLayout',
            meta: {
              title: 'Admin',
              hidden: true
            },
            children: adminRoutes.concat(paymentRoutes) as any
          }
        ]

        this.addRouters = processedRoutes.concat([
          {
            path: '/:path(.*)*',
            component: () => import('@/views/Error/404.vue'),
            name: '404Page',
            meta: { hidden: true, breadcrumb: false }
          }
        ])

        this.routers = cloneDeep(remainingRouter).concat(processedRoutes)
        resolve()
      })
    },
    setMenuTabRouters(routers: AppRouteRecordRaw[]): void {
      this.menuTabRouters = routers
    },
    setMenuRootPath(path: string): void {
      this.menuRootPath = path
    },
    resetState(): void {
      this.routers = []
      this.addRouters = []
      this.menuTabRouters = []
      this.menuRootPath = ''
    }
  },
  persist: false
})

export function convertNavigationToRoutes(items: NavigationItem[], basePath: string): AppRouteRecordRaw[] {
  return items.flatMap((item) => {
    if (!item.path?.startsWith('/') || item.path.startsWith('//')) return []
    const routePath = basePath + item.path
    const componentLoader = item.component ? componentAllowlist[item.component] : undefined
    const children = convertNavigationToRoutes(item.children || [], routePath)
    if (!componentLoader && children.length === 0) return []

    const route: AppRouteRecordRaw = {
      path: routePath,
      component: componentLoader,
      name: item.key || '',
      meta: {
        title: item.title,
        icon: item.icon,
        alwaysShow: item.children && item.children.length > 0 ? true : undefined,
        hidden: false,
        permission: item.permission || undefined
      }
    }

    if (children.length > 0) {
      route.children = children
      route.redirect = children[0].path
    }

    return route
  })
}

export const usePermissionStoreWithOut = () => {
  return usePermissionStore(store)
}
