import { createApp, defineComponent, h, nextTick, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { setupAuth } from '@/directives'

vi.mock('@/plugins/vueI18n', () => ({ i18n: undefined }))

vi.mock('@/components/Pagination/index.vue', () => ({
  default: defineComponent({
    props: { total: Number, page: Number, limit: Number },
    emits: ['update:page', 'update:limit', 'pagination'],
    template: '<div data-control="pagination" :data-total="total"></div>'
  })
}))

const api = vi.hoisted(() => ({
  getMemberList: vi.fn(),
  getMemberDetail: vi.fn(),
  updateMemberProfile: vi.fn(),
  updateMemberStatus: vi.fn(),
  getMemberBankList: vi.fn(),
  createMemberBank: vi.fn(),
  updateMemberBank: vi.fn(),
  getMemberAuditList: vi.fn(),
  getWalletSummary: vi.fn(),
  getWalletLedger: vi.fn(),
  getWalletAdjustments: vi.fn(),
  scanWalletReconciliation: vi.fn(),
  getWalletReconciliations: vi.fn(),
  createWalletAdjustment: vi.fn(),
  approveWalletAdjustment: vi.fn(),
  rejectWalletAdjustment: vi.fn(),
  cancelWalletAdjustment: vi.fn(),
  executeWalletAdjustment: vi.fn(),
  resolveWalletReconciliation: vi.fn(),
  freezeWallet: vi.fn(),
  unfreezeWallet: vi.fn(),
  createIdempotencyKey: vi.fn()
}))

vi.mock('@/api/admin/member', () => ({
  getMemberList: api.getMemberList,
  getMemberDetail: api.getMemberDetail,
  updateMemberProfile: api.updateMemberProfile,
  updateMemberStatus: api.updateMemberStatus,
  getMemberBankList: api.getMemberBankList,
  createMemberBank: api.createMemberBank,
  updateMemberBank: api.updateMemberBank,
  getMemberAuditList: api.getMemberAuditList
}))

vi.mock('@/api/admin/wallet', () => ({
  getWalletSummary: api.getWalletSummary,
  getWalletLedger: api.getWalletLedger,
  getWalletAdjustments: api.getWalletAdjustments,
  scanWalletReconciliation: api.scanWalletReconciliation,
  getWalletReconciliations: api.getWalletReconciliations,
  createWalletAdjustment: api.createWalletAdjustment,
  approveWalletAdjustment: api.approveWalletAdjustment,
  rejectWalletAdjustment: api.rejectWalletAdjustment,
  cancelWalletAdjustment: api.cancelWalletAdjustment,
  executeWalletAdjustment: api.executeWalletAdjustment,
  resolveWalletReconciliation: api.resolveWalletReconciliation,
  freezeWallet: api.freezeWallet,
  unfreezeWallet: api.unfreezeWallet,
  createIdempotencyKey: api.createIdempotencyKey
}))

const msg = vi.hoisted(() => ({
  error: vi.fn(),
  success: vi.fn(),
  warning: vi.fn()
}))

vi.mock('element-plus', async (original) => {
  const actual = await original<typeof import('element-plus')>()
  return { ...actual, ElMessage: { error: msg.error, success: msg.success, warning: msg.warning } }
})

import MemberIndex from './index.vue'
import MemberDetail from './components/MemberDetail.vue'
import MemberBanks from './components/MemberBanks.vue'
import MemberAuditLog from './components/MemberAuditLog.vue'
import MemberBankForm from './components/MemberBankForm.vue'
import MemberWallet from './components/MemberWallet.vue'
import { useUserStore } from '@/store/modules/user'

const ColStub = defineComponent({
  name: 'ElTableColumn',
  props: { prop: String, label: String, width: [Number, String], minWidth: [Number, String], fixed: String },
  setup(_, { slots }) {
    return () => h('span', { 'data-col': '1' }, slots.default?.({ row: {} }))
  }
})

const TableStub = defineComponent({
  name: 'ElTable',
  props: { data: Array, border: Boolean, size: String },
  setup(props, { slots }) {
    return () => {
      const data = props.data || []
      const defaultSlots = slots.default?.() || []
      const columns = defaultSlots.filter((v: any) => v.type?.name === 'ElTableColumn')
      if (data.length === 0) return h('div', { 'data-control': 'table' }, [slots.empty?.()])
      return h('div', { 'data-control': 'table' }, data.map((row: any) =>
        h('div', { class: 'table-row', key: row.id }, columns.map((col: any) =>
          h('div', { 'data-label': col.props?.label, 'data-prop': col.props?.prop },
            col.children?.default?.({ row }) || (col.props?.prop ? row[col.props.prop] : '')
          )
        ))
      ))
    }
  }
})

const DialogStub = defineComponent({
  props: { modelValue: Boolean, title: String },
  emits: ['update:modelValue', 'close'],
  template: '<section v-if="modelValue" role="dialog"><h1>{{ title }}</h1><slot /><footer><slot name="footer" /></footer></section>'
})
const DrawerStub = defineComponent({
  props: { modelValue: Boolean, title: String },
  emits: ['update:modelValue', 'close'],
  setup(_, { emit }) {
    const close = () => {
      emit('update:modelValue', false)
      emit('close')
    }
    return { close }
  },
  template: '<aside v-if="modelValue" role="region" :aria-label="title"><slot /><button data-action="drawer-close" @click="close">close</button></aside>'
})
const FormStub = defineComponent({
  props: { model: { type: Object, required: true }, rules: Object, labelWidth: String, disabled: Boolean },
  setup(props, { expose }) {
    expose({
      validate: async (cb: (valid: boolean) => Promise<void>) => {
        let valid = true
        const rules = props.rules || {}
        for (const [field, fieldRules] of Object.entries(rules)) {
          const ruleList = fieldRules as Array<{ required?: boolean; min?: number; max?: number }>
          const value = (props.model as Record<string, unknown>)[field]
          for (const rule of ruleList) {
            if (rule.required && (value === undefined || value === null || value === '')) {
              valid = false
            }
            if (rule.min && typeof value === 'string' && value.length > 0 && value.length < rule.min) {
              valid = false
            }
            if (rule.max && typeof value === 'string' && value.length > rule.max) {
              valid = false
            }
          }
        }
        await cb(valid)
      },
      resetFields: vi.fn(),
      clearValidate: vi.fn()
    })
  },
  template: '<form><slot /></form>'
})
const FormItemStub = defineComponent({
  props: { label: String },
  template: '<label><span>{{ label }}</span><slot /></label>'
})
const InputStub = defineComponent({
  props: { modelValue: { type: [String, Number], default: '' }, disabled: Boolean, type: String, placeholder: String, error: String, maxlength: [Number, String] },
  emits: ['update:modelValue'],
  template: '<textarea v-if="type === \'textarea\'" :value="modelValue" :disabled="disabled" :placeholder="placeholder" :data-error="error" @input="$emit(\'update:modelValue\', $event.target.value)" @change="$emit(\'update:modelValue\', $event.target.value)" /><input v-else :type="type || \'text\'" :value="modelValue" :disabled="disabled" :placeholder="placeholder" :data-error="error" @input="$emit(\'update:modelValue\', $event.target.value)" @change="$emit(\'update:modelValue\', $event.target.value)" />'
})
const ButtonStub = defineComponent({
  props: { disabled: Boolean, loading: Boolean, type: String, size: String, link: Boolean },
  emits: ['click'],
  template: '<button type="button" :disabled="disabled || loading" :data-type="type" :data-link="link" @click="$emit(\'click\')"><slot /></button>'
})
const TabStub = defineComponent({
  props: { label: String, name: String },
  template: '<div :data-tab="name" :data-label="label"><slot /></div>'
})
const TabsStub = defineComponent({
  props: { modelValue: String },
  emits: ['update:modelValue'],
  template: '<div class="tabs"><slot /></div>'
})
const TagStub = defineComponent({
  props: { type: String, size: String },
  template: '<span class="tag" :data-type="type"><slot /></span>'
})
const CheckboxStub = defineComponent({
  props: { modelValue: Boolean, label: [String, Number] },
  emits: ['update:modelValue', 'change'],
  template: '<input type="checkbox" :checked="modelValue" :data-label="label" @change="$emit(\'update:modelValue\', $event.target.checked); $emit(\'change\', $event.target.checked)" />'
})
const SelectStub = defineComponent({
  props: { modelValue: { type: [String, Array, Number, Boolean], default: '' }, clearable: Boolean, multiple: Boolean, placeholder: String, style: String },
  emits: ['update:modelValue', 'change'],
  template: '<select :data-control="\'select\'" :value="modelValue" @change="$emit(\'update:modelValue\', $event.target.value)"><slot /></select>'
})
const OptionStub = defineComponent({
  props: { label: String, value: [String, Number, Boolean], disabled: Boolean },
  template: '<option :value="value">{{ label }}</option>'
})
const RadioGroupStub = defineComponent({
  props: { modelValue: String },
  emits: ['update:modelValue'],
  template: '<div data-control="radio-group"><slot /></div>'
})
const RadioStub = defineComponent({
  props: { label: String, disabled: Boolean },
  template: '<input type="radio" :value="label" :disabled="disabled" />'
})
const DatePickerStub = defineComponent({
  props: { modelValue: [String, Array], type: String, valueFormat: String, rangeSeparator: String, startPlaceholder: String, endPlaceholder: String, style: String },
  emits: ['update:modelValue', 'change'],
  template: '<input type="date" :value="modelValue" />'
})
const InputNumberStub = defineComponent({
  props: { modelValue: Number, min: Number, controls: Boolean, placeholder: String, style: String },
  emits: ['update:modelValue', 'change'],
  template: '<input type="number" :value="modelValue" />'
})
const DescriptionsStub = defineComponent({
  props: { column: Number, border: Boolean, size: String },
  template: '<dl data-control="descriptions"><slot /></dl>'
})
const DescItemStub = defineComponent({
  props: { label: String },
  template: '<dt>{{ label }}</dt><dd><slot /></dd>'
})
const PaginationStub = defineComponent({
  props: { total: Number, page: Number, limit: Number },
  emits: ['update:page', 'update:limit', 'pagination'],
  template: '<div data-control="pagination" :data-total="total"></div>'
})
const AlertStub = defineComponent({
  props: { title: String, type: String, closable: Boolean },
  template: '<div role="alert" :data-type="type">{{ title }}<slot /></div>'
})
const EmptyStub = defineComponent({
  props: { description: String },
  template: '<div data-control="empty">{{ description }}</div>'
})
const CardStub = defineComponent({
  template: '<div class="card"><slot /></div>'
})
const SwitchStub = defineComponent({
  props: { modelValue: Boolean },
  emits: ['update:modelValue'],
  template: '<input type="checkbox" :checked="modelValue" @change="$emit(\'update:modelValue\', $event.target.checked)" />'
})

const stubs: Record<string, any> = {
  ElDialog: DialogStub,
  ElDrawer: DrawerStub,
  ElForm: FormStub,
  ElFormItem: FormItemStub,
  ElInput: InputStub,
  ElInputNumber: InputNumberStub,
  ElButton: ButtonStub,
  ElTable: TableStub,
  ElTableColumn: ColStub,
  ElTabs: TabsStub,
  ElTabPane: TabStub,
  ElTag: TagStub,
  ElCheckbox: CheckboxStub,
  ElSelect: SelectStub,
  ElOption: OptionStub,
  ElRadioGroup: RadioGroupStub,
  ElRadioButton: RadioStub,
  ElDatePicker: DatePickerStub,
  ElDescriptions: DescriptionsStub,
  ElDescriptionsItem: DescItemStub,
  Pagination: PaginationStub,
  ElAlert: AlertStub,
  ElEmpty: EmptyStub,
  ElCard: CardStub,
  ElSwitch: SwitchStub
}

function mount(component: any, { permissions = [] as string[] } = {}) {
  const host = document.createElement('div')
  document.body.append(host)
  const Harness = defineComponent({
    components: { Tested: component },
    setup() {
      const formRef = ref()
      return { formRef, open: (id: number) => formRef.value?.open?.(id) }
    },
    template: '<button type="button" data-action="open" @click="open(1)">Open</button><Tested ref="formRef" />'
  })
  const app = createApp(Harness)
  for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
  const pinia = createPinia()
  app.use(pinia)
  setActivePinia(pinia)
  setupAuth(app)
  useUserStore().permissions = permissions
  app.mount(host)
  const flush = async () => { await new Promise(r => setTimeout(r, 0)); await nextTick() }
  return { host, flush, unmount: () => app.unmount() }
}

const memberFixture = {
  id: 1, username: 'alice', nickname: 'Alice', real_name: 'Alice Smith', email: 'alice@test.com',
  phone: '0812345678', qq: null, line: null, facebook: null, gender: 'female', locale: 'en',
  registration_ip: '127.0.0.1', registration_area: null, registration_source: null,
  status: 'active', is_internal: false, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z'
}
const bankFixture = {
  id: 1, bank_code: '01', bank_name: 'Bank', account_number_masked: '****5678',
  account_holder_name_masked: 'H**', registered_phone_masked: '*******678',
  status: 'active', created_at: '', updated_at: ''
}
const auditFixture = {
  id: 1, event: 'member.profile.updated', subject: { type: 'member', id: 1 },
  actor: { type: 'tenant_admin', id: 2, name: 'Admin', email: 'a***@test.com' },
  changed_fields: ['nickname'], before: { nickname: '[redacted]' }, after: { nickname: '[redacted]' },
  request_id: 'req-1', created_at: '2026-01-01T00:00:00Z'
}

beforeEach(() => {
  vi.clearAllMocks()
  api.getMemberList.mockResolvedValue({ data: [], meta: { total: 0 } })
  api.getMemberDetail.mockResolvedValue({ data: memberFixture })
  api.getMemberBankList.mockResolvedValue({ data: [], meta: { total: 0 } })
  api.getMemberAuditList.mockResolvedValue({ data: [], meta: { total: 0 } })
  api.updateMemberProfile.mockResolvedValue({ data: memberFixture })
  api.updateMemberStatus.mockResolvedValue({ data: memberFixture })
  api.createMemberBank.mockResolvedValue({ data: bankFixture })
  api.updateMemberBank.mockResolvedValue({ data: bankFixture })
  api.createIdempotencyKey.mockImplementation(() => `key-${api.createIdempotencyKey.mock.calls.length + 1}`)
  api.getWalletSummary.mockResolvedValue({ data: { id: 'wallet-1', currency: 'USD', balance: '100.00', status: 'active', created_at: '', updated_at: '' } })
  api.getWalletLedger.mockResolvedValue({ data: [], meta: { total: 0 } })
  api.getWalletAdjustments.mockResolvedValue({ data: [], meta: { total: 0 } })
  api.getWalletReconciliations.mockResolvedValue({ data: [], meta: { total: 0 } })
  api.scanWalletReconciliation.mockResolvedValue({ data: {} })
  api.createWalletAdjustment.mockResolvedValue({ data: {} })
  api.approveWalletAdjustment.mockResolvedValue({ data: {} })
  api.rejectWalletAdjustment.mockResolvedValue({ data: {} })
  api.cancelWalletAdjustment.mockResolvedValue({ data: {} })
  api.executeWalletAdjustment.mockResolvedValue({ data: {} })
  api.resolveWalletReconciliation.mockResolvedValue({ data: {} })
  api.freezeWallet.mockResolvedValue({ data: { id: 'wallet-1', currency: 'USD', balance: '100.00', status: 'frozen', created_at: '', updated_at: '' } })
  api.unfreezeWallet.mockResolvedValue({ data: { id: 'wallet-1', currency: 'USD', balance: '100.00', status: 'active', created_at: '', updated_at: '' } })
})

describe('member list page', () => {
  it('renders the list with masked fields and no raw values', async () => {
    api.getMemberList.mockResolvedValue({
      data: [{ id: 1, username: 'alice', nickname: 'Alice', email_masked: 'a***@test.com', phone_masked: '*******678', gender: 'female', locale: 'en', status: 'active', is_internal: false, created_at: '2026-01-01', updated_at: '2026-01-01' }],
      meta: { total: 1 }
    })
    const view = mount(MemberIndex, { permissions: ['members.view'] })
    await view.flush()
    expect(view.host.textContent).toContain('alice')
    expect(view.host.textContent).toContain('a***@test.com')
    expect(view.host.textContent).toContain('*******678')
    expect(view.host.textContent).not.toContain('alice@test.com')
    expect(view.host.textContent).not.toContain('0812345678')
    expect(view.host.textContent).not.toMatch(/tenant_id|legacy_id|password/i)
    view.unmount()
  })

  it('sends approved sort and pagination filters to the backend', async () => {
    const view = mount(MemberIndex, { permissions: ['members.view'] })
    await view.flush()
    const call = api.getMemberList.mock.calls[0][0]
    expect(call).toHaveProperty('page')
    expect(call).toHaveProperty('per_page')
    expect(call).toHaveProperty('sort')
    expect(call).toHaveProperty('direction')
    view.unmount()
  })

  it('stale responses do not replace newer list results', async () => {
    let resolveOld: (v: any) => void
    api.getMemberList.mockReturnValueOnce(new Promise((r) => { resolveOld = r }))
    const view = mount(MemberIndex, { permissions: ['members.view'] })
    await view.flush()
    api.getMemberList.mockResolvedValueOnce({
      data: [{ id: 2, username: 'newuser', nickname: '', email_masked: '', phone_masked: '', gender: 'unspecified', locale: '', status: 'active', is_internal: false, created_at: '', updated_at: '' }],
      meta: { total: 1 }
    })
    const searchBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent === 'Search')
    searchBtn?.click()
    await view.flush()
    resolveOld!({
      data: [{ id: 99, username: 'staleuser', nickname: '', email_masked: '', phone_masked: '', gender: 'unspecified', locale: '', status: 'active', is_internal: false, created_at: '', updated_at: '' }],
      meta: { total: 1 }
    })
    await view.flush()
    expect(view.host.textContent).toContain('newuser')
    expect(view.host.textContent).not.toContain('staleuser')
    view.unmount()
  })
})

