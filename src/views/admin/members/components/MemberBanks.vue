<template>
  <div class="member-banks">
    <div class="bank-toolbar">
      <el-button
        v-hasPermi="['members.banks.create']"
        type="primary"
        size="small"
        @click="openCreate"
      >
        Add Bank
      </el-button>
      <el-button size="small" @click="getList" :loading="loading">Refresh</el-button>
    </div>

    <el-table v-loading="loading" :data="list" border size="small">
      <el-table-column prop="bank_code" label="Bank Code" width="100" />
      <el-table-column prop="bank_name" label="Bank Name" min-width="140" />
      <el-table-column prop="account_number_masked" label="Account No." width="140" />
      <el-table-column prop="account_holder_name_masked" label="Holder" min-width="120" />
      <el-table-column label="Phone" width="130">
        <template #default="{ row }">
          <span>{{ row.registered_phone_masked || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="Status" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">
            {{ row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="Created" width="160" />
      <el-table-column label="Actions" width="80">
        <template #default="{ row }">
          <el-button
            v-hasPermi="['members.banks.update']"
            link
            type="primary"
            size="small"
            @click="openEdit(row)"
          >
            Edit
          </el-button>
        </template>
      </el-table-column>
      <template #empty>
        <span>No bank accounts on record.</span>
      </template>
    </el-table>

    <Pagination
      :total="total"
      v-model:page="query.page"
      v-model:limit="query.per_page"
      @pagination="getList"
    />

    <MemberBankForm ref="bankFormRef" @success="onBankSaved" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, watch } from 'vue'
import { getMemberBankList } from '@/api/admin/member'
import type { MemberBank } from '@/api/admin/member'
import MemberBankForm from './MemberBankForm.vue'
import Pagination from '@/components/Pagination/index.vue'

const props = defineProps<{ memberId: number | null }>()

const loading = ref(false)
const list = ref<MemberBank[]>([])
const total = ref(0)
const bankFormRef = ref()
let requestSeq = 0

const query = reactive({ page: 1, per_page: 10 })

const invalidateRequests = () => {
  requestSeq++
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
    const res = (await getMemberBankList(props.memberId, { page: query.page, per_page: query.per_page })) as any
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

const openCreate = () => {
  if (props.memberId === null) return
  bankFormRef.value?.openCreate(props.memberId)
}

const openEdit = (bank: MemberBank) => {
  if (props.memberId === null) return
  bankFormRef.value?.openEdit(props.memberId, bank)
}

const onBankSaved = () => {
  getList()
  emit('changed')
}

const emit = defineEmits<{ changed: [] }>()

const resetState = () => {
  invalidateRequests()
  bankFormRef.value?.handleClose?.()
  list.value = []
  total.value = 0
}

watch(
  () => props.memberId,
  (id, oldId) => {
    if (id !== oldId) {
      invalidateRequests()
      loading.value = false
      bankFormRef.value?.handleClose?.()
    }
    query.page = 1
    if (id !== null) {
      getList()
    } else {
      list.value = []
      total.value = 0
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  invalidateRequests()
  list.value = []
  total.value = 0
})

defineExpose({ resetState })
</script>

<style scoped>
.member-banks .bank-toolbar {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
}
</style>