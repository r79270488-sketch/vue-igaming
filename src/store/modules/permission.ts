import { defineStore } from 'pinia'
import { store } from '@/store'
import { cloneDeep } from 'lodash-es'
import remainingRouter from '@/router/modules/remaining'
import { flatMultiLevelRoutes, pathResolve } from '@/utils/routerHelper'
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
  'payments.operations': () => import('@/views/admin/payments/operations.vue'),
  'gaming.overview': () => import('@/views/admin/gaming/overview.vue'),
  'gaming.providers': () => import('@/views/admin/gaming/providers.vue'),
  'gaming.topups': () => import('@/views/admin/gaming/activity.vue'),
  'gaming.transfers': () => import('@/views/admin/gaming/activity.vue'),
  'gaming.transactions': () => import('@/views/admin/gaming/activity.vue'),
  'gaming.rewards': () => import('@/views/admin/gaming/activity.vue'),
  'gaming.timeline': () => import('@/views/admin/gaming/timeline.vue')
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
            children: adminRoutes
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

        this.routers = buildMenuRoutes(navItems, remainingRouter)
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

export function convertNavigationToRoutes(
  items: NavigationItem[],
  basePath: string
): AppRouteRecordRaw[] {
  return items.flatMap((item) => {
    if (!item.path?.startsWith('/') || item.path.startsWith('//')) return []
    const routePath = pathResolve(basePath, item.path)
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

export function buildMenuRoutes(
  items: NavigationItem[],
  staticRoutes: AppRouteRecordRaw[] = remainingRouter
): AppRouteRecordRaw[] {
  return cloneDeep(staticRoutes)
    .filter((route) => route.name !== 'AdminLayout')
    .concat(convertNavigationToRoutes(items, '/admin'))
}

export const usePermissionStoreWithOut = () => {
  return usePermissionStore(store)
}
