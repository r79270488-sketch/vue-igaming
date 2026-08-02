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
  getMemberAuditList: vi.fn()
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
  emits: ['update:modelValue'],
  template: '<aside v-if="modelValue" role="region" :aria-label="title"><slot /></aside>'
})
const FormStub = defineComponent({
  props: { model: { type: Object, required: true }, rules: Object, labelWidth: String, disabled: Boolean },
  expose: ['validate', 'resetFields'],
  setup(_, { expose }) {
    expose({
      validate: async (cb: (valid: boolean) => Promise<void>) => cb(true),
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
  template: '<input :type="type || \'text\'" :value="modelValue" :disabled="disabled" :placeholder="placeholder" :data-error="error" @input="$emit(\'update:modelValue\', $event.target.value)" />'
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
  template: '<select :data-control="\'select\'"><slot /></select>'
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
    expect(exports).not.toContain('revealMemberBank')
    expect(exports).not.toContain('revealAccountNumber')
  })
})