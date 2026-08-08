<template>
  <div class="payment-page overview-page">
    <div class="overview-header">
      <div><h2>Payment Overview</h2><p>Tenant payment operations at a glance.</p></div>
      <el-button :loading="loading" @click="load">Refresh</el-button>
    </div>
    <el-alert v-if="error" title="Some payment information could not be loaded." type="warning" show-icon :closable="false" class="overview-alert" />
    <el-row :gutter="16" class="summary-row">
      <el-col :xs="12" :sm="6"><el-card><div class="summary-label">Providers</div><strong>{{ providers.length }}</strong><div>{{ enabledProviders }} enabled</div></el-card></el-col>
      <el-col :xs="12" :sm="6"><el-card><div class="summary-label">Active Channels</div><strong>{{ activeChannels }}</strong><div>{{ channels.length }} configured</div></el-card></el-col>
      <el-col :xs="12" :sm="6"><el-card><div class="summary-label">Deposit Records</div><strong>{{ depositTotal }}</strong><div>authoritative records</div></el-card></el-col>
      <el-col :xs="12" :sm="6"><el-card><div class="summary-label">Withdrawal Records</div><strong>{{ withdrawalTotal }}</strong><div>authoritative records</div></el-card></el-col>
    </el-row>
    <el-row :gutter="16">
      <el-col :xs="24" :lg="12"><el-card v-loading="providersLoading"><template #header><div class="section-header"><span>Provider Health</span><router-link to="/admin/payments/providers">View all</router-link></div></template><el-empty v-if="!providersLoading && !providers.length" description="No provider configured." /><div v-for="provider in providers" :key="provider.code" class="provider-row"><el-avatar>{{ provider.name.slice(0, 1) }}</el-avatar><div class="provider-info"><strong>{{ provider.name }}</strong><span>{{ provider.type }} · {{ provider.supported_channels.join(', ') || 'No channels' }}</span></div><el-tag :type="provider.installation.enabled ? 'success' : provider.installation.configured ? 'warning' : 'info'">{{ provider.installation.enabled ? 'Enabled' : provider.installation.configured ? 'Configured' : 'Available' }}</el-tag></div></el-card></el-col>
      <el-col :xs="24" :lg="12"><el-card v-loading="channelsLoading"><template #header><div class="section-header"><span>Payment Channels</span><router-link to="/admin/payments/channels">Manage</router-link></div></template><el-empty v-if="!channelsLoading && !channels.length" description="No active channels." /><div v-for="channel in channels" :key="channel.id" class="channel-row"><div><strong>{{ channel.display_name }}</strong><span>{{ channel.category || channel.code }}</span></div><el-tag :type="channel.status === 'active' ? 'success' : 'info'">{{ channel.status }}</el-tag></div></el-card></el-col>
    </el-row>
    <el-row :gutter="16" class="recent-row">
      <el-col :xs="24" :lg="12"><el-card v-loading="depositsLoading"><template #header><div class="section-header"><span>Recent Deposits</span><router-link to="/admin/payments/deposits">View all</router-link></div></template><el-empty v-if="!depositsLoading && !deposits.length" description="No recent deposits." /><div v-else class="recent-list"><div v-for="deposit in deposits" :key="deposit.id" class="recent-item"><strong>{{ deposit.reference_no }}</strong><span>{{ deposit.requested_amount }} {{ deposit.currency }}</span><el-tag size="small">{{ deposit.status }}</el-tag><span>{{ deposit.created_at || '—' }}</span></div></div></el-card></el-col>
      <el-col :xs="24" :lg="12"><el-card v-loading="withdrawalsLoading"><template #header><div class="section-header"><span>Recent Withdrawals</span><router-link to="/admin/payments/withdrawals">View all</router-link></div></template><el-empty v-if="!withdrawalsLoading && !withdrawals.length" description="No recent withdrawals." /><div v-else class="recent-list"><div v-for="withdrawal in withdrawals" :key="withdrawal.id" class="recent-item"><strong>{{ withdrawal.reference_no }}</strong><span>{{ withdrawal.requested_amount }} {{ withdrawal.currency }}</span><span>{{ withdrawal.masked_account || '—' }}</span><el-tag size="small">{{ withdrawal.status }}</el-tag></div></div></el-card></el-col>
    </el-row>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getDeposits, getPaymentChannels, getPaymentProviders, getWithdrawals, type PaymentChannel, type PaymentProvider, type PaymentRecord } from '@/api/admin/payments'

const providers = ref<PaymentProvider[]>([])
const channels = ref<PaymentChannel[]>([])
const deposits = ref<PaymentRecord[]>([])
const withdrawals = ref<PaymentRecord[]>([])
const depositTotal = ref(0)
const withdrawalTotal = ref(0)
const loading = ref(false)
const error = ref(false)
const providersLoading = ref(false)
const channelsLoading = ref(false)
const depositsLoading = ref(false)
const withdrawalsLoading = ref(false)
const enabledProviders = computed(() => providers.value.filter((provider) => provider.installation.enabled).length)
const activeChannels = computed(() => channels.value.filter((channel) => channel.status === 'active').length)

const loadProviders = async () => { providersLoading.value = true; try { providers.value = (await getPaymentProviders()).data || [] } catch { error.value = true } finally { providersLoading.value = false } }
const loadChannels = async () => { channelsLoading.value = true; try { channels.value = (await getPaymentChannels({ page: 1, per_page: 10 })).data || [] } catch { error.value = true } finally { channelsLoading.value = false } }
const loadDeposits = async () => { depositsLoading.value = true; try { const response = await getDeposits({ page: 1, per_page: 10 }); deposits.value = response.data || []; depositTotal.value = response.meta?.total || 0 } catch { error.value = true } finally { depositsLoading.value = false } }
const loadWithdrawals = async () => { withdrawalsLoading.value = true; try { const response = await getWithdrawals({ page: 1, per_page: 10 }); withdrawals.value = response.data || []; withdrawalTotal.value = response.meta?.total || 0 } catch { error.value = true } finally { withdrawalsLoading.value = false } }
const load = async () => { loading.value = true; error.value = false; await Promise.all([loadProviders(), loadChannels(), loadDeposits(), loadWithdrawals()]); loading.value = false }
onMounted(load)
</script>
<style scoped>
.payment-page{padding:16px}.overview-header,.section-header,.provider-row,.channel-row{display:flex;align-items:center}.overview-header,.section-header{justify-content:space-between}.overview-header{margin-bottom:16px}.overview-header h2{margin:0}.overview-header p,.provider-info span,.channel-row span{display:block;color:var(--el-text-color-secondary);margin:4px 0 0}.overview-alert{margin-bottom:16px}.summary-row,.recent-row{margin-bottom:16px}.summary-row .el-card{min-height:112px}.summary-label{color:var(--el-text-color-secondary);margin-bottom:8px}.summary-row strong{font-size:24px;display:block}.provider-row,.channel-row{gap:12px;padding:10px 0;border-bottom:1px solid var(--el-border-color-lighter)}.provider-row:last-child,.channel-row:last-child,.recent-item:last-child{border-bottom:0}.provider-info{flex:1}.channel-row>div:first-child{flex:1}.recent-item{display:grid;grid-template-columns:1.4fr 1fr auto 1.2fr;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--el-border-color-lighter)}@media (max-width:700px){.recent-item{grid-template-columns:1fr 1fr}.recent-item .el-tag{justify-self:start}}
</style>
