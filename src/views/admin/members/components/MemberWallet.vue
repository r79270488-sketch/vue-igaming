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
      <el-button v-hasPermi="['wallets.adjust.request']" size="small" @click="openAdjustment"
        >Create adjustment</el-button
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
          <el-table-column prop="direction" label="Direction" width="100">
            <template #default="{ row }">
              <el-tag :type="row.direction === 'credit' ? 'success' : 'danger'" size="small">{{ row.direction }}</el-tag>
            </template>
          </el-table-column>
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
          <el-table-column prop="direction" label="Direction" width="100">
            <template #default="{ row }">
              <el-tag :type="row.direction === 'credit' ? 'success' : 'danger'" size="small">{{ row.direction }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="amount" label="Amount" width="130" />
          <el-table-column prop="currency" label="Currency" width="100" />
          <el-table-column prop="status" label="Status" width="120" />
          <el-table-column prop="reason" label="Reason" min-width="180" />
          <el-table-column label="Action" width="180">
            <template #default="{ row }">
              <el-button
                v-if="row.status === 'pending' && row.requested_by.id !== currentAdminId"
                v-hasPermi="['wallets.adjust.approve']"
                link
                type="primary"
                size="small"
                @click="openAdjustmentAction(row, 'approve')"
              >Approve</el-button>
              <el-button
                v-if="row.status === 'pending'"
                v-hasPermi="['wallets.adjust.approve']"
                link
                type="danger"
                size="small"
                @click="openAdjustmentAction(row, 'reject')"
              >Reject</el-button>
              <el-button
                v-if="row.status === 'pending' && row.requested_by.id === currentAdminId"
                v-hasPermi="['wallets.adjust.request']"
                link
                type="danger"
                size="small"
                @click="submitAdjustmentCancel(row)"
              >Cancel</el-button>
              <el-button
                v-if="row.status === 'approved' && wallet.status !== 'frozen'"
                v-hasPermi="['wallets.adjust.approve']"
                link
                type="warning"
                size="small"
                @click="submitAdjustmentExecute(row)"
              >Execute</el-button>
            </template>
          </el-table-column>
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
          <el-table-column label="Action" width="130">
            <template #default="{ row }">
              <el-button
                v-if="row.status !== 'blocked' && row.status !== 'resolved'"
                v-hasPermi="['wallets.reconcile.resolve']"
                link
                type="primary"
                size="small"
                @click="openResolution(row)"
                >Resolve</el-button
              >
            </template>
          </el-table-column>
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

    <el-dialog
      v-model="adjustmentVisible"
      title="Create wallet adjustment"
      width="420px"
      @closed="resetAdjustment"
    >
      <el-form label-position="top">
        <el-form-item label="Direction">
          <el-select v-model="adjustmentForm.direction" style="width: 100%">
            <el-option label="Credit" value="credit" />
            <el-option label="Debit" value="debit" />
          </el-select>
        </el-form-item>
        <el-form-item label="Amount">
          <el-input v-model="adjustmentForm.amount" inputmode="decimal" placeholder="0.00" />
        </el-form-item>
        <el-form-item label="Reason">
          <el-input
            v-model="adjustmentForm.reason"
            type="textarea"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustmentVisible = false">Cancel</el-button>
        <el-button
          v-hasPermi="['wallets.adjust.request']"
          type="primary"
          :loading="adjustmentSubmitLoading"
          :disabled="adjustmentForm.amount === '0.00' || adjustmentForm.reason.trim().length < 3 || !/^(0|[1-9][0-9]{0,15})\.[0-9]{2}$/.test(adjustmentForm.amount)"
          @click="submitAdjustment"
          >Submit</el-button
        >
      </template>
    </el-dialog>

    <el-dialog
      v-model="adjustmentActionVisible"
      :title="adjustmentActionType === 'approve' ? 'Approve adjustment' : 'Reject adjustment'"
      width="420px"
      @closed="adjustmentActionReason = ''"
    >
      <el-input
        v-model="adjustmentActionReason"
        type="textarea"
        maxlength="500"
        show-word-limit
        placeholder="Reason (optional for approve, required for reject)"
      />
      <template #footer>
        <el-button @click="adjustmentActionVisible = false">Cancel</el-button>
        <el-button
          v-hasPermi="['wallets.adjust.approve']"
          type="primary"
          :loading="adjustmentActionLoading"
          :disabled="adjustmentActionType === 'reject' && adjustmentActionReason.trim().length < 3"
          @click="submitAdjustmentAction"
          >Submit</el-button
        >
      </template>
    </el-dialog>

    <el-dialog
      v-model="resolutionVisible"
      title="Resolve reconciliation case"
      width="420px"
      @closed="resolutionReason = ''"
    >
      <el-input
        v-model="resolutionReason"
        type="textarea"
        maxlength="500"
        show-word-limit
        placeholder="Reason (3–500 characters)"
      />
      <template #footer>
        <el-button @click="resolutionVisible = false">Cancel</el-button>
        <el-button
          v-hasPermi="['wallets.reconcile.resolve']"
          type="primary"
          :loading="resolutionLoading"
          :disabled="resolutionReason.trim().length < 3"
          @click="submitResolution"
          >Submit</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch, type Ref } from 'vue'