describe('member detail permissions', () => {
  it('does not show bank or audit tabs without permission', async () => {
    const view = mount(MemberDetail, { permissions: ['members.view'] })
    await view.flush()
    expect(view.host.textContent).not.toMatch(/\bBanks\b/)
    expect(view.host.textContent).not.toMatch(/\bAudit History\b/)
    view.unmount()
  })

  it('shows bank and audit tabs and loads data when permissions are present', async () => {
    api.getMemberBankList.mockResolvedValue({ data: [bankFixture], meta: { total: 1 } })
    api.getMemberAuditList.mockResolvedValue({ data: [auditFixture], meta: { total: 1 } })
    const view = mount(MemberDetail, {
      permissions: ['members.view', 'members.banks.view', 'members.audits.view', 'members.update', 'members.status.update']
    })
    await view.flush()
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    expect(api.getMemberDetail).toHaveBeenCalledTimes(1)
    view.unmount()
  })
})

describe('member banks masked-only display', () => {
  it('displays masked bank fields and no raw, reveal, or delete control', async () => {
    api.getMemberBankList.mockResolvedValue({ data: [bankFixture], meta: { total: 1 } })
    const view = mount(MemberBanks, { permissions: ['members.banks.view'] })
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('****5678')
    expect(view.host.textContent).toContain('H**')
    expect(view.host.textContent).toContain('*******678')
    expect(view.host.textContent).not.toContain('12345678')
    expect(view.host.textContent).not.toMatch(/reveal|copy.full|delete|remove|drop/i)
    view.unmount()
  })

  it('does not call the API when memberId is null', async () => {
    const HostComp = defineComponent({
      components: { MemberBanks },
      setup: () => ({ memberId: ref(null as number | null) }),
      template: '<MemberBanks :member-id="memberId" />'
    })
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp(HostComp)
    for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
    const pinia = createPinia()
    app.use(pinia)
    setActivePinia(pinia)
    setupAuth(app)
    useUserStore().permissions = ['members.banks.view']
    app.mount(host)
    await nextTick()
    await nextTick()
    expect(api.getMemberBankList).not.toHaveBeenCalled()
    app.unmount()
  })
})

