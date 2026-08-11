import { createApp, defineComponent, nextTick, onBeforeUnmount, onMounted } from 'vue'
import { createMemoryHistory, createRouter, useRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setupStore } from '@/store'
import { usePermissionStoreWithOut } from '@/store/modules/permission'

const Page = (title: string) => defineComponent({ template: `<main>${title}</main>` })

const menuRoutes: AppRouteRecordRaw[] = [
  {
    path: '/admin/dashboard',
    name: 'dashboard',
    component: Page('Dashboard page'),
    meta: { title: 'Dashboard' }
  },
  {
    path: '/admin/payments',
    name: 'payments',
    redirect: '/admin/payments/overview',
    meta: { title: 'Payments', alwaysShow: true },
    children: [
      {
        path: '/admin/payments/overview',
        name: 'payments.overview',
        component: Page('Payments overview page'),
        meta: { title: 'Overview' }
      }
    ]
  },
  {
    path: '/admin/gaming',
    name: 'gaming',
    redirect: '/admin/gaming/overview',
    meta: { title: 'Gaming', alwaysShow: true },
    children: [
      {
        path: '/admin/gaming/overview',
        name: 'gaming.overview',
        component: Page('Gaming overview page'),
        meta: { title: 'Overview' }
      }
    ]
  }
]

const flush = async () => {
  await Promise.resolve()
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
}

const clickMenu = async (host: HTMLElement, parentLabel: string, childLabel: string) => {
  const parent = Array.from(host.querySelectorAll<HTMLElement>('.el-sub-menu__title')).find((item) =>
    item.textContent?.includes(parentLabel)
  )
  if (!parent) throw new Error(`Missing submenu: ${parentLabel}`)
  parent.click()
  await flush()
  const submenu = parent.closest('.el-sub-menu')
  const child = Array.from(submenu?.querySelectorAll<HTMLElement>('.el-menu-item') || []).find(
    (item) => item.textContent?.includes(childLabel)
  )
  if (!child) throw new Error(`Missing menu item: ${parentLabel} / ${childLabel}`)
  child.click()
  await flush()
  return child
}

describe('actual sidebar menu router integration', () => {
  let host: HTMLElement
  let unmount: () => void

  beforeEach(() => {
    Object.assign(globalThis, {
      defineComponent,
      nextTick,
      onBeforeUnmount,
      onMounted,
      useI18n: () => ({ t: (key: string) => key }),
      useRouter
    })
    host = document.createElement('div')
    document.body.append(host)
  })

  afterEach(() => {
    unmount?.()
    host.remove()
    usePermissionStoreWithOut().resetState()
  })

  it('renders Element Plus menu items and changes the actual router route after DOM clicks', async () => {
    const vue = await import('vue')
    Object.assign(globalThis, {
      computed: vue.computed,
      ref: vue.ref,
      unref: vue.unref,
      watch: vue.watch
    })
    const { default: Menu } = await import('@/layout/components/Menu/src/Menu.vue')
    const router = createRouter({
      history: createMemoryHistory(),
      routes: menuRoutes as never
    })
    await router.push('/admin/dashboard')
    await router.isReady()

    const app = createApp(
      defineComponent({
        components: { Menu },
        setup: () => ({ menus: menuRoutes }),
        template: '<Menu :menus="menus" />'
      })
    )
    setupStore(app)
    app.use(router)
    usePermissionStoreWithOut().routers = menuRoutes
    app.mount(host)
    unmount = () => app.unmount()
    await flush()

    const payments = await clickMenu(host, 'Payments', 'Overview')
    expect(router.currentRoute.value.fullPath).toBe('/admin/payments/overview')
    expect(payments.classList.contains('is-active')).toBe(true)

    const gaming = await clickMenu(host, 'Gaming', 'Overview')
    expect(router.currentRoute.value.fullPath).toBe('/admin/gaming/overview')
    expect(gaming.classList.contains('is-active')).toBe(true)
    expect(host.querySelectorAll('.el-menu-item.is-active')).toHaveLength(1)
  })
})
