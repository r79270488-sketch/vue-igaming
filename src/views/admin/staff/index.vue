<template>
  <div class="staff-container">
    <el-card>
      <el-form :model="queryParams" inline>
        <el-form-item label="Search">
          <el-input v-model="queryParams.search" placeholder="Name or email" clearable @clear="handleQuery" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="Status">
          <el-select v-model="queryParams.status" placeholder="All" clearable @change="handleQuery" style="width: 120px">
            <el-option label="Active" value="active" />
            <el-option label="Inactive" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">Search</el-button>
          <el-button @click="resetQuery">Reset</el-button>
        </el-form-item>
      </el-form>

      <el-button v-hasPermi="['staff.create']" type="primary" @click="openCreate" style="margin-bottom: 16px">Create Staff</el-button>

      <el-table v-loading="loading" :data="list" border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="Name" />
        <el-table-column prop="email" label="Email" />
        <el-table-column prop="status" label="Status" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Roles" width="200">
          <template #default="{ row }">
            <el-tag v-for="r in (row.roles || [])" :key="r.id" size="small" style="margin-right: 4px">{{ r.display_name }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Actions" width="120">
          <template #default="{ row }">
            <el-button v-hasPermi="['staff.update']" link type="primary" @click="openEdit(row)">Edit</el-button>
          </template>
        </el-table-column>
      </el-table>

      <Pagination :total="total" v-model:page="queryParams.page" v-model:limit="queryParams.per_page" @pagination="getList" />
    </el-card>

    <StaffForm ref="staffFormRef" @success="getList" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getStaffList } from '@/api/admin/staff'
import type { StaffMember } from '@/api/admin'
import StaffForm from './StaffForm.vue'
import Pagination from '@/components/Pagination/index.vue'

const loading = ref(false)
const list = ref<StaffMember[]>([])
const total = ref(0)
const staffFormRef = ref()

const queryParams = reactive({
  page: 1,
  per_page: 15,
  search: '' as string,
  status: '' as string
})

const getList = async () => {
  loading.value = true
  try {
    const params: any = { page: queryParams.page, per_page: queryParams.per_page }
    if (queryParams.search) params.search = queryParams.search
    if (queryParams.status) params.status = queryParams.status
    const res = await getStaffList(params) as any
    list.value = res.data || []
    total.value = res.meta?.total || 0
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.page = 1
  getList()
}

const resetQuery = () => {
  queryParams.search = ''
  queryParams.status = ''
  handleQuery()
}

const openCreate = () => staffFormRef.value?.open('create')
const openEdit = (row: StaffMember) => staffFormRef.value?.open('edit', row)

onMounted(() => getList())
</script>