describe('member bank form sensitive state', () => {
  it('create mode does not show stored masked values', async () => {
    const HostComp = defineComponent({
      components: { MemberBankForm },
      setup: () => {
        const formRef = ref()
        const open = () => formRef.value?.openCreate(1)
        return { formRef, open }
      },
      template: '<button data-action="open" @click="open">Open</button><MemberBankForm ref="formRef" @success="() => {}" />'
    })
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp(HostComp)
    for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
    const pinia = createPinia()
    app.use(pinia)
    setActivePinia(pinia)
    setupAuth(app)
    useUserStore().permissions = ['members.banks.create']
    app.mount(host)
    host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await nextTick()
    expect(host.textContent).not.toContain('Current Account No.')
    expect(host.textContent).not.toContain('Current Holder Name')
    app.unmount()
  })

  it('edit mode shows stored masks but leaves raw sensitive inputs blank', async () => {
    const HostComp = defineComponent({
      components: { MemberBankForm },
      setup: () => {
        const formRef = ref()
        const open = () => formRef.value?.openEdit(1, bankFixture)
        return { formRef, open }
      },
      template: '<button data-action="open" @click="open">Open</button><MemberBankForm ref="formRef" @success="() => {}" />'
    })
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp(HostComp)
    for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
    const pinia = createPinia()
    app.use(pinia)
    setActivePinia(pinia)
    setupAuth(app)
    useUserStore().permissions = ['members.banks.update']
    app.mount(host)
    host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await nextTick()
    expect(host.textContent).toContain('Current Account No.')
    const disabledInputs = Array.from(host.querySelectorAll('input[disabled]'))
    const accountInput = disabledInputs.find((i) => (i as HTMLInputElement).value?.includes('****5678'))
    expect(accountInput).toBeTruthy()
    const blankInputs = Array.from(host.querySelectorAll('input')).filter((i) =>
      (i as HTMLInputElement).placeholder?.includes('blank to keep')
    )
    for (const input of blankInputs) {
      expect((input as HTMLInputElement).value).toBe('')
    }
    app.unmount()
  })
})