import { useUserStore } from '@/store/modules/user'
import {
  getWalletSummary,
  getWalletLedger,
  getWalletAdjustments,
  scanWalletReconciliation,
  getWalletReconciliations,
  createWalletAdjustment,
  approveWalletAdjustment,
  rejectWalletAdjustment,
  cancelWalletAdjustment,
  executeWalletAdjustment,
  resolveWalletReconciliation,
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
const adjustmentVisible = ref(false)
const adjustmentSubmitLoading = ref(false)
const resolutionVisible = ref(false)
const resolutionLoading = ref(false)
const resolutionReason = ref('')
const selectedCaseId = ref<string | null>(null)
const adjustmentForm = reactive({
  direction: 'credit' as 'credit' | 'debit',
  amount: '',
  reason: ''
})
const currentAdminId = computed(() => useUserStore().getUser?.id)
const ledgerTotal = ref(0)
const adjustmentTotal = ref(0)
const reconciliationTotal = ref(0)
const ledgerQuery = reactive({ page: 1, per_page: 10 })
const adjustmentQuery = reactive({ page: 1, per_page: 10 })
const reconciliationQuery = reactive({ page: 1, per_page: 10 })
const adjustmentActionVisible = ref(false)
const adjustmentActionLoading = ref(false)
const adjustmentActionReason = ref('')
const adjustmentActionType = ref<'approve' | 'reject'>('approve')
const selectedAdjustmentId = ref<string | null>(null)

const adjustmentKey = ref<string | null>(null)
const adjustmentPayloadSnapshot = ref('')
const freezeUnfreezeKey = ref<string | null>(null)
const freezeUnfreezeReasonSnapshot = ref('')
const actionKey = ref<string | null>(null)
const actionKeySnapshot = ref('')
const resolutionKey = ref<string | null>(null)
const resolutionReasonSnapshot = ref('')
const scanKey = ref<string | null>(null)
const scanSnapshot = ref('')

const acquireKey = (keyRef: Ref<string | null>, snapshotRef: Ref<string>, currentPayload: string): string => {
  if (keyRef.value === null || snapshotRef.value !== currentPayload) {
    keyRef.value = createIdempotencyKey()
    snapshotRef.value = currentPayload
  }
  return keyRef.value
}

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
  freezeUnfreezeKey.value = null
  freezeUnfreezeReasonSnapshot.value = ''
  reasonVisible.value = true
}
const openAdjustment = () => {
  adjustmentForm.direction = 'credit'
  adjustmentForm.amount = ''
  adjustmentForm.reason = ''
  adjustmentKey.value = null
  adjustmentPayloadSnapshot.value = ''
  adjustmentVisible.value = true
}
const resetAdjustment = () => {
  adjustmentForm.direction = 'credit'
  adjustmentForm.amount = ''
  adjustmentForm.reason = ''
  adjustmentKey.value = null
  adjustmentPayloadSnapshot.value = ''
}
const submitAdjustment = async () => {
  if (!activeMember() || adjustmentSubmitLoading.value) return
  const amountPattern = /^(0|[1-9][0-9]{0,15})\.[0-9]{2}$/
  if (
    !amountPattern.test(adjustmentForm.amount) ||
    adjustmentForm.amount === '0.00' ||
    adjustmentForm.reason.trim().length < 3
  )
    return
  const payload = JSON.stringify({ direction: adjustmentForm.direction, amount: adjustmentForm.amount, reason: adjustmentForm.reason.trim() })
  const key = acquireKey(adjustmentKey, adjustmentPayloadSnapshot, payload)
  adjustmentSubmitLoading.value = true
  try {
    await createWalletAdjustment(
      props.memberId!,
      { ...adjustmentForm, reason: adjustmentForm.reason.trim() },
      key
    )
    adjustmentKey.value = null
    adjustmentPayloadSnapshot.value = ''
    adjustmentVisible.value = false
    await loadAdjustments()
    emit('changed')
    await loadSummary(requestSeq)
  } catch {
  } finally {
    adjustmentSubmitLoading.value = false
  }
}

const openAdjustmentAction = (item: WalletAdjustment, type: 'approve' | 'reject') => {
  selectedAdjustmentId.value = item.id
  adjustmentActionType.value = type
  adjustmentActionReason.value = ''
  actionKey.value = null
  actionKeySnapshot.value = ''
  adjustmentActionVisible.value = true
}

