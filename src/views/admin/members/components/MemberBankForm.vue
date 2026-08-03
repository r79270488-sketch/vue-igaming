<template>
  <el-dialog
    :title="isEdit ? 'Edit Member Bank' : 'Add Member Bank'"
    v-model="visible"
    width="620px"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="170px">
      <el-form-item label="Bank Code" prop="bank_code">
        <el-input v-model="form.bank_code" :error="fieldErrors.bank_code" maxlength="50" />
      </el-form-item>
      <el-form-item label="Bank Name" prop="bank_name">
        <el-input v-model="form.bank_name" :error="fieldErrors.bank_name" maxlength="150" />
      </el-form-item>

      <el-form-item v-if="isEdit" label="Current Account No.">
        <el-input :model-value="stored.account_number_masked" disabled />
      </el-form-item>
      <el-form-item :label="isEdit ? 'New Account No.' : 'Account No.'" prop="account_number">
        <el-input
          v-model="form.account_number"
          :error="fieldErrors.account_number"
          maxlength="100"
          :placeholder="isEdit ? 'Leave blank to keep current value' : '4 to 100 digits'"
        />
      </el-form-item>

      <el-form-item v-if="isEdit" label="Current Holder Name">
        <el-input :model-value="stored.account_holder_name_masked" disabled />
      </el-form-item>
      <el-form-item :label="isEdit ? 'New Holder Name' : 'Account Holder Name'" prop="account_holder_name">
        <el-input
          v-model="form.account_holder_name"
          :error="fieldErrors.account_holder_name"
          maxlength="150"
          :placeholder="isEdit ? 'Leave blank to keep current value' : 'Holder name'"
        />
      </el-form-item>

      <el-form-item v-if="isEdit" label="Current Phone">
        <el-input :model-value="stored.registered_phone_masked || '—'" disabled />
      </el-form-item>
      <el-form-item label="Registered Phone">
        <el-input
          v-model="form.registered_phone"
          :disabled="cleared.registered_phone"
          :error="fieldErrors.registered_phone"
          maxlength="50"
          :placeholder="cleared.registered_phone ? 'Will be cleared' : 'Leave blank to keep current value'"
        />
        <el-checkbox v-if="isEdit" v-model="cleared.registered_phone" @change="clearField('registered_phone')">
          Clear phone
        </el-checkbox>
      </el-form-item>

      <el-form-item label="Branch Address">
        <el-input
          v-model="form.branch_address"
          :disabled="cleared.branch_address"
          :error="fieldErrors.branch_address"
          maxlength="500"
          :placeholder="cleared.branch_address ? 'Will be cleared' : 'Optional'"
        />
        <el-checkbox v-if="isEdit" v-model="cleared.branch_address" @change="clearField('branch_address')">
          Clear address
        </el-checkbox>
      </el-form-item>

      <el-form-item label="Administrative Note">
        <el-input
          v-model="form.administrative_note"
          :disabled="cleared.administrative_note"
          :error="fieldErrors.administrative_note"
          maxlength="1000"
          type="textarea"
          :rows="2"
          :placeholder="cleared.administrative_note ? 'Will be cleared' : 'Optional'"
        />
        <el-checkbox v-if="isEdit" v-model="cleared.administrative_note" @change="clearField('administrative_note')">
          Clear note
        </el-checkbox>
      </el-form-item>

      <el-form-item v-if="isEdit" label="Status" prop="status">
        <el-select v-model="form.status" style="width: 100%">
          <el-option label="Active" value="active" />
          <el-option label="Inactive" value="inactive" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">Cancel</el-button>
      <el-button type="primary" :loading="submitting" @click="submitForm">
        {{ isEdit ? 'Save Changes' : 'Add Bank' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import {
  createMemberBank,
  updateMemberBank
} from '@/api/admin/member'
import type {
  CreateMemberBankRequest,
  MemberBank,
  MemberBankStatus,
  UpdateMemberBankRequest
} from '@/api/admin/member'
import { extractFieldErrors } from '@/config/axios/errors'

const emit = defineEmits<{ success: [] }>()

const visible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
let memberId = 0
let bankId = 0
const activeMemberId = ref<number | null>(null)

const stored = reactive({
  account_number_masked: '',
  account_holder_name_masked: '',
  registered_phone_masked: '' as string | null
})

const cleared = reactive({
  registered_phone: false,
  branch_address: false,
  administrative_note: false
})

const form = reactive({
  bank_code: '',
  bank_name: '',
  account_number: '',
  account_holder_name: '',
  registered_phone: '',
  branch_address: '',
  administrative_note: '',
  status: 'active' as MemberBankStatus
})

const fieldErrors = reactive<Record<string, string>>({})

const rules = computed<FormRules>(() => ({
  bank_code: [{ required: true, message: 'Bank code is required', trigger: 'blur' }],
  bank_name: [{ required: true, message: 'Bank name is required', trigger: 'blur' }],
  account_number: isEdit.value
    ? [{ min: 4, max: 100, message: '4 to 100 characters', trigger: 'blur' }]
    : [
        { required: true, message: 'Account number is required', trigger: 'blur' },
        { min: 4, max: 100, message: '4 to 100 characters', trigger: 'blur' }
      ],
  account_holder_name: isEdit.value
    ? [{ min: 2, max: 150, message: '2 to 150 characters', trigger: 'blur' }]
    : [
        { required: true, message: 'Account holder name is required', trigger: 'blur' },
        { min: 2, max: 150, message: '2 to 150 characters', trigger: 'blur' }
      ]
}))

const clearField = (field: 'registered_phone' | 'branch_address' | 'administrative_note') => {
  if (cleared[field]) form[field] = ''
}

const clearFieldErrors = () => {
  for (const key of Object.keys(fieldErrors)) delete fieldErrors[key]
}

const resetForm = () => {
  form.bank_code = ''
  form.bank_name = ''
  form.account_number = ''
  form.account_holder_name = ''
  form.registered_phone = ''
  form.branch_address = ''
  form.administrative_note = ''
  form.status = 'active'
  cleared.registered_phone = false
  cleared.branch_address = false
  cleared.administrative_note = false
  stored.account_number_masked = ''
  stored.account_holder_name_masked = ''
  stored.registered_phone_masked = null
  activeMemberId.value = null
}

const openCreate = (memberIdValue: number) => {
  clearFieldErrors()
  resetForm()
  isEdit.value = false
  memberId = memberIdValue
  activeMemberId.value = memberIdValue
  bankId = 0
  formRef.value?.clearValidate()
  visible.value = true
}

const openEdit = (memberIdValue: number, bank: MemberBank) => {
  clearFieldErrors()
  resetForm()
  isEdit.value = true
  memberId = memberIdValue
  activeMemberId.value = memberIdValue
  bankId = bank.id
  form.bank_code = bank.bank_code
  form.bank_name = bank.bank_name
  form.status = bank.status
  stored.account_number_masked = bank.account_number_masked
  stored.account_holder_name_masked = bank.account_holder_name_masked
  stored.registered_phone_masked = bank.registered_phone_masked
  formRef.value?.clearValidate()
  visible.value = true
}

const buildCreatePayload = (): CreateMemberBankRequest => ({
  bank_code: form.bank_code.trim(),
  bank_name: form.bank_name.trim(),
  account_number: form.account_number.trim(),
  account_holder_name: form.account_holder_name.trim(),
  registered_phone: form.registered_phone.trim() || null,
  branch_address: form.branch_address.trim() || null,
  administrative_note: form.administrative_note.trim() || null
})

const buildUpdatePayload = (): UpdateMemberBankRequest => {
  const payload: UpdateMemberBankRequest = {
    bank_code: form.bank_code.trim(),
    bank_name: form.bank_name.trim(),
    status: form.status
  }
  const acct = form.account_number.trim()
  if (acct) payload.account_number = acct
  const holder = form.account_holder_name.trim()
  if (holder) payload.account_holder_name = holder
  const phone = form.registered_phone.trim()
  if (cleared.registered_phone) {
    payload.registered_phone = null
  } else if (phone) {
    payload.registered_phone = phone
  }
  const addr = form.branch_address.trim()
  if (cleared.branch_address) {
    payload.branch_address = null
  } else if (addr) {
    payload.branch_address = addr
  }
  const note = form.administrative_note.trim()
  if (cleared.administrative_note) {
    payload.administrative_note = null
  } else if (note) {
    payload.administrative_note = note
  }
  return payload
}

const submitForm = async () => {
  if (!formRef.value || submitting.value) return
  clearFieldErrors()
  form.bank_code = form.bank_code.trim()
  form.bank_name = form.bank_name.trim()
  form.account_number = form.account_number.trim()
  form.account_holder_name = form.account_holder_name.trim()
  form.registered_phone = form.registered_phone.trim()
  form.branch_address = form.branch_address.trim()
  form.administrative_note = form.administrative_note.trim()
  await formRef.value.validate(async (valid) => {
    if (!valid || memberId === 0) return
    if (activeMemberId.value !== null && memberId !== activeMemberId.value) {
      handleClose()
      return
    }
    submitting.value = true
    try {
      if (isEdit.value && bankId !== 0) {
        const payload = buildUpdatePayload()
        await updateMemberBank(memberId, bankId, payload)
        ElMessage.success('Member bank updated successfully')
      } else {
        const payload = buildCreatePayload()
        await createMemberBank(memberId, payload)
        ElMessage.success('Member bank created successfully')
      }
      resetForm()
      visible.value = false
      emit('success')
    } catch (error: any) {
      const errors = extractFieldErrors(error?.response?.data)
      for (const [field, messages] of Object.entries(errors)) {
        if (messages.length) fieldErrors[field] = messages[0]
      }
    } finally {
      submitting.value = false
    }
  })
}

const handleClose = () => {
  visible.value = false
  clearFieldErrors()
  resetForm()
  memberId = 0
  bankId = 0
  formRef.value?.resetFields()
}

const setActiveMemberId = (id: number | null) => {
  activeMemberId.value = id
  if (id === null || (memberId !== 0 && memberId !== id)) {
    if (visible.value) {
      handleClose()
    }
  }
}

onBeforeUnmount(() => resetForm())

defineExpose({ openCreate, openEdit, handleClose, setActiveMemberId })
</script>