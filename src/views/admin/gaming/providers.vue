<template>
  <div class="gaming-page"
    ><el-card v-loading="loading"
      ><template #header
        ><div class="page-header"
          ><span>Providers & Games</span><el-button @click="load">Refresh</el-button></div
        ></template
      ><el-table :data="providers" border
        ><el-table-column prop="name" label="Provider" min-width="180" /><el-table-column
          prop="code"
          label="Code"
          width="130"
        /><el-table-column prop="games" label="Games" width="100" /><el-table-column
          prop="players"
          label="Players"
          width="110"
        /><el-table-column prop="turnover" label="Today turnover" width="150" /><el-table-column
          prop="status"
          label="Status"
          width="150"
          ><template #default="{ row }"
            ><el-tag :type="row.provisioned ? 'success' : 'warning'">{{
              row.status
            }}</el-tag></template
          ></el-table-column
        ><el-table-column label="Provisioning" width="140"
          ><template #default="{ row }"
            ><el-button link type="primary" @click="row.provisioned = true">{{
              row.provisioned ? 'Ready' : 'Provision'
            }}</el-button></template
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
const providers = ref<GamingProvider[]>([])
const load = async () => {
  loading.value = true
  providers.value = await getGamingProviders()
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
</style>
