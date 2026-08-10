<template>
  <div class="gaming-page"
    ><el-card v-loading="loading"
      ><template #header
        ><div class="page-header"
          ><span>{{ title }}</span
          ><el-button @click="load">Refresh</el-button></div
        ></template
      ><el-table :data="rows" border stripe
        ><el-table-column prop="id" label="Reference" width="140" /><el-table-column
          prop="player"
          label="Player"
          min-width="150" /><el-table-column
          prop="type"
          label="Type"
          min-width="150" /><el-table-column
          prop="provider"
          label="Provider"
          min-width="130" /><el-table-column
          prop="game"
          label="Game"
          min-width="150" /><el-table-column prop="amount" label="Amount" width="120"
          ><template #default="{ row }"
            >{{ row.amount }} {{ row.currency }}</template
          ></el-table-column
        ><el-table-column prop="status" label="Status" width="130"
          ><template #default="{ row }"
            ><el-tag
              :type="
                row.status === 'Completed' || row.status === 'Settled' || row.status === 'Granted'
                  ? 'success'
                  : row.status === 'Review'
                    ? 'warning'
                    : 'info'
              "
              >{{ row.status }}</el-tag
            ></template
          ></el-table-column
        ><el-table-column prop="created_at" label="Created" min-width="155" /></el-table
      ><template #footer
        ><span v-if="error" class="muted">Gaming data is unavailable. Please refresh or try again later.</span
        ></template
      ></el-card
    ></div
  >
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  getGamingRewards,
  getGamingTopups,
  getGamingTransactions,
  getGamingTransfers,
  type GamingRow
} from '@/api/admin/gaming'
const route = useRoute()
const loading = ref(false)
const error = ref(false)
const rows = ref<GamingRow[]>([])
const config: Record<string, { title: string; loader: () => Promise<{ data: GamingRow[] }> }> = {
  topups: { title: 'Coin Topups', loader: getGamingTopups },
  transfers: { title: 'Transfers', loader: getGamingTransfers },
  transactions: { title: 'Game Transactions', loader: getGamingTransactions },
  rewards: { title: 'Rewards', loader: getGamingRewards }
}
const current = () => config[String(route.name).split('.').pop() || 'topups'] || config.topups
const title = current().title
const load = async () => {
  loading.value = true
  error.value = false
  try {
    rows.value = (await current().loader()).data
  } catch {
    error.value = true
    rows.value = []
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
.muted {
  color: var(--el-text-color-secondary);
}
</style>
