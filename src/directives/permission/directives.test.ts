import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { setupAuth } from '@/directives'
import { useUserStore } from '@/store/modules/user'

vi.mock('@/plugins/vueI18n', () => ({ i18n: undefined }))

describe('authorization directives', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('installs and renders permitted elements', async () => {
    const user = useUserStore()
    user.permissions = ['staff.create']
    user.roles = [{ name: 'support' }] as any
    const host = document.createElement('div')
    const app = createApp(defineComponent({ template: '<div><button v-hasPermi="[\'staff.create\']">create</button><button v-hasRole="[\'support\']">support</button></div>' }))
    app.use(createPinia())
    setActivePinia(app.config.globalProperties.$pinia)
    useUserStore().permissions = user.permissions
    useUserStore().roles = user.roles
    setupAuth(app)
    app.mount(host)
    await nextTick()
    expect(host.textContent).toContain('create')
    expect(host.textContent).toContain('support')
    app.unmount()
  })

  it('removes denied elements during render', async () => {
    const host = document.createElement('div')
    const app = createApp(defineComponent({ template: '<div><button v-hasPermi="[\'staff.delete\']">delete</button><button v-hasRole="[\'owner\']">owner</button></div>' }))
    const pinia = createPinia()
    app.use(pinia)
    setActivePinia(pinia)
    setupAuth(app)
    app.mount(host)
    await nextTick()
    expect(host.textContent).not.toContain('delete')
    expect(host.textContent).not.toContain('owner')
    app.unmount()
  })
})
