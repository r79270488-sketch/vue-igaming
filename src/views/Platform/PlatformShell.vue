<template>
  <section class="platform-shell">
    <aside class="platform-shell__sidebar" :class="{ 'is-collapsed': collapsed }">
      <div class="platform-shell__logo">{{ collapsed ? 'SP' : 'SaktiPlay Platform' }}</div>
      <nav class="platform-shell__nav">
        <RouterLink to="/platform/tenants" class="platform-shell__nav-item" active-class="is-active">
          <span aria-hidden="true">▣</span>
          <span v-if="!collapsed">Tenants</span>
        </RouterLink>
      </nav>
    </aside>
    <div class="platform-shell__main">
      <header class="platform-shell__header">
        <div class="platform-shell__header-left">
          <el-button text class="platform-shell__collapse" @click="collapsed = !collapsed">
            {{ collapsed ? '›' : '‹' }}
          </el-button>
          <span>Platform / {{ route.meta.title }}</span>
        </div>
        <el-dropdown @command="handleCommand">
          <span class="platform-shell__identity"><Icon icon="ep:user" /> {{ adminName }}</span>
          <template #dropdown><el-dropdown-menu><el-dropdown-item command="logout">Keluar</el-dropdown-item></el-dropdown-menu></template>
        </el-dropdown>
      </header>
      <main class="platform-shell__content"><slot></slot></main>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePlatformStoreWithOut } from '@/store/modules/platform'
const route = useRoute()
const router = useRouter()
const platformStore = usePlatformStoreWithOut()
const collapsed = ref(false)
const adminName = computed(() => platformStore.getAdmin?.name || platformStore.getAdmin?.email || 'Platform Admin')

const handleCommand = async (command: string) => {
  if (command !== 'logout') return
  await platformStore.loginOut()
  await router.replace('/platform/login')
}
</script>

<style scoped lang="scss">
.platform-shell { display: flex; width: 100%; height: 100%; background: var(--app-content-bg-color); }
.platform-shell__sidebar { width: var(--left-menu-max-width); flex: none; background: var(--left-menu-bg-color); color: var(--left-menu-text-color); transition: width var(--transition-time-02); }
.platform-shell__sidebar.is-collapsed { width: var(--left-menu-min-width); }
.platform-shell__logo { height: var(--logo-height); display: flex; align-items: center; justify-content: center; font-weight: 700; white-space: nowrap; overflow: hidden; }
.platform-shell__nav { padding: 12px; }
.platform-shell__nav-item { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 12px; border-radius: 4px; color: var(--left-menu-text-color); text-decoration: none; }
.platform-shell__nav-item:hover, .platform-shell__nav-item.is-active { color: var(--left-menu-text-active-color); background: var(--left-menu-active-bg-color); }
.platform-shell__main { min-width: 0; flex: 1; height: 100%; overflow: auto; }
.platform-shell__header { height: var(--top-tool-height); display: flex; align-items: center; justify-content: space-between; padding: 0 var(--top-tool-p-x); color: var(--top-header-text-color); background: var(--top-header-bg-color); border-bottom: 1px solid var(--el-border-color-light); }
.platform-shell__header-left, .platform-shell__identity { display: flex; align-items: center; gap: 10px; }
.platform-shell__collapse { color: inherit; }
.platform-shell__content { min-height: calc(100% - var(--top-tool-height)); padding: 24px; }
</style>
