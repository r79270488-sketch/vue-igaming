<template>
  <div class="gaming-page"
    ><el-card v-loading="loading"
      ><template #header
        ><div class="page-header"
          ><span>Financial Timeline</span><el-button @click="load">Refresh</el-button></div
        ></template
      ><el-alert
        v-if="error"
        title="Gaming timeline data is unavailable. Please refresh or try again later."
        type="error"
        show-icon
        :closable="false"
        class="mb"
      /><el-timeline
        ><el-timeline-item
          v-for="item in timeline"
           :key="item.source_public_id || item.ledger?.id || item.timestamp"
           :timestamp="item.timestamp"
          placement="top"
           ><strong>{{ item.source_type || item.operation_type || 'Wallet entry' }}</strong
           ><p>{{ item.amount }} {{ item.direction || '' }} · {{ item.status }}</p></el-timeline-item
        ></el-timeline
      ></el-card
    ></div
  >
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getGamingTimeline, type GamingTimelineItem } from '@/api/admin/gaming'
const route = useRoute()
const loading = ref(false)
const error = ref(false)
const timeline = ref<GamingTimelineItem[]>([])
const load = async () => {
  loading.value = true
  error.value = false
  try {
    const memberId = Number(route.query.member_id)
    if (!Number.isInteger(memberId) || memberId < 1) {
      timeline.value = []
      return
    }
    timeline.value = (await getGamingTimeline(memberId)).data
  } catch {
    error.value = true
    timeline.value = []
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
.el-timeline p {
  color: var(--el-text-color-secondary);
}
</style>
