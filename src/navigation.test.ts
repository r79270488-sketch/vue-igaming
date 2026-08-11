import { describe, expect, it } from 'vitest'
import {
  buildMenuRoutes,
  componentAllowlist,
  convertNavigationToRoutes
} from '@/store/modules/permission'
import {
  canonicalMenuTargetPath,
  findRouteByPath,
  getRootMenuActivePath,
  resolveMenuPath
} from '@/layout/components/Menu/src/menuRoute'
import type { NavigationItem } from '@/api/admin/types'

const fullTree: NavigationItem[] = [
  {
    key: 'dashboard',
    title: 'Dashboard',
    path: '/dashboard',
    component: 'dashboard.index',
    icon: 'dashboard',
    permission: null,
    children: []
  },
  {
    key: 'administration',
    title: 'Administration',
    path: '/administration',
    component: '',
    icon: 'setting',
    permission: null,
    children: [
      {
        key: 'staff',
        title: 'Staff',
        path: '/staff',
        component: 'staff.index',
        icon: 'people',
        permission: 'staff.view',
        children: []
      },
      {
        key: 'roles',
        title: 'Roles',
        path: '/roles',
        component: 'roles.index',
        icon: 'admin_panel_settings',
        permission: 'roles.view',
        children: []
      },
      {
        key: 'permissions',
        title: 'Permissions',
        path: '/permissions',
        component: 'permissions.index',
        icon: 'lock',
        permission: 'permissions.view',
        children: []
      }
    ]
  },
  {
    key: 'members',
    title: 'Members',
    path: '/members',
    component: 'members.index',
    icon: 'people',
    permission: 'members.view',
    children: []
  },
  {
    key: 'payments',
    title: 'Payments',
    path: '/payments',
    component: '',
    icon: 'money',
    permission: null,
    children: [
      {
        key: 'payments.overview',
        title: 'Overview',
        path: '/overview',
        component: 'payments.overview',
        icon: 'money',
        permission: 'payments.channels.view',
        children: []
      },
      {
        key: 'payments.providers',
        title: 'Providers',
        path: '/providers',
        component: 'payments.providers',
        icon: 'office-building',
        permission: 'payments.channels.view',
        children: []
      },
      {
        key: 'payments.channels',
        title: 'Channels',
        path: '/channels',
        component: 'payments.channels',
        icon: 'connection',
        permission: 'payments.channels.view',
        children: []
      },
      {
        key: 'payments.deposits',
        title: 'Deposits',
        path: '/deposits',
        component: 'payments.deposits',
        icon: 'download',
        permission: 'deposits.view',
        children: []
      },
      {
        key: 'payments.withdrawals',
        title: 'Withdrawals',
        path: '/withdrawals',
        component: 'payments.withdrawals',
        icon: 'upload',
        permission: 'withdrawals.view',
        children: []
      }
    ]
  },
  {
    key: 'gaming',
    title: 'Gaming',
    path: '/gaming',
    component: '',
    icon: 'game',
    permission: null,
    children: [
      {
        key: 'gaming.overview',
        title: 'Overview',
        path: '/overview',
        component: 'gaming.overview',
        icon: 'data-line',
        permission: 'gaming.view',
        children: []
      },
      {
        key: 'gaming.topups',
        title: 'Gaming Coin Topups',
        path: '/topups',
        component: 'gaming.topups',
        icon: 'money',
        permission: 'gaming.topups.view',
        children: []
      },
      {
        key: 'gaming.providers',
        title: 'Providers & Games',
        path: '/providers',
        component: 'gaming.providers',
        icon: 'office-building',
        permission: 'gaming.providers.view',
        children: []
      },
      {
        key: 'gaming.transfers',
        title: 'Transfers',
        path: '/transfers',
        component: 'gaming.transfers',
        icon: 'switch',
        permission: 'gaming.transfers.view',
        children: []
      },
      {
        key: 'gaming.transactions',
        title: 'Transactions',
        path: '/transactions',
        component: 'gaming.transactions',
        icon: 'document',
        permission: 'gaming.transactions.view',
        children: []
      },
      {
        key: 'gaming.rewards',
        title: 'Rewards',
        path: '/rewards',
        component: 'gaming.rewards',
        icon: 'present',
        permission: 'gaming.rewards.view',
        children: []
      },
      {
        key: 'gaming.timeline',
        title: 'Financial Timeline',
        path: '/timeline',
        component: 'gaming.timeline',
        icon: 'time',
        permission: 'gaming.timeline.view',
        children: []
      }
    ]
  }
]

const collectComponents = (items: NavigationItem[]): string[] =>
  items.flatMap((item) => [
    ...(item.component ? [item.component] : []),
    ...collectComponents(item.children || [])
  ])

