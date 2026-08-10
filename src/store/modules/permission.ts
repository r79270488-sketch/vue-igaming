import { defineStore } from 'pinia'
import { store } from '@/store'
import { cloneDeep } from 'lodash-es'
import remainingRouter from '@/router/modules/remaining'
import { flatMultiLevelRoutes } from '@/utils/routerHelper'
import { hasPermissionValue } from '@/utils/access'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import type { NavigationItem } from '@/api/admin/types'
import { useUserStoreWithOut } from './user'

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
        const paymentRoutes: AppRouteRecordRaw = {
          path: '/admin/payments',
          name: 'payments',
          redirect: '/admin/payments/overview',
          meta: { title: 'Payment', icon: 'money', permission: 'payments.channels.view' },
          children: [
            {
              path: 'overview',
              name: 'payments.overview',
              component: componentAllowlist['payments.overview'],
              meta: { title: 'Overview', permission: 'payments.channels.view' }
            },
            {
              path: 'providers',
              name: 'payments.providers',
              component: componentAllowlist['payments.providers'],
              meta: { title: 'Providers', permission: 'payments.channels.view' }
            },
            {
              path: 'channels',
              name: 'payments.channels',
              component: componentAllowlist['payments.channels'],
              meta: { title: 'Channels', permission: 'payments.channels.view' }
            },
            {
              path: 'deposits',
              name: 'payments.deposits',
              component: componentAllowlist['payments.operations'],
              meta: { title: 'Deposits', permission: 'deposits.view' }
            },
            {
              path: 'withdrawals',
              name: 'payments.withdrawals',
              component: componentAllowlist['payments.operations'],
              meta: { title: 'Withdrawals', permission: 'withdrawals.view' }
            }
          ]
        }

        const gamingRoutes: AppRouteRecordRaw = {
          path: '/admin/gaming',
          name: 'gaming',
          redirect: '/admin/gaming/overview',
          meta: { title: 'Gaming', icon: 'game', permission: 'gaming.view' },
          children: [
            {
              path: 'overview',
              name: 'gaming.overview',
              component: componentAllowlist['gaming.overview'],
              meta: { title: 'Overview', permission: 'gaming.view' }
            },
            {
              path: 'topups',
              name: 'gaming.topups',
              component: componentAllowlist['gaming.topups'],
              meta: { title: 'Coin Topups', permission: 'gaming.topups.view' }
            },
            {
              path: 'providers',
              name: 'gaming.providers',
              component: componentAllowlist['gaming.providers'],
              meta: { title: 'Providers & Games', permission: 'gaming.providers.view' }
            },
            {
              path: 'transfers',
              name: 'gaming.transfers',
              component: componentAllowlist['gaming.transfers'],
              meta: { title: 'Transfers', permission: 'gaming.transfers.view' }
            },
            {
              path: 'transactions',
              name: 'gaming.transactions',
              component: componentAllowlist['gaming.transactions'],
              meta: { title: 'Game Transactions', permission: 'gaming.transactions.view' }
            },
            {
              path: 'rewards',
              name: 'gaming.rewards',
              component: componentAllowlist['gaming.rewards'],
              meta: { title: 'Rewards', permission: 'gaming.rewards.view' }
            },
            {
              path: 'timeline',
              name: 'gaming.timeline',
              component: componentAllowlist['gaming.timeline'],
              meta: { title: 'Financial Timeline', permission: 'gaming.timeline.view' }
            },
          ]
        }

        const layoutComponent = () => import('@/layout/Layout.vue')
        const permissions = useUserStoreWithOut().permissions
        const canView = (permission: string) => hasPermissionValue(permissions, [permission])
        const authorizedGamingRoutes = canView('gaming.view')
          ? {
              ...gamingRoutes,
              children: gamingRoutes.children?.filter((route) =>
                canView(String(route.meta?.permission || ''))
              )
            }
          : null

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
            children: adminRoutes.concat([paymentRoutes, ...(authorizedGamingRoutes ? [authorizedGamingRoutes] : [])]) as any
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

export function convertNavigationToRoutes(
  items: NavigationItem[],
  basePath: string
): AppRouteRecordRaw[] {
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
