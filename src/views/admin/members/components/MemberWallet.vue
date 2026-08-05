<template>
  <div class="member-wallet">
    <el-alert
      v-if="error"
      type="error"
      :closable="false"
      title="Wallet information could not be loaded."
    />
    <div v-loading="loading">
      <el-descriptions v-if="wallet" :column="2" border size="small">
        <el-descriptions-item label="Currency">{{ wallet.currency }}</el-descriptions-item>
        <el-descriptions-item label="Balance">{{ wallet.balance }}</el-descriptions-item>
        <el-descriptions-item label="Status">
          <el-tag :type="wallet.status === 'active' ? 'success' : 'warning'">{{
            wallet.status
          }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="Updated">{{ wallet.updated_at || '—' }}</el-descriptions-item>
      </el-descriptions>
      <el-empty v-else-if="!loading" description="No wallet found." />
    </div>

    <div v-if="wallet" class="wallet-toolbar">
      <el-button
        v-if="wallet.status === 'active'"
        v-hasPermi="['wallets.freeze']"
        type="warning"
        size="small"
        @click="openReason('freeze')"
        >Freeze</el-button
      >
      <el-button
        v-else
        v-hasPermi="['wallets.freeze']"
        type="success"
        size="small"
        @click="openReason('unfreeze')"
        >Unfreeze</el-button
      >
      <el-button
        v-hasPermi="['wallets.reconcile.view']"
        size="small"
        :loading="scanLoading"
        @click="scan"
        >Scan reconciliation</el-button
      >
      <el-button size="small" @click="loadAll">Refresh</el-button>
    </div>

    <el-tabs v-if="wallet" v-model="tab">
      <el-tab-pane v-hasPermi="['wallets.ledger.view']" label="Ledger" name="ledger">
        <el-table v-loading="ledgerLoading" :data="ledger" border size="small">
          <el-table-column prop="created_at" label="Time" width="170" />
          <el-table-column prop="operation_type" label="Operation" min-width="150" />
          <el-table-column prop="direction" label="Direction" width="100" />
          <el-table-column prop="amount" label="Amount" width="130" />
          <el-table-column prop="balance_before" label="Before" width="130" />
          <el-table-column prop="balance_after" label="After" width="130" />
          <el-table-column prop="currency" label="Currency" width="100" />
          <template #empty><el-empty description="No ledger entries." /></template>
        </el-table>
        <Pagination
          :total="ledgerTotal"
          v-model:page="ledgerQuery.page"
          v-model:limit="ledgerQuery.per_page"
          @pagination="loadLedger"
        />
      </el-tab-pane>
      <el-tab-pane v-hasPermi="['wallets.adjust.view']" label="Adjustments" name="adjustments">
        <el-table v-loading="adjustmentLoading" :data="adjustments" border size="small">
          <el-table-column prop="requested_at" label="Requested" width="170" />
          <el-table-column prop="direction" label="Direction" width="100" />
          <el-table-column prop="amount" label="Amount" width="130" />
          <el-table-column prop="currency" label="Currency" width="100" />
          <el-table-column prop="status" label="Status" width="120" />
          <el-table-column prop="reason" label="Reason" min-width="180" />
          <template #empty><el-empty description="No adjustments." /></template>
        </el-table>
        <Pagination
          :total="adjustmentTotal"
          v-model:page="adjustmentQuery.page"
          v-model:limit="adjustmentQuery.per_page"
          @pagination="loadAdjustments"
        />
      </el-tab-pane>
      <el-tab-pane
        v-hasPermi="['wallets.reconcile.view']"
        label="Reconciliation"
        name="reconciliation"
      >
        <el-table v-loading="reconciliationLoading" :data="reconciliations" border size="small">
          <el-table-column prop="detected_at" label="Detected" width="170" />
          <el-table-column prop="result_type" label="Result" min-width="190" />
          <el-table-column prop="status" label="Status" width="140" />
          <el-table-column prop="difference" label="Difference" width="130" />
          <template #empty><el-empty description="No reconciliation cases." /></template>
        </el-table>
        <Pagination
          :total="reconciliationTotal"
          v-model:page="reconciliationQuery.page"
          v-model:limit="reconciliationQuery.per_page"
          @pagination="loadReconciliations"
        />
      </el-tab-pane>
    </el-tabs>

    <el-dialog
      v-model="reasonVisible"
      :title="reasonAction === 'freeze' ? 'Freeze wallet' : 'Unfreeze wallet'"
      width="420px"
      @closed="reason = ''"
    >
      <el-input
        v-model="reason"
        type="textarea"
        maxlength="500"
        show-word-limit
        placeholder="Reason (3–500 characters)"
      />
      <template #footer>
        <el-button @click="reasonVisible = false">Cancel</el-button>
        <el-button
          type="primary"
          :loading="mutationLoading"
          :disabled="reason.trim().length < 3"
          @click="submitReason"
          >Confirm</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, watch } from 'vue'
