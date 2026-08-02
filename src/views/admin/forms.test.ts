import { createApp, defineComponent, nextTick, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import StaffForm from './staff/StaffForm.vue'
import RoleForm from './roles/RoleForm.vue'

const mocks = vi.hoisted(() => ({
  getRoles: vi.fn(),
  createStaff: vi.fn(),
  updateStaff: vi.fn(),
  getPermissions: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  success: vi.fn()
}))

vi.mock('@/api/admin/staff', () => ({
  createStaff: mocks.createStaff,
  updateStaff: mocks.updateStaff
}))
vi.mock('@/api/admin/role', () => ({
  getAssignableRoles: mocks.getRoles,
  getDelegablePermissions: mocks.getPermissions,
  createRole: mocks.createRole,
  updateRole: mocks.updateRole
}))
vi.mock('element-plus', async (original) => {
  const actual = await original<typeof import('element-plus')>()
  return {
    ...actual,
    ElMessage: { error: mocks.error, warning: mocks.warning, success: mocks.success }
  }
})

const DialogStub = defineComponent({
  props: { modelValue: Boolean, title: String },
  emits: ['update:modelValue', 'close'],
  template:
    '<section v-if="modelValue" role="dialog"><h1>{{ title }}</h1><slot /><footer><slot name="footer" /></footer></section>'
})
const FormItemStub = defineComponent({
  props: { label: String },
  template: '<label><span>{{ label }}</span><slot /></label>'
})
const FormStub = defineComponent({
  props: { model: { type: Object, required: true }, rules: Object },
  setup(props, { expose }) {
    expose({
      validate: async (callback: (valid: boolean) => Promise<void>) => {
        const required = Object.entries(props.rules || {}).every(([key, rules]) =>
          (rules as Array<{ required?: boolean }>).every((rule) => !rule.required || props.model[key])
        )
        await callback(required)
      },
      resetFields: vi.fn()
    })
  },
  template: '<div><slot /></div>'
})
const InputStub = defineComponent({
  props: { modelValue: String, disabled: Boolean, type: String, placeholder: String },
  emits: ['update:modelValue'],
  template:
    '<input :type="type || \'text\'" :value="modelValue" :disabled="disabled" :placeholder="placeholder" @input="$emit(\'update:modelValue\', $event.target.value)" />'
})
const ButtonStub = defineComponent({
  props: { disabled: Boolean, loading: Boolean },
  emits: ['click'],
  template: '<button type="button" :disabled="disabled || loading" @click="$emit(\'click\')"><slot /></button>'
})
const AlertStub = defineComponent({
  props: { title: String, type: String },
  template: '<div role="alert">{{ title }}<slot /></div>'
})
const SelectStub = defineComponent({
  props: { modelValue: { type: [Array, String], default: () => [] }, multiple: Boolean },
  emits: ['update:modelValue'],
  methods: {
    selectAllowed() {
      this.$emit('update:modelValue', this.multiple ? [2] : 'active')
    },
    insertStale() {
      this.$emit('update:modelValue', [...(this.modelValue as unknown[]), 9])
    }
  },
  template:
    '<div data-control="select"><slot /><button type="button" data-action="select-allowed" @click="selectAllowed">Select allowed ID</button><button v-if="multiple" type="button" data-action="insert-stale" @click="insertStale">Insert stale ID</button></div>'
})
const OptionStub = defineComponent({
  props: { label: String, value: [String, Number], disabled: Boolean },
  template: '<span :data-value="value" :data-disabled="disabled">{{ label }}</span>'
})
const CheckboxGroupStub = defineComponent({
  props: { modelValue: { type: Array, default: () => [] } },
  emits: ['update:modelValue'],
  methods: {
    selectAllowed() {
      this.$emit('update:modelValue', [3])
    },
    insertStale() {
      this.$emit('update:modelValue', [...this.modelValue, 8])
    }
  },
  template:
    '<div data-control="checkbox-group"><slot /><button type="button" data-action="select-allowed" @click="selectAllowed">Select allowed ID</button><button type="button" data-action="insert-stale" @click="insertStale">Insert stale ID</button></div>'
})
const CheckboxStub = defineComponent({
  props: { label: [String, Number] },
  template: '<span :data-value="label"><slot /></span>'
})

const flush = async () => {
  await Promise.resolve()
  await Promise.resolve()
  await nextTick()
}

const mount = (component: typeof StaffForm | typeof RoleForm) => {
  const host = document.createElement('div')
  document.body.append(host)
  const Harness = defineComponent({
    components: { TestedForm: component },
    setup() {
      const form = ref<{ open: (mode: string) => Promise<void> }>()
      return { form, open: () => form.value?.open('create') }
    },
    template: '<button type="button" data-action="open" @click="open">Open</button><TestedForm ref="form" />'
  })
  const app = createApp(Harness)
  app.component('ElDialog', DialogStub)
  app.component('ElForm', FormStub)
  app.component('ElFormItem', FormItemStub)
  app.component('ElInput', InputStub)
  app.component('ElButton', ButtonStub)
  app.component('ElAlert', AlertStub)
  app.component('ElSelect', SelectStub)
  app.component('ElOption', OptionStub)
  app.component('ElCheckboxGroup', CheckboxGroupStub)
  app.component('ElCheckbox', CheckboxStub)
  app.mount(host)
  const click = async (selector: string) => {
    ;(host.querySelector(selector) as HTMLButtonElement).click()
    await flush()
  }
  const fill = async (label: string, value: string) => {
    const labels = Array.from(host.querySelectorAll('label'))
    const input = labels.find((item) => item.querySelector('span')?.textContent === label)?.querySelector('input')
    if (!input) throw new Error(`Missing input: ${label}`)
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
  }
  return { host, click, fill, unmount: () => app.unmount() }
}

beforeEach(() => vi.clearAllMocks())

describe('admin allowlist forms', () => {
  it('Staff lookup failure shows an alert, disables save, and retries once', async () => {
    mocks.getRoles.mockRejectedValueOnce(new Error('failed')).mockResolvedValueOnce({ data: [] })
    const view = mount(StaffForm)
    await view.click('[data-action="open"]')
    expect(view.host.querySelector('[role="alert"]')?.textContent).toContain('Roles could not be loaded.')
    expect(Array.from(view.host.querySelectorAll('button')).find((button) => button.textContent === 'Save')?.disabled).toBe(true)
    await view.click('[role="alert"] button')
    expect(mocks.getRoles).toHaveBeenCalledTimes(2)
    expect(mocks.error).toHaveBeenCalledTimes(1)
    view.unmount()
  })

  it('Staff removes a rendered stale ID before an allowed-only submit', async () => {
    mocks.getRoles.mockResolvedValue({ data: [{ id: 2, display_name: 'Agent' }] })
    const view = mount(StaffForm)
    await view.click('[data-action="open"]')
    await view.fill('Name', 'Ada')
    await view.fill('Email', 'ada@example.com')
    await view.fill('Password', 'secret')
    await view.click('[data-control="select"] [data-action="select-allowed"]')
    await view.click('[data-control="select"] [data-action="insert-stale"]')
    await view.click('footer button:last-child')
    expect(mocks.createStaff).not.toHaveBeenCalled()
    expect(mocks.warning).toHaveBeenCalledTimes(1)
    await view.click('footer button:last-child')
    expect(mocks.createStaff).toHaveBeenCalledWith({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'secret',
      role_ids: [2]
    })
    view.unmount()
  })

  it('Role lookup failure shows an alert, disables save, and retries once', async () => {
    mocks.getPermissions.mockRejectedValueOnce(new Error('failed')).mockResolvedValueOnce({ data: [] })
    const view = mount(RoleForm)
    await view.click('[data-action="open"]')
    expect(view.host.querySelector('[role="alert"]')?.textContent).toContain(
      'Permissions could not be loaded.'
    )
    expect(Array.from(view.host.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Save')?.disabled).toBe(true)
    await view.click('[role="alert"] button')
    expect(mocks.getPermissions).toHaveBeenCalledTimes(2)
    expect(mocks.error).toHaveBeenCalledTimes(1)
    view.unmount()
  })

  it('Role removes a rendered stale ID before an allowed-only submit', async () => {
    mocks.getPermissions.mockResolvedValue({
      data: [{ id: 3, display_name: 'Read', group: 'Staff' }]
    })
    const view = mount(RoleForm)
    await view.click('[data-action="open"]')
    await view.fill('Key', 'support.agent')
    await view.fill('Display Name', 'Support Agent')
    await view.click('[data-control="checkbox-group"] [data-action="select-allowed"]')
    await view.click('[data-control="checkbox-group"] [data-action="insert-stale"]')
    await view.click('footer button:last-child')
    expect(mocks.createRole).not.toHaveBeenCalled()
    expect(mocks.warning).toHaveBeenCalledTimes(1)
    await view.click('footer button:last-child')
    expect(mocks.createRole).toHaveBeenCalledWith({
      name: 'support.agent',
      display_name: 'Support Agent',
      permission_ids: [3]
    })
    view.unmount()
  })
})
