<template>
  <div class="members-container">
    <el-card>
      <el-form :model="query" inline>
        <el-form-item label="Search">
          <el-input
            v-model="query.search"
            placeholder="Username, nickname, email or phone"
            clearable
            maxlength="100"
            style="width: 240px"
            @clear="handleQuery"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="Status">
          <el-select v-model="query.status" placeholder="All" clearable style="width: 130px" @change="handleQuery">
            <el-option label="Active" value="active" />
            <el-option label="Inactive" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item label="Internal">
          <el-select v-model="internalFilter" placeholder="All" clearable style="width: 120px" @change="handleQuery">
            <el-option label="Yes" :value="true" />
            <el-option label="No" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item label="Created">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="to"
            start-placeholder="From"
            end-placeholder="To"
            style="width: 260px"
            @change="handleQuery"
          />
        </el-form-item>
        <el-form-item label="Sort">
          <el-select v-model="query.sort" placeholder="Created" style="width: 140px" @change="handleQuery">
            <el-option label="Username" value="username" />
            <el-option label="Status" value="status" />
            <el-option label="Created" value="created_at" />
            <el-option label="Updated" value="updated_at" />
          </el-select>
        </el-form-item>
        <el-form-item label="Order">
          <el-select v-model="query.direction" style="width: 110px" @change="handleQuery">
            <el-option label="Ascending" value="asc" />
            <el-option label="Descending" value="desc" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">Search</el-button>
          <el-button @click="resetQuery">Reset</el-button>
          <el-button @click="getList" :loading="loading">Refresh</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="list" border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="Username" min-width="140" />
        <el-table-column label="Nickname" min-width="120">
          <template #default="{ row }">
            <span>{{ row.nickname || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="Email" min-width="160">
          <template #default="{ row }">
            <span>{{ row.email_masked || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="Phone" min-width="140">
          <template #default="{ row }">
            <span>{{ row.phone_masked || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="Gender" width="110" prop="gender" />
        <el-table-column label="Locale" width="90">
          <template #default="{ row }">
            <span>{{ row.locale || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="Status" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Internal" width="90">
          <template #default="{ row }">
            <el-tag :type="row.is_internal ? 'warning' : 'info'" size="small">
              {{ row.is_internal ? 'Yes' : 'No' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="Created" width="160" />
        <el-table-column prop="updated_at" label="Updated" width="160" />
        <el-table-column label="Actions" width="100" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">Manage</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <span>No members match the current filters.</span>
        </template>
      </el-table>

      <Pagination
        :total="total"
        v-model:page="query.page"
        v-model:limit="query.per_page"
        @pagination="getList"
      />
    </el-card>

    <MemberDetail ref="detailRef" @updated="getList" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { getMemberList } from '@/api/admin/member'
import type { MemberListItem, MemberSortField, SortDirection } from '@/api/admin/member'
import Pagination from '@/components/Pagination/index.vue'
import MemberDetail from './components/MemberDetail.vue'

const loading = ref(false)
const list = ref<MemberListItem[]>([])
const total = ref(0)
const detailRef = ref()
let requestSeq = 0

const query = reactive({
  search: '',
  status: '' as '' | 'active' | 'inactive',
  sort: 'created_at' as MemberSortField,
  direction: 'desc' as SortDirection,
  page: 1,
  per_page: 15
})

const internalFilter = ref<boolean | ''>('')
const dateRange = ref<[string, string] | null>(null)

const getList = async () => {
  loading.value = true
  const seq = ++requestSeq
  try {
    const params: any = { page: query.page, per_page: query.per_page, sort: query.sort, direction: query.direction }
    if (query.search) params.search = query.search
    if (query.status) params.status = query.status
    if (internalFilter.value !== '') params.is_internal = internalFilter.value
    if (dateRange.value && dateRange.value[0]) params.created_from = dateRange.value[0]
    if (dateRange.value && dateRange.value[1]) params.created_to = dateRange.value[1]
    const res = (await getMemberList(params)) as any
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

const handleQuery = () => {
  query.page = 1
  getList()
}

const resetQuery = () => {
  query.search = ''
  query.status = ''
  query.sort = 'created_at'
  query.direction = 'desc'
  internalFilter.value = ''
  dateRange.value = null
  handleQuery()
}

const openDetail = (row: MemberListItem) => {
  detailRef.value?.open(row.id)
}

onMounted(() => getList())

onBeforeUnmount(() => {
  requestSeq = 0
  list.value = []
})
</script>

<style scoped>
.members-container .el-form-item {
  margin-bottom: 8px;
}
</style>