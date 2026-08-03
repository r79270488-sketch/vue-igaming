<template>
  <el-dialog v-model="visible" title="Edit Member Profile" width="640px" @close="handleClose">
    <el-alert v-if="loadError" type="error" :closable="false" title="Member could not be loaded.">
      <el-button link type="primary" @click="emit('retry')">Retry</el-button>
    </el-alert>
    <el-form
      v-else
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="140px"
      :disabled="loading"
    >
      <el-form-item label="Username">
        <el-input :model-value="form.username" disabled />
      </el-form-item>
      <el-form-item label="Nickname" prop="nickname">
        <el-input v-model="form.nickname" :error="fieldErrors.nickname" maxlength="100" />
      </el-form-item>
      <el-form-item label="Real Name" prop="real_name">
        <el-input v-model="form.real_name" :error="fieldErrors.real_name" maxlength="150" />
      </el-form-item>
      <el-form-item label="Email" prop="email">
        <el-input v-model="form.email" :error="fieldErrors.email" maxlength="255" />
      </el-form-item>
      <el-form-item label="Phone" prop="phone">
        <el-input v-model="form.phone" :error="fieldErrors.phone" maxlength="50" />
      </el-form-item>
      <el-form-item label="QQ" prop="qq">
        <el-input v-model="form.qq" :error="fieldErrors.qq" maxlength="100" />
      </el-form-item>
      <el-form-item label="Line" prop="line">
        <el-input v-model="form.line" :error="fieldErrors.line" maxlength="100" />
      </el-form-item>
      <el-form-item label="Facebook" prop="facebook">
        <el-input v-model="form.facebook" :error="fieldErrors.facebook" maxlength="255" />
      </el-form-item>
      <el-form-item label="Gender" prop="gender">
        <el-select v-model="form.gender" :error="fieldErrors.gender" style="width: 100%">
          <el-option label="Unspecified" value="unspecified" />
          <el-option label="Male" value="male" />
          <el-option label="Female" value="female" />
        </el-select>
      </el-form-item>
      <el-form-item label="Locale" prop="locale">
        <el-input v-model="form.locale" :error="fieldErrors.locale" maxlength="20" />
      </el-form-item>
      <el-form-item label="Internal Account" prop="is_internal">
        <el-switch v-model="form.is_internal" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">Cancel</el-button>
      <el-button type="primary" :loading="submitting" :disabled="loading || loadError" @click="submitForm">
        Save
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { updateMemberProfile } from '@/api/admin/member'
import type { MemberDetail, MemberGender, UpdateMemberProfileRequest } from '@/api/admin/member'
import { extractFieldErrors } from '@/config/axios/errors'

const emit = defineEmits<{ success: []; retry: [] }>()

const visible = ref(false)
const submitting = ref(false)
const loading = ref(false)
const loadError = ref(false)
const formRef = ref<FormInstance>()
let editingId = 0

const form = reactive({
  username: '',
  nickname: '' as string | null,
  real_name: '' as string | null,
  email: '' as string | null,
  phone: '' as string | null,
  qq: '' as string | null,
  line: '' as string | null,
  facebook: '' as string | null,
  gender: 'unspecified' as MemberGender,
  locale: '' as string | null,
  is_internal: false
})

const fieldErrors = reactive<Record<string, string>>({})

const rules: FormRules = {
  email: [{ type: 'email', message: 'Valid email required', trigger: 'blur' }]
}

const clearFieldErrors = () => {
  for (const key of Object.keys(fieldErrors)) delete fieldErrors[key]
}

const open = (member: MemberDetail, failed = false) => {
  clearFieldErrors()
  editingId = member.id
  form.username = member.username
  form.nickname = member.nickname
  form.real_name = member.real_name
  form.email = member.email
  form.phone = member.phone
  form.qq = member.qq
  form.line = member.line
  form.facebook = member.facebook
  form.gender = member.gender
  form.locale = member.locale
  form.is_internal = member.is_internal
  loadError.value = failed
  loading.value = false
  visible.value = true
}

const submitForm = async () => {
  if (!formRef.value || submitting.value) return
  clearFieldErrors()
  await formRef.value.validate(async (valid) => {
    if (!valid || editingId === 0) return
    submitting.value = true
    const payload: UpdateMemberProfileRequest = {
      nickname: form.nickname || null,
      real_name: form.real_name || null,
      email: form.email || null,
      phone: form.phone || null,
      qq: form.qq || null,
      line: form.line || null,
      facebook: form.facebook || null,
      gender: form.gender,
      locale: form.locale || null,
      is_internal: form.is_internal
    }
    try {
      await updateMemberProfile(editingId, payload)
      ElMessage.success('Member profile updated successfully')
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
  form.username = ''
  form.nickname = null
  form.real_name = null
  form.email = null
  form.phone = null
  form.qq = null
  form.line = null
  form.facebook = null
  form.gender = 'unspecified'
  form.locale = null
  form.is_internal = false
  loadError.value = false
  loading.value = false
  formRef.value?.resetFields()
}

defineExpose({ open, handleClose })
</script>