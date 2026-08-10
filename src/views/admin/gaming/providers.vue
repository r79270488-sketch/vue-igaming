<template>
  <div class="gaming-page"
    ><el-card v-loading="loading"
      ><template #header
        ><div class="page-header"
          ><span>Providers & Games</span><el-button @click="load">Refresh</el-button></div
        ></template
      ><el-alert
        v-if="error"
        title="Gaming provider data is unavailable. Please refresh or try again later."
        type="error"
        show-icon
        :closable="false"
        class="mb"
      /><el-table :data="providers" border
        ><el-table-column prop="name" label="Provider" min-width="180" /><el-table-column
          prop="code"
          label="Code"
           width="130"
         />
         <el-table-column
           prop="status"
          label="Status"
          width="150"
          ><template #default="{ row }"
             ><el-tag :type="row.status === 'active' ? 'success' : 'warning'">{{
              row.status
            }}</el-tag></template
          ></el-table-column
        ></el-table
      ></el-card
    ></div
  >
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getGamingProviders, type GamingProvider } from '@/api/admin/gaming'
const loading = ref(false)
const error = ref(false)
const providers = ref<GamingProvider[]>([])
const load = async () => {
  loading.value = true
  error.value = false
  try {
    providers.value = (await getGamingProviders()).data
  } catch {
    error.value = true
    providers.value = []
  } finally {
    loading.value = false
  }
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
</style>
