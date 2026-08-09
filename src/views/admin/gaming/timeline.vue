<template>
  <div class="gaming-page"
    ><el-card v-loading="loading"
      ><template #header
        ><div class="page-header"
          ><span>Financial Timeline</span><el-button @click="load">Refresh</el-button></div
        ></template
      ><el-timeline
        ><el-timeline-item
          v-for="item in timeline"
          :key="item.time + item.title"
          :timestamp="item.time"
          placement="top"
          ><strong>{{ item.title }}</strong
          ><p>{{ item.detail }}</p></el-timeline-item
        ></el-timeline
      ></el-card
    ></div
  >
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getGamingTimeline } from '@/api/admin/gaming'
const loading = ref(false)
const timeline = ref<{ time: string; title: string; detail: string }[]>([])
const load = async () => {
  loading.value = true
  timeline.value = await getGamingTimeline()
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
.el-timeline p {
  color: var(--el-text-color-secondary);
}
</style>
