<template>
  <el-dialog
    :title="isEdit ? 'Edit Staff' : 'Create Staff'"
    v-model="visible"
    width="500px"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
      <el-form-item label="Name" prop="name">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="Email" prop="email">
        <el-input v-model="form.email" />
      </el-form-item>
      <el-form-item label="Password" prop="password" v-if="!isEdit">
        <el-input v-model="form.password" type="password" />
      </el-form-item>
      <el-form-item label="New Password" prop="password" v-if="isEdit">
        <el-input
          v-model="form.password"
          type="password"
          placeholder="Leave blank to keep current"
        />
      </el-form-item>
      <el-form-item label="Roles" prop="role_ids">
        <el-alert
          v-if="catalogFailed"
          title="Roles could not be loaded."
          type="error"
          :closable="false"
        >
          <el-button link type="primary" @click="loadRoles">Retry</el-button>
        </el-alert>
        <el-select
          v-else
          v-model="form.role_ids"
          multiple
          placeholder="Select roles"
          style="width: 100%"
        >
          <el-option
            v-for="r in availableRoles"
            :key="r.id"
            :label="r.display_name"
            :value="r.id"
            :disabled="r.is_owner"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="Status" prop="status" v-if="isEdit">
        <el-select v-model="form.status" style="width: 100%">
          <el-option label="Active" value="active" />
          <el-option label="Inactive" value="inactive" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">Cancel</el-button>
      <el-button
        type="primary"
        @click="submitForm"
        :loading="submitting"
        :disabled="catalogLoading || catalogFailed"
        >Save</el-button
      >
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { createStaff, updateStaff } from '@/api/admin/staff'
import { getAssignableRoles } from '@/api/admin/role'
import type { StaffMember, RoleItem } from '@/api/admin'
import { ElMessage } from 'element-plus'

const emit = defineEmits(['success'])

const visible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const editingId = ref<number | null>(null)
const availableRoles = ref<RoleItem[]>([])
const catalogLoading = ref(false)
const catalogFailed = ref(false)

const form = reactive({
  name: '',
  email: '',
  password: '',
  role_ids: [] as number[],
  status: 'active' as string
})

const rules: FormRules = {
  name: [{ required: true, message: 'Name is required', trigger: 'blur' }],
  email: [
    { required: true, message: 'Email is required', trigger: 'blur' },
    { type: 'email', message: 'Valid email required', trigger: 'blur' }
  ],
  password: [
    {
      required: true,
      message: 'Password is required',
      trigger: 'blur',
      validator: (_r: any, _v: any, cb: any) =>
        isEdit.value ? cb() : form.password ? cb() : cb(new Error('Password is required'))
    }
  ]
}

const loadRoles = async () => {
  catalogLoading.value = true
  catalogFailed.value = false
  try {
    const res = await getAssignableRoles()
    availableRoles.value = res.data || []
    const allowed = new Set(
      availableRoles.value.filter((role) => !role.is_owner).map((role) => role.id)
    )
    const sanitized = form.role_ids.filter((id) => allowed.has(id))
    if (sanitized.length !== form.role_ids.length) {
      form.role_ids = sanitized
      ElMessage.warning('Roles you can no longer assign were removed.')
    }
  } catch {
    catalogFailed.value = true
    ElMessage.error('Roles could not be loaded. Retry to continue.')
  } finally {
    catalogLoading.value = false
  }
}

const open = async (mode: string, row?: StaffMember) => {
  isEdit.value = mode === 'edit'
  if (row) {
    editingId.value = row.id
    form.name = row.name
    form.email = row.email
    form.password = ''
    form.role_ids = (row.roles || []).map((r) => r.id)
    form.status = row.status
  } else {
    editingId.value = null
    form.name = ''
    form.email = ''
    form.password = ''
    form.role_ids = []
    form.status = 'active'
  }
  await loadRoles()
  visible.value = true
}

const submitForm = async () => {
  if (!formRef.value || catalogLoading.value || catalogFailed.value) return
  const allowed = new Set(
    availableRoles.value.filter((role) => !role.is_owner).map((role) => role.id)
  )
  const sanitized = form.role_ids.filter((id) => allowed.has(id))
  if (sanitized.length !== form.role_ids.length) {
    form.role_ids = sanitized
    ElMessage.warning('Roles you can no longer assign were removed.')
    return
  }
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      const data: any = { name: form.name, email: form.email, role_ids: form.role_ids }
      if (!isEdit.value) data.password = form.password
      else if (form.password) data.password = form.password
      if (isEdit.value) data.status = form.status

      if (isEdit.value && editingId.value) {
        await updateStaff(editingId.value, data)
        ElMessage.success('Staff updated successfully')
      } else {
        await createStaff(data)
        ElMessage.success('Staff created successfully')
      }
      visible.value = false
      emit('success')
    } catch {
    } finally {
      submitting.value = false
    }
  })
}

const handleClose = () => {
  formRef.value?.resetFields()
}

defineExpose({ open })
</script>
