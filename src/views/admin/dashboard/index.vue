<template>
  <div class="dashboard-container">
    <el-card>
      <template #header>
        <span>Welcome, {{ user?.name || 'Admin' }}</span>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="Email">{{ user?.email }}</el-descriptions-item>
        <el-descriptions-item label="Role">{{ rolesLabel }}</el-descriptions-item>
        <el-descriptions-item label="Tenant">{{ tenant?.name }}</el-descriptions-item>
        <el-descriptions-item label="Currency">{{ tenant?.default_currency }}</el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '@/store/modules/user'

const userStore = useUserStore()
const user = computed(() => userStore.getUser)
const tenant = computed(() => userStore.getTenant)
const rolesLabel = computed(() => userStore.getRoles.map(r => r.display_name).join(', ') || 'None')
</script>
