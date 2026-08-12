<template>
  <div class="gaming-page">
    <el-card v-loading="loading">
      <template #header>
        <div class="page-header">
          <span>{{ title }}</span>
          <el-button v-if="isTopups" type="primary" @click="topupVisible = true">Topup Gaming Coin</el-button><el-button @click="load">Refresh</el-button>
        </div>
      </template>

      <el-table :data="rows" border stripe>
        <template v-if="isTopups">
          <el-table-column prop="id" label="Reference" min-width="220" />
          <el-table-column label="Payment Amount" width="150">
            <template #default="{ row }">
              {{ row.payment_amount }} {{ row.payment_currency }}
            </template>
          </el-table-column>
          <el-table-column label="Coin Amount" width="150">
            <template #default="{ row }"> {{ row.coin_amount }} {{ row.coin_currency }} </template>
          </el-table-column>
          <el-table-column prop="coin_multiplier" label="Rate" width="100" />
          <el-table-column prop="payment_state" label="Payment Status" width="150" />
           <el-table-column prop="delivery_state" label="Delivery Status" width="150" />
           <el-table-column label="Action" width="150">
             <template #default="{ row }">
                <el-button v-if="row.payment_state === 'awaiting_payment' && paymentUrl(row)" type="primary" link @click="openPayment(row)">Bayar Sekarang</el-button>
             </template>
           </el-table-column>
           <el-table-column prop="paid_at" label="Paid At" min-width="180" />
          <el-table-column prop="credited_at" label="Credited At" min-width="180" />
        </template>

        <template v-else>
          <el-table-column prop="id" label="Reference" width="140" />
          <el-table-column prop="player" label="Player" min-width="150" />
          <el-table-column prop="type" label="Type" min-width="150" />
          <el-table-column prop="provider" label="Provider" min-width="130" />
          <el-table-column prop="game" label="Game" min-width="150" />
          <el-table-column label="Amount" width="120">
            <template #default="{ row }"> {{ row.amount }} {{ row.currency }} </template>
          </el-table-column>
          <el-table-column prop="status" label="Status" width="130">
            <template #default="{ row }">
              <el-tag :type="statusType(row.status)">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="created_at" label="Created" min-width="155" />
        </template>

        <template #empty>
          <el-empty
            :description="isTopups ? 'No gaming coin topups found.' : 'No gaming activity found.'"
          />
        </template>
      </el-table>

      <template #footer>
        <span v-if="error" class="muted"
          >Gaming data is unavailable. Please refresh or try again later.</span
        >
      </template>
             <el-dialog v-model="paymentVisible" title="Payment Instruction" width="520px">
         <el-descriptions v-if="selectedPayment" :column="1" border>
           <el-descriptions-item label="Payment Amount">{{ selectedPayment.payment_amount }} {{ selectedPayment.payment_currency }}</el-descriptions-item>
           <el-descriptions-item label="Coin Amount">{{ selectedPayment.coin_amount }} {{ selectedPayment.coin_currency }}</el-descriptions-item>
           <el-descriptions-item label="Payment Reference">{{ selectedPayment.payment_order?.provider_payment_reference || selectedPayment.payment_order?.id }}</el-descriptions-item>
         </el-descriptions>
          <el-button v-if="selectedPayment && paymentUrl(selectedPayment)" type="primary" @click="openCheckout(paymentUrl(selectedPayment))">Bayar Sekarang</el-button>
       </el-dialog>
       <el-dialog v-model="topupVisible" title="Topup Gaming Coin" width="520px"><el-form label-position="top"><el-form-item label="Payment Amount"><el-input v-model="topupAmount" placeholder="200000.00" /></el-form-item><el-alert title="Minimum Rp200.000 menghasilkan 1.000.000 Gaming Coin. Rate 1 : 5." type="info" :closable="false" /><p v-if="quote" class="quote">Payment: {{ quote.payment }} · Gaming Coin: {{ quote.coins }}</p></el-form><template #footer><el-button @click="topupVisible = false">Cancel</el-button><el-button type="primary" :loading="topupLoading" @click="createTopup">Create payment</el-button></template></el-dialog>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  createGamingTopup,
  getGamingTopup,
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
const topupVisible = ref(false)
const paymentVisible = ref(false)
const selectedPayment = ref<GamingRow | null>(null)
const topupLoading = ref(false)
const topupAmount = ref('200000.00')
const quote = computed(() => { const value = Number(topupAmount.value); return Number.isFinite(value) && value >= 200000 ? { payment: new Intl.NumberFormat('id-ID').format(value), coins: new Intl.NumberFormat('id-ID').format(value * 5) } : null })
const isTopups = computed(() => String(route.name).endsWith('topups'))

const config: Record<string, { title: string; loader: () => Promise<{ data: GamingRow[] }> }> = {
  topups: { title: 'Gaming Coin Topups', loader: getGamingTopups },
  transfers: { title: 'Transfers', loader: getGamingTransfers },
  transactions: { title: 'Game Transactions', loader: getGamingTransactions },
  rewards: { title: 'Rewards', loader: getGamingRewards }
}

const current = () => config[String(route.name).split('.').pop() || 'topups'] || config.topups
const title = computed(() => current().title)

const statusType = (status?: string) =>
  ['Completed', 'Settled', 'Granted', 'completed', 'settled', 'credited'].includes(status || '')
    ? 'success'
    : ['Review', 'review', 'retry_pending', 'recovery_required'].includes(status || '')
      ? 'warning'
      : 'info'

const paymentUrl = (row: GamingRow): string | undefined => {
  const instruction = row.payment_order?.payment_instruction
  return instruction?.url || instruction?.checkout_url
}

const openPayment = (row: GamingRow) => {
  selectedPayment.value = row
  paymentVisible.value = true
}

const openCheckout = (url?: string) => {
  if (url) window.open(url, '_blank', 'noopener,noreferrer')
}

const createTopup = async () => {
  if (!quote.value) return
  topupLoading.value = true
  try {
    const channels = await (await import('@/api/admin/payments')).getPaymentChannels({ page: 1, per_page: 100 })
    const channel = channels.data.find((item) => item.deposit_enabled && item.status === 'active')
    if (!channel) throw new Error('No active payment channel configured.')
     const created = await createGamingTopup(channel.id, `${Number(topupAmount.value).toFixed(2)}`, crypto.randomUUID())
     topupVisible.value = false
     ElMessage.info('Memproses pembayaran...')
     const funding = created.data
     for (let attempt = 0; attempt < 30; attempt += 1) {
       const currentFunding = (await getGamingTopup(funding.id)).data
        const url = paymentUrl(currentFunding)
       if (url) {
         window.location.assign(url)
         return
       }
       await new Promise((resolve) => window.setTimeout(resolve, 1000))
     }
     await load()
     ElMessage.warning('Pembayaran sedang diproses.')
  } finally { topupLoading.value = false }
}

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
