<template>
  <div class="gaming-page">
    <div class="page-header"
      ><div><h2>Gaming Operations</h2><p>Phase 9 platform health, balances and activity.</p></div
      ><el-button :loading="loading" @click="load">Refresh</el-button></div
    >
    <el-alert
      v-if="error"
      title="Gaming API is unavailable. Showing safe operational mock data."
      type="info"
      show-icon
      :closable="false"
      class="mb"
    />
    <el-row :gutter="16" class="mb">
      <el-col v-for="item in cards" :key="item.label" :xs="12" :sm="6"
        ><el-card
          ><div class="muted">{{ item.label }}</div
          ><strong>{{ item.value }}</strong
          ><div class="muted">{{ item.detail }}</div></el-card
        ></el-col
      >
    </el-row>
    <el-row :gutter="16">
      <el-col :xs="24" :lg="15"
        ><el-card v-loading="loading"
          ><template #header
            ><div class="section-header"
              ><span>Financial Timeline</span
              ><router-link to="/admin/gaming/timeline">Open timeline</router-link></div
            ></template
          ><el-timeline
            ><el-timeline-item
              v-for="item in timeline"
              :key="item.time + item.title"
              :timestamp="item.time"
              placement="top"
              ><strong>{{ item.title }}</strong
              ><div class="muted">{{ item.detail }}</div></el-timeline-item
            ></el-timeline
          ></el-card
        ></el-col
      >
      <el-col :xs="24" :lg="9"
        ><el-card v-loading="loading"
          ><template #header
            ><div class="section-header"
              ><span>Platform Provisioning</span
              ><router-link to="/admin/gaming/provisioning">View status</router-link></div
            ></template
          ><div v-for="item in provisioning" :key="item.name" class="status-row"
            ><div
              ><strong>{{ item.name }}</strong
              ><span>{{ item.detail }}</span></div
            ><el-tag :type="item.status === 'Ready' ? 'success' : 'warning'">{{
              item.status
            }}</el-tag></div
          ></el-card
        ></el-col
      >
    </el-row>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  getGamingProvisioning,
  getGamingSummary,
  getGamingTimeline,
  type GamingSummary,
  type ProvisioningItem
} from '@/api/admin/gaming'
const loading = ref(false)
const error = ref(false)
const summary = ref<GamingSummary>({
  active_players: 0,
  total_balance: '0.00',
  today_turnover: '0.00',
  pending_transfers: 0,
  pending_rewards: 0
})
const provisioning = ref<ProvisioningItem[]>([])
const timeline = ref<{ time: string; title: string; detail: string }[]>([])
const cards = computed(() => [
  {
    label: 'Active players',
    value: summary.value.active_players.toLocaleString(),
    detail: 'currently online'
  },
  { label: 'Gaming balance', value: summary.value.total_balance, detail: 'USD across wallets' },
  { label: 'Today turnover', value: summary.value.today_turnover, detail: 'settled + open' },
  {
    label: 'Pending actions',
    value: summary.value.pending_transfers + summary.value.pending_rewards,
    detail: `${summary.value.pending_transfers} transfers · ${summary.value.pending_rewards} rewards`
  }
])
const load = async () => {
  loading.value = true
  error.value = false
  try {
    ;[summary.value, provisioning.value, timeline.value] = await Promise.all([
      getGamingSummary(),
      getGamingProvisioning(),
      getGamingTimeline()
    ])
  } catch {
    error.value = true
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
.page-header,
.section-header,
.status-row {
  display: flex;
  align-items: center;
}
.page-header,
.section-header {
  justify-content: space-between;
}
.page-header {
  margin-bottom: 16px;
}
.page-header h2 {
  margin: 0;
}
.page-header p {
  color: var(--el-text-color-secondary);
}
.mb {
  margin-bottom: 16px;
}
.muted,
.status-row span {
  color: var(--el-text-color-secondary);
  display: block;
  margin-top: 5px;
}
.el-card strong {
  font-size: 23px;
  display: block;
  margin-top: 8px;
}
.status-row {
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.status-row:last-child {
  border-bottom: 0;
}
</style>
