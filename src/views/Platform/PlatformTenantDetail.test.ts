import { createApp, nextTick } from 'vue'
import ElementPlus from 'element-plus'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PlatformTenantDetail from './PlatformTenantDetail.vue'

const mocks = vi.hoisted(() => ({
  getManagement: vi.fn(),
  syncCatalog: vi.fn(),
  checkStatus: vi.fn(),
  recover: vi.fn(),
  success: vi.fn()
}))

vi.mock('@/api/platform/tenants', () => ({
  checkPlatformGamingStatus: mocks.checkStatus,
  configurePlatformPayment: vi.fn(),
  createPlatformTenantAdmin: vi.fn(),
  createPlatformTenantDomain: vi.fn(),
  getPlatformTenantManagement: mocks.getManagement,
  recoverPlatformGamingProvisioning: mocks.recover,
  syncPlatformGamingCatalog: mocks.syncCatalog,
  updatePlatformTenant: vi.fn(),
  updatePlatformTenantAdmin: vi.fn(),
  updatePlatformTenantDomain: vi.fn()
}))

vi.mock('element-plus', async (original) => {
  const actual = await original<typeof import('element-plus')>()
  return { ...actual, ElMessage: { success: mocks.success } }
})

const management = {
  tenant: {
    id: 1,
    name: 'Staging Walkthrough Tenant',
    slug: 'staging-walkthrough',
    status: 'active',
    default_currency: 'IDR',
    default_locale: 'en',
    timezone: 'UTC',
    created_at: '2026-08-10T16:35:07+00:00',
    updated_at: '2026-08-10T16:35:07+00:00',
    domains: [
      {
        id: 1,
        domain: 'demo.saktiplay.it.com',
        is_primary: true,
        status: 'active',
        verified_at: null
      }
    ]
  },
  payment: {
    provider: 'OwnPay',
    configuration_state: 'not_configured',
    enabled: false,
    base_url: 'https://pay.linkpro.games',
    api_credential: 'missing',
    webhook_secret: 'missing',
    callback_alias: null,
    callback_url: null,
    version: null,
    activated_at: null,
    channels: []
  },
  gaming: {
    aggregator: 'Own Aggregator / Dash',
    platform_connectivity: 'connected',
    provisioning_status: 'completed',
    agent_code: 'SAASTAGINGW4AC133F2',
    agent_status: 'active',
    credential_state: 'configured',
    credential_version: 1,
    last_provisioning_attempt: '2026-08-11T03:09:35+00:00',
    last_error: null,
    catalog: {
      providers: 21,
      games: 4232,
      tenant_games: 4232,
      enabled_games: 0,
      last_sync: '2026-08-11T03:09:35+00:00'
    }
  },
  admins: [],
  health: { tenant_active: true, active_domains: 1, failed_jobs: 4, pending_jobs: 0 },
  audit: [
    {
      id: 1,
      action: 'gaming.catalog.sync.requested',
      subject_type: 'tenant',
      subject_id: '1',
      after: { providers: 21, games: 4232 },
      created_at: '2026-08-11T03:09:35+00:00'
    }
  ]
}

const flush = async () => {
  await Promise.resolve()
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
}

const clickTab = async (host: HTMLElement, label: string) => {
  const tab = Array.from(host.querySelectorAll<HTMLElement>('.el-tabs__item')).find(
    (item) => item.textContent?.trim() === label
  )
  if (!tab) throw new Error(`Missing tab: ${label}`)
  tab.click()
  await flush()
}

describe('PlatformTenantDetail presentation', () => {
  let host: HTMLElement
  let unmount: () => void

  beforeEach(() => {
    mocks.getManagement.mockResolvedValue({ data: management })
    mocks.syncCatalog.mockResolvedValue({ data: { providers: 21, games: 4232 } })
    mocks.checkStatus.mockResolvedValue({})
    mocks.recover.mockResolvedValue({})
    host = document.createElement('div')
    document.body.append(host)
  })

  afterEach(() => {
    unmount?.()
    host.remove()
    vi.clearAllMocks()
  })

  it('separates summary values and renders compact payment, gaming, catalog and health states', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/platform/tenants/:id', component: PlatformTenantDetail }]
    })
    await router.push('/platform/tenants/1')
    await router.isReady()
    const app = createApp(PlatformTenantDetail)
    app.use(router)
    app.use(ElementPlus)
    app.mount(host)
    unmount = () => app.unmount()
    await flush()

    expect(host.textContent).toContain('Staging Walkthrough Tenant')
    expect(host.textContent).toContain('staging-walkthrough · ID 1')
    expect(host.textContent).toContain('demo.saktiplay.it.com')
    expect(host.querySelector('.metric-card .label')?.textContent).toBe('Domain Utama')
    expect(host.querySelector('.metric-card .metric-value')?.textContent).toContain(
      'demo.saktiplay.it.com'
    )

    await clickTab(host, 'Payment')
    expect(host.textContent).toContain('Provider Payment')
    expect(host.textContent).toContain('Belum Dikonfigurasi')
    expect(host.textContent).toContain('Belum ada channel payment.')

    await clickTab(host, 'Gaming')
    expect(host.textContent).toContain('Platform Connection')
    expect(host.textContent).toContain('SAASTAGINGW4AC133F2')
    expect(host.textContent).toContain('Merchant Credential')

    let release: (() => void) | undefined
    mocks.syncCatalog.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve({ data: {} })))
    )
    const syncButton = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find((button) =>
      button.textContent?.includes('Sinkronkan katalog')
    )
    syncButton?.click()
    await nextTick()
    expect(syncButton?.disabled).toBe(true)
    release?.()
    await flush()
    expect(syncButton?.disabled).toBe(false)

    await clickTab(host, 'Katalog')
    expect(host.textContent).toContain('4.232')
    expect(host.textContent).toContain('Tenant Projection')
    expect(host.textContent).toContain('Enabled')

    await clickTab(host, 'Kesehatan / Audit')
    expect(host.textContent).toContain('Job gagal')
    expect(host.textContent).toContain('11 Agu 2026')
    expect(host.textContent).not.toContain('2026-08-11T03:09:35+00:00')
  })
})