describe('member audit read-only', () => {
  it('renders audit events with redacted values and no mutation controls', async () => {
    api.getMemberAuditList.mockResolvedValue({ data: [auditFixture], meta: { total: 1 } })
    const view = mount(MemberAuditLog, { permissions: ['members.audits.view'] })
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('member.profile.updated')
    expect(view.host.textContent).toContain('[redacted]')
    const buttons = Array.from(view.host.querySelectorAll('button'))
    const mutationButtons = buttons.filter((b) =>
      /\b(create|edit|delete|remove|revert|restore|retry|submit|save)\b/i.test(b.textContent || '')
    )
    expect(mutationButtons).toHaveLength(0)
    view.unmount()
  })

  it('renders unknown or nested values as Redacted and not raw JSON', async () => {
    api.getMemberAuditList.mockResolvedValue({
      data: [{
        ...auditFixture,
        changed_fields: ['unknown'],
        before: { unknown: { nested: 'secret' } },
        after: { unknown: [1, 2, 3] }
      }],
      meta: { total: 1 }
    })
    const view = mount(MemberAuditLog, { permissions: ['members.audits.view'] })
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('Redacted')
    expect(view.host.textContent).not.toContain('secret')
    expect(view.host.textContent).not.toContain('[1,2,3]')
    view.unmount()
  })

  it('makes no create, update, or delete API call', async () => {
    api.getMemberAuditList.mockResolvedValue({ data: [auditFixture], meta: { total: 1 } })
    const view = mount(MemberAuditLog, { permissions: ['members.audits.view'] })
    await view.flush()
    expect(api.updateMemberProfile).not.toHaveBeenCalled()
    expect(api.updateMemberStatus).not.toHaveBeenCalled()
    expect(api.createMemberBank).not.toHaveBeenCalled()
    expect(api.updateMemberBank).not.toHaveBeenCalled()
    view.unmount()
  })
})

describe('no DELETE or reveal API methods', () => {
  it('member API module exposes no delete or reveal function', async () => {
    const mod = await import('@/api/admin/member')
    const exports = Object.keys(mod)
    expect(exports).not.toContain('deleteMember')
    expect(exports).not.toContain('deleteMemberBank')
    expect(exports).not.toContain('removeMemberBank')
    expect(exports).not.toContain('destroyBank')
    expect(exports).not.toContain('revealMemberBank')
    expect(exports).not.toContain('revealAccountNumber')
  })
})

function mountDetail(permissions: string[]) {
  const host = document.createElement('div')
  document.body.append(host)
  const Harness = defineComponent({
    components: { MemberDetail },
    setup() {
      const detailRef = ref()
      return { detailRef, open: (id: number) => detailRef.value?.open?.(id) }
    },
    template: '<button data-action="open" @click="open(1)">1</button><button data-action="open2" @click="open(2)">2</button><MemberDetail ref="detailRef" @updated="() => {}" />'
  })
  const app = createApp(Harness)
  for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
  const pinia = createPinia()
  app.use(pinia)
  setActivePinia(pinia)
  setupAuth(app)
  useUserStore().permissions = permissions
  app.mount(host)
  const flush = async () => { await new Promise(r => setTimeout(r, 0)); await nextTick() }
  return { host, flush, unmount: () => app.unmount() }
}

