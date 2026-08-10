<template>
  <main class="platform-tenants">
    <header class="platform-tenants__header">
      <div>
        <p class="platform-tenants__eyebrow">Platform Admin</p>
        <h1>Tenants</h1>
        <p class="platform-tenants__copy">Manage the tenants registered with this SaaS runtime.</p>
      </div>
      <el-button plain @click="logout">Sign out</el-button>
    </header>

    <el-card v-loading="loading">
      <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" />
      <el-empty v-else-if="!tenants.length && !loading" description="No tenants found" />
      <el-table v-else :data="tenants" row-key="id" stripe>
        <el-table-column prop="name" label="Name" min-width="220" />
        <el-table-column prop="slug" label="Slug" min-width="180" />
        <el-table-column prop="status" label="Status" width="140" />
        <el-table-column label="Primary domain" min-width="240">
          <template #default="{ row }">
            {{ row.domains?.find((domain) => domain.is_primary)?.domain || 'Not assigned' }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getPlatformTenants } from '@/api/platform/tenants'
import { usePlatformStore } from '@/store/modules/platform'
import type { PlatformTenant } from '@/api/platform/types'

const router = useRouter()
const platformStore = usePlatformStore()
const tenants = ref<PlatformTenant[]>([])
const loading = ref(false)
const errorMessage = ref('')

const loadTenants = async (): Promise<void> => {
  loading.value = true
  errorMessage.value = ''
  try {
    tenants.value = (await getPlatformTenants({ per_page: 100 })).data
  } catch {
    tenants.value = []
    errorMessage.value = 'Unable to load tenants.'
  } finally {
    loading.value = false
  }
}

const logout = async (): Promise<void> => {
  await platformStore.loginOut()
  await router.replace('/platform/login')
}

onMounted(loadTenants)
</script>

<style scoped>
.platform-tenants {
  min-height: 100%;
  padding: 32px;
  background: #f4f7fb;
}

.platform-tenants__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  max-width: 1200px;
  margin: 0 auto 24px;
}

.platform-tenants > .el-card {
  max-width: 1200px;
  margin: 0 auto;
}

.platform-tenants__eyebrow {
  margin: 0 0 6px;
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: #172033;
  font-size: 32px;
}

.platform-tenants__copy {
  margin: 8px 0 0;
  color: #667085;
}

@media (max-width: 640px) {
  .platform-tenants {
    padding: 20px 14px;
  }

  .platform-tenants__header {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
