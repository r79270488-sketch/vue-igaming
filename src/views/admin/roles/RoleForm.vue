<template>
  <el-dialog
    :title="isEdit ? 'Edit Role' : 'Create Role'"
    v-model="visible"
    width="600px"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
      <el-form-item label="Key" prop="name">
        <el-input v-model="form.name" :disabled="isEdit" placeholder="e.g. support.agent" />
      </el-form-item>
      <el-form-item label="Display Name" prop="display_name">
        <el-input v-model="form.display_name" />
      </el-form-item>
      <el-form-item label="Permissions" prop="permission_ids">
        <el-alert
          v-if="catalogFailed"
          title="Permissions could not be loaded."
          type="error"
          :closable="false"
        >
          <el-button link type="primary" @click="loadPermissions">Retry</el-button>
        </el-alert>
        <div v-else class="permission-checkbox-area">
          <template v-for="group in permissionGroups" :key="group.name">
            <div class="permission-group-title">{{ group.name }}</div>
            <el-checkbox-group v-model="form.permission_ids">
              <el-checkbox
                v-for="p in group.items"
                :key="p.id"
                :label="p.id"
                class="permission-checkbox"
              >
                {{ p.display_name }}
              </el-checkbox>
            </el-checkbox-group>
          </template>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">Cancel</el-button>
      <el-button
        type="primary"
        :loading="submitting"
        :disabled="catalogLoading || catalogFailed"
        @click="submitForm"
      >
        Save
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { createRole, updateRole, getDelegablePermissions } from '@/api/admin/role'
import type { RoleItem, PermissionInfo } from '@/api/admin/index'

const emit = defineEmits(['success'])

const visible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const editingId = ref<number | null>(null)
const allPermissions = ref<PermissionInfo[]>([])
const catalogLoading = ref(false)
const catalogFailed = ref(false)

const form = reactive({
  name: '',
  display_name: '',
  permission_ids: [] as number[]
})

const permissionGroups = computed(() => {
  const grouped: Record<string, PermissionInfo[]> = {}
  for (const p of allPermissions.value) {
    const group = p.group || 'Other'
    if (!grouped[group]) grouped[group] = []
    grouped[group].push(p)
  }
  return Object.entries(grouped).map(([name, items]) => ({ name, items }))
})

const rules: FormRules = {
  name: [
    { required: true, message: 'Key is required', trigger: 'blur' },
    { pattern: /^[a-z.]+$/, message: 'Only lowercase letters and dots', trigger: 'blur' }
  ],
  display_name: [{ required: true, message: 'Display name is required', trigger: 'blur' }]
}

const loadPermissions = async () => {
  catalogLoading.value = true
  catalogFailed.value = false
  try {
    const res = await getDelegablePermissions()
    allPermissions.value = res.data || []
    const allowed = new Set(allPermissions.value.map((permission) => permission.id))
    const sanitized = form.permission_ids.filter((id) => allowed.has(id))
    if (sanitized.length !== form.permission_ids.length) {
      form.permission_ids = sanitized
      ElMessage.warning('Permissions you can no longer delegate were removed.')
    }
  } catch {
    catalogFailed.value = true
    ElMessage.error('Permissions could not be loaded. Retry to continue.')
  } finally {
    catalogLoading.value = false
  }
}

const open = async (mode: string, row?: RoleItem) => {
  isEdit.value = mode === 'edit'
  if (row) {
    editingId.value = row.id
    form.name = row.name
    form.display_name = row.display_name
    form.permission_ids = (row.permissions || []).map((p) => p.id)
  } else {
    editingId.value = null
    form.name = ''
    form.display_name = ''
    form.permission_ids = []
  }
  await loadPermissions()
  visible.value = true
}

const submitForm = async () => {
  if (!formRef.value || catalogLoading.value || catalogFailed.value) return
  const allowed = new Set(allPermissions.value.map((permission) => permission.id))
  const sanitized = form.permission_ids.filter((id) => allowed.has(id))
  if (sanitized.length !== form.permission_ids.length) {
    form.permission_ids = sanitized
    ElMessage.warning('Permissions you can no longer delegate were removed.')
    return
  }
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      if (isEdit.value && editingId.value) {
        await updateRole(editingId.value, {
          display_name: form.display_name,
          permission_ids: form.permission_ids
        })
        ElMessage.success('Role updated successfully')
      } else {
        await createRole({
          name: form.name,
          display_name: form.display_name,
          permission_ids: form.permission_ids
        })
        ElMessage.success('Role created successfully')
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

<style scoped>
.permission-checkbox-area {
  width: 100%;
  max-height: 300px;
  padding: 12px;
  overflow-y: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.permission-group-title {
  margin: 8px 0 4px;
  font-size: 13px;
  font-weight: bold;
  color: #606266;
}

.permission-group-title:first-child {
  margin-top: 0;
}

.permission-checkbox {
  margin-right: 16px;
  margin-bottom: 4px;
}
</style>
