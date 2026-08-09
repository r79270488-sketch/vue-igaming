<template>
  <div class="gaming-page"
    ><el-card v-loading="loading"
      ><template #header
        ><div class="page-header"
          ><span>Platform Provisioning Status</span
          ><el-button @click="load">Refresh</el-button></div
        ></template
      ><el-alert
        title="Provisioning is tenant-scoped. Secrets and provider credentials are never displayed."
        type="info"
        :closable="false"
        class="mb" /><el-table :data="items" border
        ><el-table-column prop="name" label="Capability" min-width="200" /><el-table-column
          prop="detail"
          label="Details"
          min-width="360" /><el-table-column prop="status" label="Status" width="140"
          ><template #default="{ row }"
            ><el-tag :type="row.status === 'Ready' ? 'success' : 'warning'">{{
              row.status
            }}</el-tag></template
          ></el-table-column
        ><el-table-column prop="checked_at" label="Last checked" width="180" /></el-table></el-card
  ></div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getGamingProvisioning, type ProvisioningItem } from '@/api/admin/gaming'
const loading = ref(false)
const items = ref<ProvisioningItem[]>([])
const load = async () => {
  loading.value = true
  items.value = await getGamingProvisioning()
  loading.value = false
}
onMounted(load)
</script>
<style scoped>
.gaming-page {
  padding: 16px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.mb {
  margin-bottom: 16px;
}
</style>
