const remainingRouter: AppRouteRecordRaw[] = [
  {
    path: '/redirect',
    component: () => import('@/layout/Layout.vue'),
    name: 'RedirectRoot',
    children: [
      {
        path: '/redirect/:path(.*)',
        name: 'Redirect',
        component: () => import('@/views/Redirect/Redirect.vue'),
        meta: {}
      }
    ],
    meta: {
      hidden: true,
      noTagsView: true
    }
  },
  {
    path: '/',
    redirect: '/admin',
    name: 'Root',
    meta: { hidden: true }
  },
  {
    path: '/admin',
    redirect: '/admin/dashboard',
    component: () => import('@/layout/Layout.vue'),
    name: 'AdminLayout',
    meta: { hidden: true },
    children: [
      {
        path: 'profile',
        component: () => import('@/views/Profile/Index.vue'),
        name: 'Profile',
        meta: { canTo: true, hidden: true, noTagsView: false, icon: 'ep:user', title: 'Profile' }
      }
    ]
  },
  {
    path: '/login',
    component: () => import('@/views/Login/Login.vue'),
    name: 'Login',
    meta: { hidden: true, title: 'Login', noTagsView: true }
  },
  {
    path: '/platform',
    redirect: '/platform/tenants',
    name: 'PlatformRoot',
    meta: { hidden: true }
  },
  {
    path: '/platform/login',
    component: () => import('@/views/Platform/PlatformLogin.vue'),
    name: 'PlatformLogin',
    meta: { hidden: true, title: 'Platform Admin Login', noTagsView: true }
  },
  {
    path: '/platform/tenants',
    component: () => import('@/views/Platform/PlatformTenants.vue'),
    name: 'PlatformTenants',
    meta: { hidden: true, title: 'Platform Tenants' }
  },
  {
    path: '/platform/tenants/:id',
    component: () => import('@/views/Platform/PlatformTenantDetail.vue'),
    name: 'PlatformTenantDetail',
    meta: { hidden: true, title: 'Tenant Management' }
  },
  {
    path: '/403',
    component: () => import('@/views/Error/403.vue'),
    name: 'NoAccess',
    meta: { hidden: true, title: '403', noTagsView: true }
  },
  {
    path: '/404',
    component: () => import('@/views/Error/404.vue'),
    name: 'NoFound',
    meta: { hidden: true, title: '404', noTagsView: true }
  }
]

export default remainingRouter