import {
  getWalletSummary,
  getWalletLedger,
  getWalletAdjustments,
  scanWalletReconciliation,
  getWalletReconciliations,
  freezeWallet,
  unfreezeWallet,
  createIdempotencyKey
} from '@/api/admin/wallet'
import type {
  WalletSummary,
  WalletLedgerEntry,
  WalletAdjustment,
  WalletReconciliationCase
} from '@/api/admin/wallet'
import Pagination from '@/components/Pagination/index.vue'

const props = defineProps<{ memberId: number | null }>()
const emit = defineEmits<{ changed: [] }>()
const wallet = ref<WalletSummary | null>(null)
const ledger = ref<WalletLedgerEntry[]>([])
const adjustments = ref<WalletAdjustment[]>([])
const reconciliations = ref<WalletReconciliationCase[]>([])
const loading = ref(false)
const ledgerLoading = ref(false)
const adjustmentLoading = ref(false)
const reconciliationLoading = ref(false)
const scanLoading = ref(false)
const mutationLoading = ref(false)
const error = ref(false)
const tab = ref('ledger')
const reasonVisible = ref(false)
const reason = ref('')
const reasonAction = ref<'freeze' | 'unfreeze'>('freeze')
const ledgerTotal = ref(0)
const adjustmentTotal = ref(0)
const reconciliationTotal = ref(0)
const ledgerQuery = reactive({ page: 1, per_page: 10 })
const adjustmentQuery = reactive({ page: 1, per_page: 10 })
const reconciliationQuery = reactive({ page: 1, per_page: 10 })
let requestSeq = 0

const invalidate = () => {
  requestSeq++
}
const activeMember = () => props.memberId !== null && props.memberId > 0

const loadSummary = async (seq: number) => {
  if (!activeMember()) return
  try {
    const response = await getWalletSummary(props.memberId!)
    if (seq === requestSeq) wallet.value = response.data
  } catch {
    if (seq === requestSeq) {
      wallet.value = null
      error.value = true
    }
  }
}
const loadLedger = async () => {
  if (!activeMember()) return
  const seq = requestSeq
  ledgerLoading.value = true
  try {
    const response = await getWalletLedger(props.memberId!, ledgerQuery)
    if (seq === requestSeq) {
      ledger.value = response.data || []
      ledgerTotal.value = response.meta?.total || 0
    }
  } finally {
    if (seq === requestSeq) ledgerLoading.value = false
  }
}
const loadAdjustments = async () => {
  if (!activeMember()) return
  const seq = requestSeq
  adjustmentLoading.value = true
  try {
    const response = await getWalletAdjustments(props.memberId!, adjustmentQuery)
    if (seq === requestSeq) {
      adjustments.value = response.data || []
      adjustmentTotal.value = response.meta?.total || 0
    }
  } finally {
    if (seq === requestSeq) adjustmentLoading.value = false
  }
}
const loadReconciliations = async () => {
  if (!activeMember()) return
  const seq = requestSeq
  reconciliationLoading.value = true
  try {
    const response = await getWalletReconciliations(props.memberId!, reconciliationQuery)
    if (seq === requestSeq) {
      reconciliations.value = response.data || []
      reconciliationTotal.value = response.meta?.total || 0
    }
  } finally {
    if (seq === requestSeq) reconciliationLoading.value = false
  }
}
const loadAll = async () => {
  if (!activeMember()) return
  const seq = ++requestSeq
  loading.value = true
  error.value = false
  try {
    await Promise.all([loadSummary(seq), loadLedger(), loadAdjustments(), loadReconciliations()])
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}
const openReason = (action: 'freeze' | 'unfreeze') => {
  reasonAction.value = action
  reason.value = ''
  reasonVisible.value = true
}
const submitReason = async () => {
  if (!activeMember() || reason.value.trim().length < 3 || mutationLoading.value) return
  mutationLoading.value = true
  const key = createIdempotencyKey()
  try {
    const response =
      reasonAction.value === 'freeze'
        ? await freezeWallet(props.memberId!, { reason: reason.value.trim() }, key)
        : await unfreezeWallet(props.memberId!, { reason: reason.value.trim() }, key)
    wallet.value = response.data
    reasonVisible.value = false
    emit('changed')
  } finally {
    mutationLoading.value = false
  }
}
const scan = async () => {
  if (!activeMember() || scanLoading.value) return
  scanLoading.value = true
  const seq = requestSeq
  try {
    await scanWalletReconciliation(props.memberId!, createIdempotencyKey())
    if (seq === requestSeq) await loadReconciliations()
  } finally {
    if (seq === requestSeq) scanLoading.value = false
  }
}
const resetState = () => {
  invalidate()
  reasonVisible.value = false
  reason.value = ''
  wallet.value = null
  ledger.value = []
  adjustments.value = []
  reconciliations.value = []
  ledgerTotal.value = 0
  adjustmentTotal.value = 0
  reconciliationTotal.value = 0
}
watch(
  () => props.memberId,
  (id, oldId) => {
    if (id !== oldId) resetState()
    if (id !== null) loadAll()
  },
  { immediate: true }
)
onBeforeUnmount(resetState)
defineExpose({ resetState })
</script>

<style scoped>
.member-wallet .wallet-toolbar {
  display: flex;
  gap: 8px;
  margin: 12px 0;
}
</style>
