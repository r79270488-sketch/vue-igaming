<template>
  <div class="profile-container">
    <el-card>
      <template #header>
        <span>Profile</span>
      </template>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="Name">{{ user?.name }}</el-descriptions-item>
        <el-descriptions-item label="Email">{{ user?.email }}</el-descriptions-item>
        <el-descriptions-item label="Status">{{ user?.status }}</el-descriptions-item>
        <el-descriptions-item label="Last Login">{{ user?.last_login_at || 'Never' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '@/store/modules/user'

const userStore = useUserStore()
const user = computed(() => userStore.getUser)
</script>
