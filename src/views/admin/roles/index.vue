<template>
  <div class="roles-container">
    <el-card>
      <el-button v-hasPermi="['roles.create']" type="primary" @click="openCreate" style="margin-bottom: 16px">Create Role</el-button>

      <el-table v-loading="loading" :data="list" border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="Key" />
        <el-table-column prop="display_name" label="Display Name" />
        <el-table-column label="Type" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.is_owner" type="danger">Owner</el-tag>
            <el-tag v-else-if="row.is_system" type="warning">System</el-tag>
            <el-tag v-else type="info">Custom</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Permissions" min-width="300">
          <template #default="{ row }">
            <el-tag
              v-for="p in (row.permissions || [])"
              :key="p.id"
              size="small"
              style="margin-right: 4px; margin-bottom: 2px"
            >
              {{ p.display_name }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Actions" width="80">
          <template #default="{ row }">
            <el-button
              v-if="!row.is_system"
              v-hasPermi="['roles.update']"
              link
              type="primary"
              @click="openEdit(row)"
            >
              Edit
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <RoleForm ref="roleFormRef" @success="getList" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getRoleList } from '@/api/admin/role'
import type { RoleItem } from '@/api/admin/index'
import RoleForm from './RoleForm.vue'

const loading = ref(false)
const list = ref<RoleItem[]>([])
const roleFormRef = ref()

const getList = async () => {
  loading.value = true
  try {
    const res = (await getRoleList()) as any
    list.value = res.data || []
  } finally {
    loading.value = false
  }
}

const openCreate = () => roleFormRef.value?.open('create')
const openEdit = (row: RoleItem) => roleFormRef.value?.open('edit', row)

onMounted(() => getList())
</script>
