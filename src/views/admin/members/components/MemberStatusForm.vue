<template>
  <el-dialog v-model="visible" title="Change Member Status" width="480px" @close="handleClose">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
      <el-form-item label="Member">
        <el-input :model-value="memberLabel" disabled />
      </el-form-item>
      <el-form-item label="Current Status">
        <el-tag :type="currentStatus === 'active' ? 'success' : 'danger'">{{ currentStatus }}</el-tag>
      </el-form-item>
      <el-form-item label="Target Status" prop="status">
        <el-radio-group v-model="form.status">
          <el-radio-button label="active" :disabled="currentStatus === 'active'">Active</el-radio-button>
          <el-radio-button label="inactive" :disabled="currentStatus === 'inactive'">Inactive</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="Reason" prop="reason">
        <el-input
          v-model="form.reason"
          type="textarea"
          :rows="3"
          :error="fieldErrors.reason"
          maxlength="500"
          show-word-limit
          placeholder="Provide a reason for this status change (3 to 500 characters)."
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">Cancel</el-button>
      <el-button type="primary" :loading="submitting" :disabled="form.status === currentStatus" @click="submitForm">
        Confirm Change
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { updateMemberStatus } from '@/api/admin/member'
import type { MemberStatus } from '@/api/admin/member'
import { extractFieldErrors } from '@/config/axios/errors'

const emit = defineEmits<{ success: [] }>()

const visible = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
let editingId = 0
const currentStatus = ref<MemberStatus>('active')

const form = reactive({
  status: 'active' as MemberStatus,
  reason: ''
})

const memberLabel = ref('')
const fieldErrors = reactive<Record<string, string>>({})

const rules: FormRules = {
  status: [{ required: true, message: 'Status is required', trigger: 'change' }],
  reason: [
    { required: true, message: 'Reason is required', trigger: 'blur' },
    { min: 3, max: 500, message: 'Reason must be between 3 and 500 characters', trigger: 'blur' }
  ]
}

const clearFieldErrors = () => {
  for (const key of Object.keys(fieldErrors)) delete fieldErrors[key]
}

const open = (member: { id: number; username: string; status: MemberStatus }) => {
  clearFieldErrors()
  editingId = member.id
  currentStatus.value = member.status
  form.status = member.status === 'active' ? 'inactive' : 'active'
  form.reason = ''
  memberLabel.value = `${member.username} (#${member.id})`
  visible.value = true
}

const submitForm = async () => {
  if (!formRef.value || submitting.value || form.status === currentStatus.value) return
  clearFieldErrors()
  await formRef.value.validate(async (valid) => {
    if (!valid || editingId === 0) return
    submitting.value = true
    try {
      await updateMemberStatus(editingId, { status: form.status, reason: form.reason })
      ElMessage.success('Member status updated successfully')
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
  editingId = 0
  clearFieldErrors()
  submitting.value = false
  form.status = 'active'
  form.reason = ''
  currentStatus.value = 'active'
  memberLabel.value = ''
  formRef.value?.resetFields()
}

defineExpose({ open, handleClose })
</script>