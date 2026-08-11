<template>
  <div class="gaming-page">
    <el-card v-loading="loading">
      <template #header><div class="page-header"><span>Providers & Games</span><el-button @click="load">Refresh</el-button></div></template>
      <el-alert v-if="error" title="Gaming catalog unavailable." type="error" :closable="false" />
      <el-space wrap class="filters">
        <el-select v-model="providerId" clearable placeholder="All providers" @change="loadGames"><el-option v-for="provider in providers" :key="provider.id" :label="provider.name" :value="provider.id" /></el-select>
        <el-input v-model="search" clearable placeholder="Search game or code" @keyup.enter="loadGames" />
        <el-button type="primary" @click="loadGames">Search</el-button>
      </el-space>
      <el-table :data="games" border stripe><el-table-column prop="title" label="Game" min-width="240" /><el-table-column prop="code" label="Code" min-width="150" /><el-table-column prop="provider" label="Provider" width="150" /><el-table-column prop="status" label="Upstream status" width="150" /><el-table-column label="Tenant status" width="150"><template #default="{ row }"><el-tag :type="row.tenant_enabled ? 'success' : 'info'">{{ row.tenant_enabled ? 'Enabled' : 'Disabled' }}</el-tag></template></el-table-column><el-table-column label="Action" width="120"><template #default="{ row }"><el-button link type="primary" :loading="mutating === row.tenant_game_id" @click="toggle(row)">{{ row.tenant_enabled ? 'Disable' : 'Enable' }}</el-button></template></el-table-column></el-table>
      <Pagination :total="total" v-model:page="page" v-model:limit="perPage" @pagination="loadGames" />
    </el-card>
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { disableGamingGame, enableGamingGame, getGamingGames, getGamingProviders, type GamingGame, type GamingProvider } from '@/api/admin/gaming'
const loading = ref(false); const error = ref(false); const providers = ref<GamingProvider[]>([]); const games = ref<GamingGame[]>([]); const providerId = ref(''); const search = ref(''); const page = ref(1); const perPage = ref(50); const total = ref(0); const mutating = ref('')
const loadGames = async () => { const response = await getGamingGames({ provider_id: providerId.value || undefined, search: search.value || undefined, page: page.value, per_page: perPage.value }); games.value = response.data; total.value = response.meta?.total || 0 }
const load = async () => { loading.value = true; error.value = false; try { providers.value = (await getGamingProviders()).data; await loadGames() } catch { error.value = true; games.value = [] } finally { loading.value = false } }
const toggle = async (game: GamingGame) => { if (!game.tenant_game_id) return; mutating.value = game.tenant_game_id; try { if (game.tenant_enabled) await disableGamingGame(game.tenant_game_id); else await enableGamingGame(game.tenant_game_id); await loadGames(); ElMessage.success('Game status updated') } finally { mutating.value = '' } }
onMounted(load)
</script>
<style scoped>.gaming-page{padding:16px}.page-header{display:flex;justify-content:space-between;align-items:center}.filters{margin:16px 0}.filters .el-input{width:260px}</style>