describe('Tenant admin navigation rendering', () => {
  it('renders the complete Phase 7-9 menu groups from the backend tree', () => {
    const routes = convertNavigationToRoutes(fullTree, '/admin')

    expect(routes).toHaveLength(5)
    const byName = Object.fromEntries(routes.map((route) => [route.name, route]))

    expect(byName['dashboard'].path).toBe('/admin/dashboard')
    expect(byName['members'].path).toBe('/admin/members')

    expect(byName['administration'].redirect).toBe('/admin/administration/staff')
    expect(byName['administration'].children?.map((child) => child.name)).toEqual([
      'staff',
      'roles',
      'permissions'
    ])

    expect(byName['payments'].redirect).toBe('/admin/payments/overview')
    expect(byName['payments'].children?.map((child) => child.path)).toEqual([
      '/admin/payments/overview',
      '/admin/payments/providers',
      '/admin/payments/channels',
      '/admin/payments/deposits',
      '/admin/payments/withdrawals'
    ])

    expect(byName['gaming'].redirect).toBe('/admin/gaming/overview')
    expect(byName['gaming'].children?.map((child) => child.path)).toEqual([
      '/admin/gaming/overview',
      '/admin/gaming/topups',
      '/admin/gaming/providers',
      '/admin/gaming/transfers',
      '/admin/gaming/transactions',
      '/admin/gaming/rewards',
      '/admin/gaming/timeline'
    ])
  })

  it('resolves every backend navigation component in the static registry', () => {
    const components = collectComponents(fullTree)

    expect(components).not.toHaveLength(0)
    for (const component of components) {
      expect(componentAllowlist).toHaveProperty(component)
      expect(typeof componentAllowlist[component]).toBe('function')
    }
  })

  it('fails safely for unknown component identifiers and never dynamically executes them', () => {
    const routes = convertNavigationToRoutes(
      [
        {
          key: 'unknown-leaf',
          title: 'Unknown Leaf',
          path: '/unknown',
          component: 'wallet.index',
          icon: '',
          permission: null,
          children: []
        },
        {
          key: 'unknown-group',
          title: 'Unknown Group',
          path: '/unknown-group',
          component: 'affiliate.index',
          icon: '',
          permission: null,
          children: [
            {
              key: 'staff',
              title: 'Staff',
              path: '/staff',
              component: 'staff.index',
              icon: '',
              permission: 'staff.view',
              children: []
            }
          ]
        }
      ],
      '/admin'
    )

    expect(routes).toHaveLength(1)
    expect(routes[0].name).toBe('unknown-group')
    expect(routes[0].children?.map((child) => child.name)).toEqual(['staff'])
    expect(componentAllowlist['wallet.index']).toBeUndefined()
    expect(componentAllowlist['affiliate.index']).toBeUndefined()
  })

  it('renders only the permission-filtered tree returned by the backend', () => {
    const filteredTree: NavigationItem[] = [
      fullTree[0],
      {
        ...fullTree[1],
        children: [fullTree[1].children![0]]
      }
    ]

    const routes = convertNavigationToRoutes(filteredTree, '/admin')

    expect(routes).toHaveLength(2)
    const byName = Object.fromEntries(routes.map((route) => [route.name, route]))

    expect(byName['dashboard']).toBeDefined()
    expect(byName['administration'].children?.map((child) => child.name)).toEqual(['staff'])
    expect(byName['administration'].children?.[0].meta?.permission).toBe('staff.view')
    expect(routes.some((route) => route.name === 'payments')).toBe(false)
    expect(routes.some((route) => route.name === 'gaming')).toBe(false)
    expect(routes.some((route) => route.name === 'members')).toBe(false)
  })

  it('exposes nested backend navigation as visible menu roots', () => {
    const menuRoutes = buildMenuRoutes(fullTree, [
      {
        path: '/admin',
        name: 'AdminLayout',
        meta: { hidden: true },
        children: []
      },
      {
        path: '/login',
        name: 'Login',
        meta: { hidden: true }
      }
    ] as AppRouteRecordRaw[])

    expect(menuRoutes.map((route) => route.name)).toEqual([
      'Login',
      'dashboard',
      'administration',
      'members',
      'payments',
      'gaming'
    ])
    expect(menuRoutes.find((route) => route.name === 'payments')?.children).toHaveLength(5)
    expect(menuRoutes.find((route) => route.name === 'gaming')?.children).toHaveLength(7)
  })

  it('removes a group when all of its children are unauthorized', () => {
    const menuRoutes = buildMenuRoutes([fullTree[0]], [
      {
        path: '/admin',
        name: 'AdminLayout',
        meta: { hidden: true },
        children: []
      }
    ] as AppRouteRecordRaw[])

    expect(menuRoutes.map((route) => route.name)).toEqual(['dashboard'])
    expect(menuRoutes).not.toHaveLength(0)
  })

  it('keeps every expected owner leaf in the visible menu tree', () => {
    const menuRoutes = buildMenuRoutes(fullTree, [])
    const leafNames = (routes: AppRouteRecordRaw[]): string[] =>
      routes.flatMap((route) =>
        route.children?.length ? leafNames(route.children) : [String(route.name)]
      )

    expect(leafNames(menuRoutes)).toEqual([
      'dashboard',
      'staff',
      'roles',
      'permissions',
      'members',
      'payments.overview',
      'payments.providers',
      'payments.channels',
      'payments.deposits',
      'payments.withdrawals',
      'gaming.overview',
      'gaming.topups',
      'gaming.providers',
      'gaming.transfers',
      'gaming.transactions',
      'gaming.rewards',
      'gaming.timeline'
    ])
  })

  it('composes logical child paths exactly once', () => {
    expect(resolveMenuPath('/admin', '/gaming')).toBe('/admin/gaming')
    expect(resolveMenuPath('/admin/gaming', '/overview')).toBe('/admin/gaming/overview')
    expect(resolveMenuPath('/admin/gaming', '/admin/gaming/overview')).toBe(
      '/admin/gaming/overview'
    )
    expect(resolveMenuPath('/admin/payments', '/admin/payments/deposits')).toBe(
      '/admin/payments/deposits'
    )
  })

  it('resolves canonical nested routes and never duplicates the namespace', () => {
    const routes = convertNavigationToRoutes(fullTree, '/admin')
    const result = findRouteByPath(routes, '/admin/gaming/overview')

    expect(result?.fullPath).toBe('/admin/gaming/overview')
    expect(result?.fullPath).not.toContain('/admin/gaming/admin/gaming')
    expect(findRouteByPath(routes, '/admin/payments/deposits')?.fullPath).toBe(
      '/admin/payments/deposits'
    )
  })

  it('uses the canonical route exactly once for menu clicks', () => {
    const routes = convertNavigationToRoutes(fullTree, '/admin')

    expect(canonicalMenuTargetPath(routes, '/admin/gaming/overview')).toBe('/admin/gaming/overview')
    expect(canonicalMenuTargetPath(routes, '/admin/payments/deposits')).toBe(
      '/admin/payments/deposits'
    )
    expect(canonicalMenuTargetPath(routes, '/admin/gaming/overview')).not.toContain(
      '/admin/gaming/admin/gaming'
    )
  })

  it.each([
    ['/admin/payments/overview', 'payments.overview'],
    ['/admin/payments/providers', 'payments.providers'],
    ['/admin/payments/channels', 'payments.channels'],
    ['/admin/payments/deposits', 'payments.deposits'],
    ['/admin/payments/withdrawals', 'payments.withdrawals'],
    ['/admin/gaming/overview', 'gaming.overview'],
    ['/admin/gaming/topups', 'gaming.topups'],
    ['/admin/gaming/providers', 'gaming.providers'],
    ['/admin/gaming/transfers', 'gaming.transfers'],
    ['/admin/gaming/transactions', 'gaming.transactions'],
    ['/admin/gaming/rewards', 'gaming.rewards'],
    ['/admin/gaming/timeline', 'gaming.timeline']
  ])('uses the absolute canonical click target for %s', (path, name) => {
    const routes = convertNavigationToRoutes(fullTree, '/admin')
    const route = findRouteByPath(routes, path)

    expect(route?.route.name).toBe(name)
    expect(canonicalMenuTargetPath(routes, path)).toBe(path)
    expect(canonicalMenuTargetPath(routes, path)).not.toContain(`${path}/admin`)
  })

  it('keeps only the selected child active while its parent remains expanded', () => {
    const routes = convertNavigationToRoutes(fullTree, '/admin')
    const selectedPath = '/admin/gaming/timeline'
    const gaming = routes.find((route) => route.name === 'gaming')

    expect(gaming?.children?.map((child) => child.path === selectedPath)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      true
    ])
    expect(getRootMenuActivePath(routes, selectedPath)).toBe('/admin/gaming')
    expect(gaming?.children?.every((child) => child.path.startsWith('/admin/gaming/'))).toBe(true)
  })

  it('preserves readable labels and a clickable menu item target', () => {
    const routes = convertNavigationToRoutes(fullTree, '/admin')
    const labels = routes
      .flatMap((route) => route.children || [])
      .filter((route) => route.name?.toString().startsWith('gaming.'))
      .map((route) => route.meta?.title)

    expect(labels).toEqual([
      'Overview',
      'Gaming Coin Topups',
      'Providers & Games',
      'Transfers',
      'Transactions',
      'Rewards',
      'Financial Timeline'
    ])
    expect(findRouteByPath(routes, '/admin/gaming/overview')?.fullPath).toBe(
      '/admin/gaming/overview'
    )
  })
})
