<template>
  <div class="member-audit-log">
    <el-form :model="query" inline size="small">
      <el-form-item label="Event">
        <el-select v-model="query.event" placeholder="All events" clearable style="width: 220px" @change="resetPage">
          <el-option label="Profile Updated" value="member.profile.updated" />
          <el-option label="Status Changed" value="member.status.changed" />
          <el-option label="Bank Created" value="member.bank.created" />
          <el-option label="Bank Updated" value="member.bank.updated" />
          <el-option label="Bank Status Changed" value="member.bank.status_changed" />
        </el-select>
      </el-form-item>
      <el-form-item label="Actor ID">
        <el-input-number
          v-model="query.actor_id"
          :min="1"
          :controls="false"
          placeholder="Actor"
          style="width: 120px"
          @change="resetPage"
        />
      </el-form-item>
      <el-form-item label="From">
        <el-date-picker
          v-model="query.created_from"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="Start date"
          style="width: 150px"
          @change="resetPage"
        />
      </el-form-item>
      <el-form-item label="To">
        <el-date-picker
          v-model="query.created_to"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="End date"
          style="width: 150px"
          @change="resetPage"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="resetPage">Apply</el-button>
        <el-button @click="resetFilters">Reset</el-button>
        <el-button @click="getList" :loading="loading">Refresh</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" border size="small">
      <el-table-column label="Event" width="180" prop="event" />
      <el-table-column label="Actor" min-width="140">
        <template #default="{ row }">
          <span>{{ row.actor?.name || '—' }}</span>
          <div class="muted">{{ row.actor?.email || '' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="Subject" width="120">
        <template #default="{ row }">
          <span class="muted">{{ row.subject?.type }} #{{ row.subject?.id }}</span>
        </template>
      </el-table-column>
      <el-table-column label="Changed Fields" min-width="180">
        <template #default="{ row }">
          <el-tag v-for="field in (row.changed_fields || [])" :key="field" size="small" class="field-tag">
            {{ field }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="Before → After" min-width="280">
        <template #default="{ row }">
          <div v-for="field in (row.changed_fields || [])" :key="field" class="diff-row">
            <span class="diff-field">{{ field }}:</span>
            <span class="diff-value">{{ renderValue(row.before?.[field]) }}</span>
            <span class="diff-arrow">→</span>
            <span class="diff-value">{{ renderValue(row.after?.[field]) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="Request ID" width="150">
        <template #default="{ row }">
          <span class="muted">{{ row.request_id || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="Timestamp" width="170" prop="created_at" />
      <template #empty>
        <span>No audit history for the selected filters.</span>
      </template>
    </el-table>

    <Pagination
      :total="total"
      v-model:page="query.page"
      v-model:limit="query.per_page"
      @pagination="getList"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, watch } from 'vue'
import { getMemberAuditList } from '@/api/admin/member'
import type { MemberAudit, MemberAuditEventValue } from '@/api/admin/member'
import Pagination from '@/components/Pagination/index.vue'

const props = defineProps<{ memberId: number | null }>()

const loading = ref(false)
const list = ref<MemberAudit[]>([])
const total = ref(0)
let requestSeq = 0

const query = reactive({
  event: undefined as MemberAuditEventValue | undefined,
  actor_id: undefined as number | undefined,
  created_from: '' as string,
  created_to: '' as string,
  page: 1,
  per_page: 10
})

const renderValue = (value: unknown): string => {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string') return value
  if (typeof value === 'boolean' || typeof value === 'number') return String(value)
  return 'Redacted'
}

const getList = async () => {
  if (props.memberId === null || props.memberId <= 0) {
    list.value = []
    total.value = 0
    return
  }
  if (loading.value) return
  const seq = ++requestSeq
  loading.value = true
  try {
    const params: any = { page: query.page, per_page: query.per_page }
    if (query.event) params.event = query.event
    if (query.actor_id) params.actor_id = query.actor_id
    if (query.created_from) params.created_from = query.created_from
    if (query.created_to) params.created_to = query.created_to
    const res = (await getMemberAuditList(props.memberId, params)) as any
    if (seq !== requestSeq) return
    list.value = res.data || []
    total.value = res.meta?.total || 0
  } catch {
    if (seq !== requestSeq) return
    list.value = []
    total.value = 0
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

const resetPage = () => {
  query.page = 1
  getList()
}

const resetFilters = () => {
  query.event = undefined
  query.actor_id = undefined
  query.created_from = ''
  query.created_to = ''
  resetPage()
}

watch(
  () => props.memberId,
  (id, oldId) => {
    if (id !== oldId) {
      requestSeq++
      loading.value = false
    }
    resetFilters()
    if (id === null) {
      list.value = []
      total.value = 0
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  requestSeq++
  list.value = []
  total.value = 0
})
</script>

<style scoped>
.member-audit-log .muted {
  color: #909399;
  font-size: 12px;
}
.member-audit-log .field-tag {
  margin-right: 4px;
  margin-bottom: 2px;
}
.member-audit-log .diff-row {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-bottom: 2px;
}
.member-audit-log .diff-field {
  font-weight: 600;
}
.member-audit-log .diff-arrow {
  color: #909399;
}
</style>