const submitAdjustmentAction = async () => {
  if (!activeMember() || selectedAdjustmentId.value === null || adjustmentActionLoading.value) return
  if (adjustmentActionType.value === 'reject' && adjustmentActionReason.value.trim().length < 3) return
  const payload = JSON.stringify({ type: adjustmentActionType.value, adjustmentId: selectedAdjustmentId.value, reason: adjustmentActionReason.value.trim() })
  const key = acquireKey(actionKey, actionKeySnapshot, payload)
  adjustmentActionLoading.value = true
  try {
    if (adjustmentActionType.value === 'approve') {
      await approveWalletAdjustment(props.memberId!, selectedAdjustmentId.value, { reason: adjustmentActionReason.value.trim() }, key)
    } else {
      await rejectWalletAdjustment(props.memberId!, selectedAdjustmentId.value, { reason: adjustmentActionReason.value.trim() }, key)
    }
    actionKey.value = null
    actionKeySnapshot.value = ''
    adjustmentActionVisible.value = false
    await loadAdjustments()
    emit('changed')
    await loadSummary(requestSeq)
    await loadLedger()
  } finally {
    adjustmentActionLoading.value = false
  }
}

const submitAdjustmentCancel = async (item: WalletAdjustment) => {
  if (!activeMember()) return
  const payload = JSON.stringify({ action: 'cancel', adjustmentId: item.id })
  const key = acquireKey(actionKey, actionKeySnapshot, payload)
  actionKeySnapshot.value = payload
  try {
    await cancelWalletAdjustment(props.memberId!, item.id, key)
    actionKey.value = null
    actionKeySnapshot.value = ''
    await loadAdjustments()
  } catch {}
}

const submitAdjustmentExecute = async (item: WalletAdjustment) => {
  if (!activeMember()) return
  const payload = JSON.stringify({ action: 'execute', adjustmentId: item.id })
  const key = acquireKey(actionKey, actionKeySnapshot, payload)
  actionKeySnapshot.value = payload
  try {
    await executeWalletAdjustment(props.memberId!, item.id, key)
    actionKey.value = null
    actionKeySnapshot.value = ''
    await loadAdjustments()
    emit('changed')
    await loadSummary(requestSeq)
    await loadLedger()
  } catch {}
}

const openResolution = (item: WalletReconciliationCase) => {
  selectedCaseId.value = item.id
  resolutionReason.value = ''
  resolutionKey.value = null
  resolutionReasonSnapshot.value = ''
  resolutionVisible.value = true
}
const submitResolution = async () => {
  if (
    !activeMember() ||
    selectedCaseId.value === null ||
    resolutionLoading.value ||
    resolutionReason.value.trim().length < 3
  )
    return
  const payload = JSON.stringify({ caseId: selectedCaseId.value, reason: resolutionReason.value.trim() })
  const key = acquireKey(resolutionKey, resolutionReasonSnapshot, payload)
  resolutionLoading.value = true
  try {
    await resolveWalletReconciliation(
      props.memberId!,
      selectedCaseId.value,
      { reason: resolutionReason.value.trim() },
      key
    )
    resolutionKey.value = null
    resolutionReasonSnapshot.value = ''
    resolutionVisible.value = false
    await loadReconciliations()
    await loadAdjustments()
    await loadLedger()
    emit('changed')
    await loadSummary(requestSeq)
  } finally {
    resolutionLoading.value = false
  }
}
const submitReason = async () => {
  if (!activeMember() || reason.value.trim().length < 3 || mutationLoading.value) return
  const payload = JSON.stringify({ action: reasonAction.value, reason: reason.value.trim() })
  const key = acquireKey(freezeUnfreezeKey, freezeUnfreezeReasonSnapshot, payload)
  mutationLoading.value = true
  try {
    const response =
      reasonAction.value === 'freeze'
        ? await freezeWallet(props.memberId!, { reason: reason.value.trim() }, key)
        : await unfreezeWallet(props.memberId!, { reason: reason.value.trim() }, key)
    freezeUnfreezeKey.value = null
    freezeUnfreezeReasonSnapshot.value = ''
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
  const payload = 'scan'
  const key = acquireKey(scanKey, scanSnapshot, payload)
  const seq = requestSeq
  try {
    await scanWalletReconciliation(props.memberId!, key)
    scanKey.value = null
    scanSnapshot.value = ''
    if (seq === requestSeq) await loadReconciliations()
  } finally {
    if (seq === requestSeq) scanLoading.value = false
  }
}
const resetState = () => {
  invalidate()
  reasonVisible.value = false
  adjustmentVisible.value = false
  adjustmentActionVisible.value = false
  resolutionVisible.value = false
  selectedCaseId.value = null
  selectedAdjustmentId.value = null
  reason.value = ''
  resolutionReason.value = ''
  adjustmentActionReason.value = ''
  resetAdjustment()
  adjustmentKey.value = null
  adjustmentPayloadSnapshot.value = ''
  freezeUnfreezeKey.value = null
  freezeUnfreezeReasonSnapshot.value = ''
  actionKey.value = null
  actionKeySnapshot.value = ''
  resolutionKey.value = null
  resolutionReasonSnapshot.value = ''
  scanKey.value = null
  scanSnapshot.value = ''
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
