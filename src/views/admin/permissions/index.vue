<template>
  <div class="permissions-container">
    <el-card>
      <template v-for="group in permissionGroups" :key="group.name">
        <h3 style="margin: 16px 0 8px 0">{{ group.name }}</h3>
        <el-descriptions :column="2" border>
          <el-descriptions-item v-for="p in group.items" :key="p.id" :label="p.display_name">
            <el-tag size="small">{{ p.name }}</el-tag>
            <span v-if="p.description" style="margin-left: 8px; color: #999">{{ p.description }}</span>
          </el-descriptions-item>
        </el-descriptions>
      </template>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getPermissionList } from '@/api/admin/role'
import type { PermissionInfo } from '@/api/admin/types'

const allPermissions = ref<PermissionInfo[]>([])

const permissionGroups = computed(() => {
  const grouped: Record<string, PermissionInfo[]> = {}
  for (const p of allPermissions.value) {
    const group = p.group || 'Other'
    if (!grouped[group]) grouped[group] = []
    grouped[group].push(p)
  }
  return Object.entries(grouped).map(([name, items]) => ({ name, items }))
})

onMounted(async () => {
  try {
    const res = await getPermissionList()
    allPermissions.value = res.data || []
  } catch {}
})
</script>