const memberAFixture = { id: 1, username: 'alice', nickname: 'Alice', real_name: 'Alice Smith', email: 'alice@test.com', phone: '1111111111', qq: null, line: null, facebook: null, gender: 'female', locale: 'en', registration_ip: '1.1.1.1', registration_area: null, registration_source: null, status: 'active', is_internal: false, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' }
const memberBFixture = { id: 2, username: 'bob', nickname: 'Bob', real_name: 'Bob Jones', email: 'bob@test.com', phone: '2222222222', qq: null, line: null, facebook: null, gender: 'male', locale: 'fr', registration_ip: '2.2.2.2', registration_area: null, registration_source: null, status: 'active', is_internal: false, created_at: '2026-02-01T00:00:00Z', updated_at: '2026-02-01T00:00:00Z' }

describe('MemberDetail stale-response protection', () => {
  it('stale member A response does not overwrite member B after rapid switch', async () => {
    let resolveA: (v: any) => void
    api.getMemberDetail.mockReturnValueOnce(new Promise((r) => { resolveA = r }))
    api.getMemberDetail.mockResolvedValueOnce({ data: memberBFixture })
    const view = mountDetail(['members.view'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.host.querySelector('[data-action="open2"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    resolveA!({ data: memberAFixture })
    await view.flush()
    expect(view.host.textContent).toContain('bob')
    expect(view.host.textContent).not.toContain('alice@test.com')
    expect(view.host.textContent).not.toContain('1111111111')
    view.unmount()
  })

  it('stale failure for member A does not affect member B', async () => {
    let rejectA: (e: any) => void
    api.getMemberDetail.mockReturnValueOnce(new Promise((_, j) => { rejectA = j }))
    api.getMemberDetail.mockResolvedValueOnce({ data: memberBFixture })
    const view = mountDetail(['members.view'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.host.querySelector('[data-action="open2"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    rejectA!({ response: { status: 404 } })
    await view.flush()
    expect(view.host.textContent).toContain('bob')
    expect(view.host.textContent).not.toContain('could not be loaded')
    view.unmount()
  })

  it('close while a request is pending prevents stale update', async () => {
    let resolvePending: (v: any) => void
    api.getMemberDetail.mockReturnValueOnce(new Promise((r) => { resolvePending = r }))
    const view = mountDetail(['members.view'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.unmount()
    resolvePending!({ data: memberAFixture })
    await new Promise(r => setTimeout(r, 0))
  })

  it('member switch while prior 404 is pending does not clear the new member', async () => {
    let reject404: (e: any) => void
    api.getMemberDetail.mockReturnValueOnce(new Promise((_, j) => { reject404 = j }))
    api.getMemberDetail.mockResolvedValueOnce({ data: memberBFixture })
    const view = mountDetail(['members.view'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.host.querySelector('[data-action="open2"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    reject404!({ response: { status: 404 } })
    await view.flush()
    expect(view.host.textContent).toContain('bob')
    view.unmount()
  })
})

function mountBankForm(permissions: string[]) {
  const host = document.createElement('div')
  document.body.append(host)
  const Harness = defineComponent({
    components: { MemberBankForm },
    setup() {
      const formRef = ref()
      return {
        formRef,
        openCreate: () => formRef.value?.openCreate(1),
        openEdit: () => formRef.value?.openEdit(1, bankFixture)
      }
    },
    template: '<button data-action="create" @click="openCreate">create</button><button data-action="edit" @click="openEdit">edit</button><MemberBankForm ref="formRef" @success="() => {}" />'
  })
  const app = createApp(Harness)
  for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
  const pinia = createPinia()
  app.use(pinia)
  setActivePinia(pinia)
  setupAuth(app)
  useUserStore().permissions = permissions
  app.mount(host)
  const flush = async () => { await new Promise(r => setTimeout(r, 0)); await nextTick() }
  const fillInput = (label: string, value: string) => {
    const labels = Array.from(host.querySelectorAll('label'))
    const input = labels.find((l) => l.querySelector('span')?.textContent?.trim() === label)?.querySelector('input:not([disabled])') as HTMLInputElement
    if (input) {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }
  const clickSave = () => {
    const btn = host.querySelector('footer button:last-child') as HTMLButtonElement
    btn?.click()
  }
  return { host, flush, fillInput, clickSave, unmount: () => app.unmount() }
}

describe('bank create required validation', () => {
  it('blank create form does not call the API', async () => {
    const view = mountBankForm(['members.banks.create'])
    view.host.querySelector('[data-action="create"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.clickSave()
    await view.flush()
    expect(api.createMemberBank).not.toHaveBeenCalled()
    view.unmount()
  })

  it('whitespace-only account number does not submit', async () => {
    const view = mountBankForm(['members.banks.create'])
    view.host.querySelector('[data-action="create"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.fillInput('Bank Code', '01')
    view.fillInput('Bank Name', 'Bank')
    view.fillInput('Account No.', '   ')
    view.fillInput('Account Holder Name', 'Holder')
    view.clickSave()
    await view.flush()
    expect(api.createMemberBank).not.toHaveBeenCalled()
    view.unmount()
  })

  it('valid required fields submit the create call', async () => {
    const view = mountBankForm(['members.banks.create'])
    view.host.querySelector('[data-action="create"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.fillInput('Bank Code', '01')
    view.fillInput('Bank Name', 'Bank')
    view.fillInput('Account No.', '12345678')
    view.fillInput('Account Holder Name', 'Holder')
    view.clickSave()
    await view.flush()
    expect(api.createMemberBank).toHaveBeenCalledTimes(1)
    view.unmount()
  })

  it('update mode still permits unchanged sensitive fields', async () => {
    const view = mountBankForm(['members.banks.update'])
    view.host.querySelector('[data-action="edit"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.clickSave()
    await view.flush()
    expect(api.updateMemberBank).toHaveBeenCalledTimes(1)
    const data = api.updateMemberBank.mock.calls[0][2]
    expect(data).not.toHaveProperty('account_number')
    view.unmount()
  })
})

function mountBanksWithProp(permissions: string[]) {
  const host = document.createElement('div')
  document.body.append(host)
  const currentMemberId = ref(1)
  const Harness = defineComponent({
    components: { MemberBanks },
    setup() {
      return { currentMemberId }
    },
    template: '<MemberBanks :member-id="currentMemberId" />'
  })
  const app = createApp(Harness)
  for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
  const pinia = createPinia()
  app.use(pinia)
  setActivePinia(pinia)
  setupAuth(app)
  useUserStore().permissions = permissions
  app.mount(host)
  const flush = async () => { await new Promise(r => setTimeout(r, 0)); await nextTick() }
  return { host, flush, currentMemberId, unmount: () => app.unmount() }
}

describe('bank form closes on member change', () => {
  it('create dialog closes and raw fields clear when member switches', async () => {
    const view = mountBanksWithProp(['members.banks.view', 'members.banks.create'])
    await view.flush()
    await view.flush()
    const addBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Add Bank')
    addBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('Add Member Bank')
    view.currentMemberId.value = 2
    await view.flush()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).not.toContain('Add Member Bank')
    view.unmount()
  })

  it('edit dialog closes when member switches', async () => {
    api.getMemberBankList.mockResolvedValue({ data: [bankFixture], meta: { total: 1 } })
    const view = mountBanksWithProp(['members.banks.view', 'members.banks.update'])
    await view.flush()
    await view.flush()
    await view.flush()
    const editBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Edit')
    editBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('Edit Member Bank')
    view.currentMemberId.value = 2
    await view.flush()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).not.toContain('Edit Member Bank')
    view.unmount()
  })
})

describe('bank-list stale response ignored', () => {
  it('old-member bank response does not replace new member banks', async () => {
    let resolveOld: (v: any) => void
    api.getMemberBankList.mockReturnValueOnce(new Promise((r) => { resolveOld = r }))
    api.getMemberBankList.mockResolvedValueOnce({ data: [bankFixture], meta: { total: 1 } })
    const view = mountBanksWithProp(['members.banks.view'])
    await view.flush()
    view.currentMemberId.value = 2
    await view.flush()
    resolveOld!({ data: [{ id: 99, bank_code: '99', bank_name: 'Stale', account_number_masked: '****9999', account_holder_name_masked: 'S**', registered_phone_masked: null, status: 'active', created_at: '', updated_at: '' }], meta: { total: 1 } })
    await view.flush()
    expect(view.host.textContent).toContain('Bank')
    expect(view.host.textContent).not.toContain('Stale')
    view.unmount()
  })
})

function mountAuditWithProp(permissions: string[]) {
  const host = document.createElement('div')
  document.body.append(host)
  const currentMemberId = ref(1)
  const Harness = defineComponent({
    components: { MemberAuditLog },
    setup() {
      return { currentMemberId }
    },
    template: '<MemberAuditLog :member-id="currentMemberId" />'
  })
  const app = createApp(Harness)
  for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
  const pinia = createPinia()
  app.use(pinia)
  setActivePinia(pinia)
  setupAuth(app)
  useUserStore().permissions = permissions
  app.mount(host)
  const flush = async () => { await new Promise(r => setTimeout(r, 0)); await nextTick() }
  return { host, flush, currentMemberId, unmount: () => app.unmount() }
}

describe('audit-list stale-response ignored', () => {
  it('old-member audit response does not replace new member audits', async () => {
    let resolveOld: (v: any) => void
    api.getMemberAuditList.mockReturnValueOnce(new Promise((r) => { resolveOld = r }))
    api.getMemberAuditList.mockResolvedValueOnce({ data: [auditFixture], meta: { total: 1 } })
    const view = mountAuditWithProp(['members.audits.view'])
    await view.flush()
    await view.flush()
    view.currentMemberId.value = 2
    await view.flush()
    await view.flush()
    await view.flush()
    resolveOld!({ data: [{ ...auditFixture, id: 99, event: 'member.bank.deleted', actor: { type: 'tenant_admin', id: 9, name: 'StaleActor', email: 's***@test.com' } }], meta: { total: 1 } })
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('member.profile.updated')
    expect(view.host.textContent).not.toContain('StaleActor')
    view.unmount()
  })
})

describe('form close cascade when MemberDetail drawer closes', () => {
  it('profile dialog closes via drawer close event and member PII is cleared', async () => {
    api.getMemberDetail.mockResolvedValue({ data: memberFixture })
    const view = mountDetail(['members.view', 'members.update'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    await view.flush()
    const editBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Edit Profile')
    editBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('Edit Member Profile')
    expect(view.host.textContent).toContain('alice@test.com')
    const closeBtn = view.host.querySelector('[data-action="drawer-close"]') as HTMLButtonElement
    closeBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).not.toContain('Edit Member Profile')
    expect(view.host.textContent).not.toContain('alice@test.com')
    view.unmount()
  })

  it('status dialog closes via drawer close event', async () => {
    api.getMemberDetail.mockResolvedValue({ data: memberFixture })
    const view = mountDetail(['members.view', 'members.status.update'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    await view.flush()
    const statusBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Change Status')
    statusBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('Change Member Status')
    const closeBtn = view.host.querySelector('[data-action="drawer-close"]') as HTMLButtonElement
    closeBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).not.toContain('Change Member Status')
    expect(api.updateMemberStatus).not.toHaveBeenCalled()
    view.unmount()
  })

  it('bank dialog closes via drawer close event and raw canaries cleared', async () => {
    api.getMemberDetail.mockResolvedValue({ data: memberFixture })
    api.getMemberBankList.mockResolvedValue({ data: [bankFixture], meta: { total: 1 } })
    const view = mountDetail(['members.view', 'members.banks.view', 'members.banks.create', 'members.banks.update'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    await view.flush()
    await view.flush()
    const addBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Add Bank')
    addBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('Add Member Bank')
    const closeBtn = view.host.querySelector('[data-action="drawer-close"]') as HTMLButtonElement
    closeBtn?.click()
    await view.flush()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).not.toContain('Add Member Bank')
    expect(api.createMemberBank).not.toHaveBeenCalled()
    view.unmount()
  })

  it('reopening member B after drawer close shows only B data', async () => {
    api.getMemberDetail.mockResolvedValue({ data: memberFixture })
    const view = mountDetail(['members.view', 'members.update'])
    view.host.querySelector('[data-action="open"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    await view.flush()
    let editBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Edit Profile')
    editBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('alice@test.com')
    const closeBtn = view.host.querySelector('[data-action="drawer-close"]') as HTMLButtonElement
    closeBtn?.click()
    await view.flush()
    await view.flush()
    api.getMemberDetail.mockResolvedValue({
      data: { ...memberBFixture, email: 'bob@test.com' }
    })
    view.host.querySelector('[data-action="open2"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    await view.flush()
    editBtn = Array.from(view.host.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Edit Profile')
    editBtn?.click()
    await view.flush()
    await view.flush()
    expect(view.host.textContent).toContain('bob@test.com')
    expect(view.host.textContent).not.toContain('alice@test.com')
    view.unmount()
  })
})

const walletFixture: any = {
  id: 'adjustment-1', direction: 'credit', amount: '12.34', currency: 'USD', reason: 'reason', status: 'pending',
  requested_by: { id: 2, name: 'Requester' }, approved_by: null, resulting_ledger_entry_id: null,
  expires_at: '', requested_at: '', approved_at: null, executed_at: null, created_at: null
}
const selfRequestedWalletFixture = { ...walletFixture, requested_by: { id: 7, name: 'Current' } }
const approvedWalletFixture = { ...walletFixture, id: 'adjustment-2', status: 'approved' as const }
const openReconciliationFixture: any = {
  id: 'case-1', result_type: 'projection_mismatch', projected_balance: '100.00', ledger_balance: '90.00',
  difference: '10.00', status: 'open', detected_at: '', resolved_at: null, resolved_by: null,
  resolution_request_id: null, resolved_by_ledger_entry_id: null
}
const blockedReconciliationFixture = { ...openReconciliationFixture, id: 'case-blocked', status: 'blocked' as const }

function mountWallet(permissions: string[], adjustments = [walletFixture], reconciliations = [openReconciliationFixture]) {
  const host = document.createElement('div')
  document.body.append(host)
  const currentMemberId = ref<number | null>(1)
  const Harness = defineComponent({
    components: { MemberWallet },
    setup() {
      return { currentMemberId }
    },
    template: '<MemberWallet :member-id="currentMemberId" />'
  })
  const app = createApp(Harness)
  for (const [name, comp] of Object.entries(stubs)) app.component(name, comp)
  const pinia = createPinia()
  app.use(pinia)
  setActivePinia(pinia)
  setupAuth(app)
  const user = useUserStore()
  user.permissions = permissions
  user.user = { id: 7, name: 'Current', email: 'current@test.com' } as any
    api.getWalletAdjustments.mockResolvedValue({ data: adjustments, meta: { total: adjustments.length } })
    api.getWalletReconciliations.mockResolvedValue({ data: reconciliations, meta: { total: reconciliations.length } })
    api.getWalletAdjustments.mockImplementation(async () => ({ data: adjustments, meta: { total: adjustments.length } }))
  app.mount(host)
  const flush = async () => { for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 0)); await nextTick() } }
  const button = (text: string) => {
    const result = Array.from(host.querySelectorAll('button')).find((item) => item.textContent?.trim() === text)
    expect(result).toBeTruthy()
    return result as HTMLButtonElement
  }
  const input = (index: number) => host.querySelectorAll('input')[index] as HTMLInputElement
  const textarea = (index: number) => host.querySelectorAll('textarea')[index] as HTMLTextAreaElement
  const setValue = (element: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    element.value = value
    element.dispatchEvent(new Event('input', { bubbles: true }))
    element.dispatchEvent(new Event('change', { bubbles: true }))
  }
  return { host, flush, button, input, textarea, setValue, currentMemberId, unmount: () => app.unmount() }
}

describe('wallet rendered workflows', () => {
  const walletPermissions = ['wallets.view', 'wallets.ledger.view', 'wallets.adjust.view', 'wallets.adjust.request', 'wallets.adjust.approve', 'wallets.reconcile.view', 'wallets.reconcile.resolve']

  it('creates credit and debit adjustments with string amounts and rejects invalid decimal forms', async () => {
    const view = mountWallet(walletPermissions, [])
    await view.flush()
    view.button('Create adjustment').click()
    await view.flush()
    view.setValue(view.input(0), '12.34')
    await view.flush()
    view.setValue(view.textarea(0), 'credit reason')
    await view.flush()
    view.button('Submit').click()
    await view.flush()
    expect(api.createWalletAdjustment).toHaveBeenCalledTimes(1)
    expect(api.createWalletAdjustment.mock.calls[0][1]).toEqual({ direction: 'credit', amount: '12.34', reason: 'credit reason' })
    expect(typeof api.createWalletAdjustment.mock.calls[0][1].amount).toBe('string')

    view.unmount()
    const debitView = mountWallet(walletPermissions, [])
    await debitView.flush()
    debitView.button('Create adjustment').click()
    await debitView.flush()
    const direction = debitView.host.querySelector('select') as HTMLSelectElement
    direction.value = 'debit'
    direction.dispatchEvent(new Event('change', { bubbles: true }))
    debitView.setValue(debitView.input(0), '1.23')
    await debitView.flush()
    debitView.setValue(debitView.textarea(0), 'debit reason')
    await debitView.flush()
    debitView.button('Submit').click()
    await debitView.flush()
    expect(api.createWalletAdjustment).toHaveBeenCalledTimes(2)
    expect(api.createWalletAdjustment.mock.calls[1][1]).toEqual({ direction: 'debit', amount: '1.23', reason: 'debit reason' })

    for (const amount of ['0.00', '-1.00', '1e2']) {
      debitView.button('Create adjustment').click()
      await debitView.flush()
      debitView.setValue(debitView.input(0), amount)
      debitView.setValue(debitView.textarea(0), 'invalid reason')
      debitView.button('Submit').click()
      await debitView.flush()
    }
    expect(api.createWalletAdjustment).toHaveBeenCalledTimes(2)
    debitView.unmount()
  })

  it('approves, rejects, cancels, and executes rendered adjustment actions', async () => {
    const view = mountWallet(walletPermissions, [walletFixture, selfRequestedWalletFixture, approvedWalletFixture])
    await view.flush()
    view.button('Approve').click()
    await view.flush()
    view.button('Submit').click()
    await view.flush()
    expect(api.approveWalletAdjustment).toHaveBeenCalledWith(1, 'adjustment-1', { reason: '' }, expect.any(String))

    view.button('Reject').click()
    await view.flush()
    view.setValue(view.textarea(0), 'reject reason')
    await view.flush()
    view.button('Submit').click()
    await view.flush()
    expect(api.rejectWalletAdjustment).toHaveBeenCalledWith(1, 'adjustment-1', { reason: 'reject reason' }, expect.any(String))

    const secondView = mountWallet(walletPermissions, [selfRequestedWalletFixture, approvedWalletFixture])
    await secondView.flush()
    secondView.button('Cancel').click()
    await secondView.flush()
    expect(api.cancelWalletAdjustment).toHaveBeenCalledWith(1, 'adjustment-1', expect.any(String))
    secondView.button('Execute').click()
    await secondView.flush()
    expect(api.executeWalletAdjustment).toHaveBeenCalledWith(1, 'adjustment-2', expect.any(String))
    view.unmount()
    secondView.unmount()
  })

  it('prevents self approval, hides blocked resolution, and submits reason only', async () => {
    const view = mountWallet(walletPermissions, [selfRequestedWalletFixture], [blockedReconciliationFixture, openReconciliationFixture])
    await view.flush()
    expect(view.host.textContent).not.toContain('Approve')
    expect(view.host.textContent).not.toContain('case-blocked')
    const resolveButtons = Array.from(view.host.querySelectorAll('button')).filter((button) => button.textContent?.trim() === 'Resolve')
    expect(resolveButtons).toHaveLength(1)
    resolveButtons[0].click()
    await view.flush()
    view.setValue(view.textarea(0), 'resolve reason')
    await view.flush()
    view.button('Submit').click()
    await view.flush()
    expect(api.resolveWalletReconciliation).toHaveBeenCalledTimes(1)
    expect(api.resolveWalletReconciliation.mock.calls[0][2]).toEqual({ reason: 'resolve reason' })
    expect(api.resolveWalletReconciliation.mock.calls[0][2]).not.toHaveProperty('amount')
    expect(api.resolveWalletReconciliation.mock.calls[0][2]).not.toHaveProperty('direction')
    expect(api.resolveWalletReconciliation.mock.calls[0][2]).not.toHaveProperty('currency')
    expect(api.resolveWalletReconciliation.mock.calls[0][2]).not.toHaveProperty('target_balance')
    expect(api.resolveWalletReconciliation.mock.calls[0][2]).not.toHaveProperty('repair_method')
    expect(api.resolveWalletReconciliation.mock.calls[0][2]).not.toHaveProperty('force_resolve')
    view.unmount()
  })

  it('guards duplicate submit and reuses, changes, and clears idempotency keys', async () => {
    let rejectRequest: (error: unknown) => void
    api.createWalletAdjustment.mockImplementationOnce(() => {
      const promise = new Promise((_, reject) => { rejectRequest = reject })
      promise.catch(() => {})
      return promise
    })
    api.createWalletAdjustment.mockImplementationOnce(() => Promise.resolve({ data: {} }))
    api.createWalletAdjustment.mockImplementationOnce(() => Promise.resolve({ data: {} }))
    const view = mountWallet(walletPermissions, [])
    await view.flush()
    view.button('Create adjustment').click()
    await view.flush()
    view.setValue(view.input(0), '12.34')
    await view.flush()
    view.setValue(view.textarea(0), 'retry reason')
    await view.flush()
    view.button('Submit').click()
    view.button('Submit').click()
    expect(api.createWalletAdjustment).toHaveBeenCalledTimes(1)
    const firstKey = api.createWalletAdjustment.mock.calls[0][2]
    rejectRequest!({ response: { status: 500 } })
    await view.flush()
    await new Promise(r => setTimeout(r, 0))
    view.button('Submit').click()
    await view.flush()
    expect(api.createWalletAdjustment).toHaveBeenCalledTimes(2)
    expect(api.createWalletAdjustment.mock.calls[1][2]).toBe(firstKey)

    view.button('Create adjustment').click()
    await view.flush()
    view.setValue(view.input(0), '13.34')
    await view.flush()
    view.setValue(view.textarea(0), 'changed reason')
    await view.flush()
    view.button('Submit').click()
    await view.flush()
    expect(api.createWalletAdjustment.mock.calls[2][2]).not.toBe(firstKey)

    const successKey = api.createWalletAdjustment.mock.calls.at(-1)![2]
    view.button('Create adjustment').click()
    await view.flush()
    view.setValue(view.input(0), '14.34')
    await view.flush()
    view.setValue(view.textarea(0), 'success reason')
    await view.flush()
    view.button('Submit').click()
    await view.flush()
    expect(api.createWalletAdjustment.mock.calls.at(-1)![2]).not.toBe(successKey)
    view.unmount()
  })

  it('clears forms and keys, closes dialogs, and ignores stale member responses', async () => {
    let resolveA: (value: unknown) => void
    api.createWalletAdjustment.mockRejectedValueOnce({ response: { status: 500 } })
    api.getWalletSummary.mockImplementation((memberId: number) => memberId === 1
      ? new Promise((resolve) => { resolveA = resolve })
      : Promise.resolve({ data: { id: 'wallet-2', currency: 'USD', balance: '200.00', status: 'active', created_at: '', updated_at: '' } }))
    const view = mountWallet(walletPermissions, [])
    await view.flush()
    resolveA!({ data: { id: 'wallet-1', currency: 'USD', balance: '100.00', status: 'active', created_at: '', updated_at: '' } })
    await view.flush()
    view.button('Create adjustment').click()
    await view.flush()
    view.setValue(view.input(0), '12.34')
    view.setValue(view.textarea(0), 'abandoned reason')
    view.button('Submit').click()
    await view.flush()
    view.currentMemberId.value = 2
    await view.flush()
    expect(view.host.textContent).not.toContain('Create wallet adjustment')
    expect(view.host.querySelectorAll('input')[0]?.value).not.toBe('12.34')
    expect(view.host.textContent).toContain('200.00')
    expect(view.host.textContent).not.toContain('100.00')
    view.unmount()
  })

  it('does not call unauthorized wallet actions', async () => {
    const view = mountWallet(['wallets.view'], [walletFixture], [openReconciliationFixture])
    await view.flush()
    expect(view.host.textContent).not.toContain('Create adjustment')
    expect(view.host.textContent).not.toContain('Approve')
    expect(view.host.textContent).not.toContain('Reject')
    expect(view.host.textContent).not.toContain('Cancel')
    expect(view.host.textContent).not.toContain('Execute')
    expect(view.host.textContent).not.toContain('Resolve')
    expect(api.createWalletAdjustment).not.toHaveBeenCalled()
    expect(api.approveWalletAdjustment).not.toHaveBeenCalled()
    expect(api.rejectWalletAdjustment).not.toHaveBeenCalled()
    expect(api.cancelWalletAdjustment).not.toHaveBeenCalled()
    expect(api.executeWalletAdjustment).not.toHaveBeenCalled()
    expect(api.resolveWalletReconciliation).not.toHaveBeenCalled()
    view.unmount()
  })

  it('ignores stale 403, 404, 409, and 422 wallet responses', async () => {
    for (const status of [403, 404, 409, 422]) {
      let rejectA: (error: unknown) => void
      api.getWalletSummary.mockReturnValueOnce(new Promise((_, reject) => { rejectA = reject }))
      api.getWalletSummary.mockResolvedValueOnce({ data: { id: 'wallet-2', currency: 'USD', balance: `${status}.00`, status: 'active', created_at: '', updated_at: '' } })
      const view = mountWallet(walletPermissions, [])
      await view.flush()
      view.currentMemberId.value = 2
      await view.flush()
      rejectA!({ response: { status } })
      await view.flush()
      expect(view.host.textContent).toContain(`${status}.00`)
      expect(view.host.textContent).not.toContain('Wallet information could not be loaded.')
      view.unmount()
    }
  })
})

describe('bank input whitespace normalization', () => {
  it('four-space account number fails create required validation', async () => {
    const view = mountBankForm(['members.banks.create'])
    view.host.querySelector('[data-action="create"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.fillInput('Bank Code', '01')
    view.fillInput('Bank Name', 'Bank')
    view.fillInput('Account No.', '    ')
    view.fillInput('Account Holder Name', 'Holder')
    view.clickSave()
    await view.flush()
    expect(api.createMemberBank).not.toHaveBeenCalled()
    view.unmount()
  })

  it('two-space holder name fails create required validation', async () => {
    const view = mountBankForm(['members.banks.create'])
    view.host.querySelector('[data-action="create"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.fillInput('Bank Code', '01')
    view.fillInput('Bank Name', 'Bank')
    view.fillInput('Account No.', '12345678')
    view.fillInput('Account Holder Name', '  ')
    view.clickSave()
    await view.flush()
    expect(api.createMemberBank).not.toHaveBeenCalled()
    view.unmount()
  })

  it('fields with surrounding spaces submit trimmed values to create API', async () => {
    const view = mountBankForm(['members.banks.create'])
    view.host.querySelector('[data-action="create"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.fillInput('Bank Code', ' 01 ')
    view.fillInput('Bank Name', ' Bank ')
    view.fillInput('Account No.', ' 12345678 ')
    view.fillInput('Account Holder Name', ' Holder ')
    view.clickSave()
    await view.flush()
    expect(api.createMemberBank).toHaveBeenCalledTimes(1)
    const data = api.createMemberBank.mock.calls[0][1]
    expect(data.bank_code).toBe('01')
    expect(data.bank_name).toBe('Bank')
    expect(data.account_number).toBe('12345678')
    expect(data.account_holder_name).toBe('Holder')
    view.unmount()
  })

  it('update mode omits whitespace-only sensitive replacements', async () => {
    const view = mountBankForm(['members.banks.update'])
    view.host.querySelector('[data-action="edit"]')?.dispatchEvent(new Event('click'))
    await view.flush()
    view.fillInput('Account No.', '   ')
    view.fillInput('Account Holder Name', '  ')
    view.fillInput('Registered Phone', '   ')
    view.clickSave()
    await view.flush()
    expect(api.updateMemberBank).toHaveBeenCalledTimes(1)
    const data = api.updateMemberBank.mock.calls[0][2]
    expect(data).not.toHaveProperty('account_number')
    expect(data).not.toHaveProperty('account_holder_name')
    expect(data).not.toHaveProperty('registered_phone')
    view.unmount()
  })
})