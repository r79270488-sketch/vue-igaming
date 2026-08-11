<template>
  <PlatformShell>
    <main class="platform-tenants">
    <header class="platform-tenants__header">
      <div>
        <p class="platform-tenants__eyebrow">Platform Admin</p>
        <h1>Tenant</h1>
        <p class="platform-tenants__copy">Kelola tenant yang terdaftar di platform SaaS.</p>
      </div>
      <div class="platform-tenants__actions">
        <el-button type="primary" @click="createVisible = true">Buat Tenant</el-button>
        <el-button plain @click="logout">Keluar</el-button>
      </div>
    </header>

    <el-card v-loading="loading" class="platform-tenants__card">
      <el-alert
        v-if="errorMessage"
        :title="errorMessage"
        type="error"
        show-icon
        :closable="false"
      />
      <el-empty v-else-if="!tenants.length && !loading" description="Belum ada tenant" />
      <el-table v-else :data="tenants" row-key="id" stripe>
        <el-table-column prop="name" label="Tenant" min-width="210" />
        <el-table-column prop="slug" label="Slug" min-width="170" />
        <el-table-column label="Domain Utama" min-width="220">
          <template #default="{ row }">{{ row.primary_domain || 'Belum ditetapkan' }}</template>
        </el-table-column>
        <el-table-column label="Status" width="130">
          <template #default="{ row }"
            ><el-tag :type="statusType(row.status)">{{
              platformStatusLabel(row.status)
            }}</el-tag></template
          >
        </el-table-column>
        <el-table-column label="Payment" width="150">
          <template #default="{ row }"
            ><el-tag :type="readinessType(row.payment_status)">{{
              platformReadinessLabel(row.payment_status)
            }}</el-tag></template
          >
        </el-table-column>
        <el-table-column label="Gaming" width="150">
          <template #default="{ row }"
            ><el-tag :type="readinessType(row.gaming_status)">{{
              platformReadinessLabel(row.gaming_status)
            }}</el-tag></template
          >
        </el-table-column>
        <el-table-column label="Katalog" width="130">
          <template #default="{ row }"
            >{{ row.catalog?.providers || 0 }} / {{ row.catalog?.games || 0 }}</template
          >
        </el-table-column>
        <el-table-column label="Aksi" width="120" fixed="right">
          <template #default="{ row }"
            ><el-button link type="primary" @click="manage(row.id)">Kelola</el-button></template
          >
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="createVisible" title="Buat Tenant" width="520px">
      <el-form :model="createForm" label-position="top">
        <el-form-item label="Nama"><el-input v-model="createForm.name" /></el-form-item>
        <el-form-item label="Slug"><el-input v-model="createForm.slug" /></el-form-item>
        <el-form-item label="Domain Utama"
          ><el-input v-model="createForm.primary_domain"
        /></el-form-item>
        <el-form-item label="Mata Uang"
          ><el-input v-model="createForm.default_currency" maxlength="3"
        /></el-form-item>
        <el-form-item label="Locale"
          ><el-input v-model="createForm.default_locale" maxlength="2"
        /></el-form-item>
        <el-form-item label="Zona Waktu"><el-input v-model="createForm.timezone" /></el-form-item>
      </el-form>
      <template #footer
        ><el-button @click="createVisible = false">Batal</el-button
        ><el-button type="primary" :loading="creating" @click="createTenant"
          >Buat</el-button
        ></template
      >
    </el-dialog>
    </main>
  </PlatformShell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { createPlatformTenant, getPlatformTenants } from '@/api/platform/tenants'
import { usePlatformStore } from '@/store/modules/platform'
import type { PlatformTenant } from '@/api/platform/types'
import { platformReadinessLabel, platformStatusLabel } from './platformTenantLabels'
import PlatformShell from './PlatformShell.vue'

const router = useRouter()
const platformStore = usePlatformStore()
const tenants = ref<PlatformTenant[]>([])
const loading = ref(false)
const creating = ref(false)
const createVisible = ref(false)
const errorMessage = ref('')
const createForm = reactive({
  name: '',
  slug: '',
  primary_domain: '',
  default_currency: 'IDR',
  default_locale: 'en',
  timezone: 'UTC'
})

const statusType = (value?: string) =>
  value === 'active' ? 'success' : value === 'suspended' ? 'warning' : 'info'
const readinessType = (value?: string) =>
  value === 'ready'
    ? 'success'
    : value === 'error'
      ? 'danger'
      : value === 'pending'
        ? 'warning'
        : 'info'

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

const manage = (id: number) => router.push(`/platform/tenants/${id}`)

const createTenant = async (): Promise<void> => {
  creating.value = true
  try {
    const response = await createPlatformTenant(createForm)
    createVisible.value = false
    ElMessage.success('Tenant created')
    await loadTenants()
    const id = response.data?.id
    if (id) await manage(id)
  } finally {
    creating.value = false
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
.platform-tenants__header,
.platform-tenants__card {
  max-width: 1400px;
  margin: 0 auto;
}
.platform-tenants__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
}
.platform-tenants__actions {
  display: flex;
  gap: 10px;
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
@media (max-width: 760px) {
  .platform-tenants {
    padding: 20px 14px;
  }
  .platform-tenants__header {
    flex-direction: column;
  }
}
</style>
