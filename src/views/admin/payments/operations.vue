<template>
  <div class="payment-page">
    <el-card>
      <template #header><div class="page-header"><span>{{ title }}</span><el-button :loading="loading" @click="load">Refresh</el-button></div></template>
      <el-table v-loading="loading" :data="items" border>
        <el-table-column prop="reference_no" label="Reference" min-width="180" />
        <el-table-column prop="requested_amount" label="Amount" width="140"><template #default="{ row }">{{ row.requested_amount }} {{ row.currency }}</template></el-table-column>
        <el-table-column prop="status" label="Status" width="160"><template #default="{ row }"><el-tag :type="statusType(row.status)">{{ row.status }}</el-tag></template></el-table-column>
        <el-table-column v-if="kind === 'withdrawals'" prop="masked_account" label="Destination" min-width="160" />
        <el-table-column prop="created_at" label="Created" width="180" />
        <el-table-column label="Actions" width="150" fixed="right"><template #default="{ row }"><el-button link type="primary" @click="openDetail(row)">Detail</el-button></template></el-table-column>
        <template #empty><el-empty description="No records found." /></template>
      </el-table>
      <Pagination :total="total" v-model:page="page" v-model:limit="perPage" @pagination="load" />
    </el-card>
    <el-drawer v-model="detailVisible" :title="`${title} detail`" size="480px">
      <el-descriptions v-if="detail" :column="1" border><el-descriptions-item v-for="(value, key) in safeDetail" :key="key" :label="key">{{ value }}</el-descriptions-item></el-descriptions>
      <el-divider />
      <div v-if="visibleActions.length" class="actions"><el-button v-for="action in visibleActions" :key="action.name" :type="action.type" :loading="actionLoading" @click="confirmAction(action.name, action.label)">{{ action.label }}</el-button></div>
    </el-drawer>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import Pagination from '@/components/Pagination/index.vue'
import { hasPermission } from '@/directives/permission/hasPermi'
import { createIdempotencyKey, getDeposit, getDeposits, getWithdrawal, getWithdrawals, actOnDeposit, actOnWithdrawal, type PaymentRecord } from '@/api/admin/payments'

type ActionName = 'review' | 'approve' | 'reject' | 'cancel' | 'manual-completion'
type Action = { name: ActionName; label: string; type: 'warning' | 'success' | 'danger' }
const route = useRoute()
const props = defineProps<{ kind?: 'deposits' | 'withdrawals' }>()
const kind = computed(() => props.kind || (route.path.includes('withdrawals') ? 'withdrawals' : 'deposits'))
const title = computed(() => kind.value === 'deposits' ? 'Deposits' : 'Withdrawals')
const loading = ref(false); const actionLoading = ref(false); const items = ref<PaymentRecord[]>([]); const total = ref(0); const detail = ref<PaymentRecord>(); const detailVisible = ref(false); const page = ref(1); const perPage = ref(15); let requestSeq = 0
const query = computed(() => ({ page: page.value, per_page: perPage.value }))
const safeDetail = computed(() => { if (!detail.value) return {}; const { id, reference_no, requested_amount, fee_amount, credited_amount, net_payout, currency, status, destination_method, masked_account, created_at } = detail.value; return { id, reference_no, requested_amount, fee_amount, credited_amount, net_payout, currency, status, destination_method, masked_account, created_at } })
const statusType = (status: string) => ['completed', 'approved'].includes(status) ? 'success' : ['rejected', 'failed', 'cancelled', 'expired'].includes(status) ? 'danger' : status === 'recovery_required' ? 'warning' : 'info'
const actionDefinitions = (record: PaymentRecord): Action[] => kind.value === 'deposits' ? [
  ...(record.status === 'under_review' && hasPermission(['deposits.review']) ? [{ name: 'review' as const, label: 'Review', type: 'warning' as const }] : []),
  ...(['awaiting_payment', 'under_review'].includes(record.status) && hasPermission(['deposits.approve']) ? [{ name: 'approve' as const, label: 'Approve', type: 'success' as const }] : []),
  ...(record.status === 'under_review' && hasPermission(['deposits.review']) ? [{ name: 'reject' as const, label: 'Reject', type: 'danger' as const }] : []),
  ...(record.status === 'awaiting_payment' && hasPermission(['deposits.review']) ? [{ name: 'cancel' as const, label: 'Cancel', type: 'danger' as const }] : [])
] : [
  ...(record.status === 'under_review' && hasPermission(['withdrawals.review']) ? [{ name: 'review' as const, label: 'Review', type: 'warning' as const }] : []),
  ...(record.status === 'under_review' && hasPermission(['withdrawals.approve']) ? [{ name: 'approve' as const, label: 'Approve', type: 'success' as const }] : []),
  ...(record.status === 'under_review' && hasPermission(['withdrawals.review']) ? [{ name: 'reject' as const, label: 'Reject', type: 'danger' as const }] : []),
  ...(['under_review', 'approved'].includes(record.status) && hasPermission(['withdrawals.review']) ? [{ name: 'cancel' as const, label: 'Cancel', type: 'danger' as const }] : []),
  ...(record.status === 'approved' && hasPermission(['withdrawals.complete_manual']) ? [{ name: 'manual-completion' as const, label: 'Manual Completion', type: 'danger' as const }] : [])
]
const visibleActions = computed(() => detail.value ? actionDefinitions(detail.value) : [])
const load = async () => { loading.value = true; const seq = ++requestSeq; try { const response = kind.value === 'deposits' ? await getDeposits(query.value) : await getWithdrawals(query.value); if (seq !== requestSeq) return; items.value = response.data || []; total.value = response.meta?.total || 0 } finally { if (seq === requestSeq) loading.value = false } }
const openDetail = async (row: PaymentRecord) => { detail.value = (await (kind.value === 'deposits' ? getDeposit(row.id) : getWithdrawal(row.id))).data; detailVisible.value = true }
const confirmAction = async (action: ActionName, label: string) => { if (!detail.value || actionLoading.value) return; const context = `${detail.value.reference_no} for ${detail.value.requested_amount} ${detail.value.currency}`; const message = action === 'manual-completion' ? `Manually complete ${context}? This will finalize the canonical withdrawal and debit the member wallet.` : `${label} ${context}?`; try { await ElMessageBox.confirm(message, action === 'manual-completion' ? 'Confirm Manual Completion' : 'Confirm financial action', { type: 'warning' }) } catch { return }; actionLoading.value = true; try { const data = action === 'manual-completion' ? { evidence: { source: 'tenant_admin_manual_completion' } } : {}; if (kind.value === 'deposits') await actOnDeposit(detail.value.id, action as 'review' | 'approve' | 'reject' | 'cancel', data, createIdempotencyKey()); else await actOnWithdrawal(detail.value.id, action, data, createIdempotencyKey()); detail.value = (await (kind.value === 'deposits' ? getDeposit(detail.value.id) : getWithdrawal(detail.value.id))).data; await load(); ElMessage.success(`${label} completed`) } finally { actionLoading.value = false } }
onMounted(load)
</script>
<style scoped>.payment-page{padding:16px}.page-header{display:flex;justify-content:space-between;align-items:center}.actions{display:flex;gap:8px;flex-wrap:wrap}</style>
