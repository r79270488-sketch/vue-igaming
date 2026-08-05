<template>
  <el-drawer
    v-model="drawerVisible"
    :title="member ? `Member #${member.id}` : 'Member'"
    size="900px"
    @close="handleClose"
  >
    <div v-loading="loading">
      <el-alert
        v-if="loadError"
        type="error"
        :closable="false"
        title="This member could not be loaded. It may have been removed."
      >
        <el-button v-if="memberIdValue !== null" link type="primary" @click="open(memberIdValue)"
          >Retry</el-button
        >
      </el-alert>
      <template v-else-if="member">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="Profile" name="profile">
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="Username">{{ member.username }}</el-descriptions-item>
              <el-descriptions-item label="Status">
                <el-tag :type="member.status === 'active' ? 'success' : 'danger'">{{
                  member.status
                }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="Nickname">{{
                member.nickname || '—'
              }}</el-descriptions-item>
              <el-descriptions-item label="Real Name">{{
                member.real_name || '—'
              }}</el-descriptions-item>
              <el-descriptions-item label="Email">{{ member.email || '—' }}</el-descriptions-item>
              <el-descriptions-item label="Phone">{{ member.phone || '—' }}</el-descriptions-item>
              <el-descriptions-item label="QQ">{{ member.qq || '—' }}</el-descriptions-item>
              <el-descriptions-item label="Line">{{ member.line || '—' }}</el-descriptions-item>
              <el-descriptions-item label="Facebook">{{
                member.facebook || '—'
              }}</el-descriptions-item>
              <el-descriptions-item label="Gender">{{ member.gender }}</el-descriptions-item>
              <el-descriptions-item label="Locale">{{ member.locale || '—' }}</el-descriptions-item>
              <el-descriptions-item label="Internal Account">
                <el-tag :type="member.is_internal ? 'warning' : 'info'" size="small">
                  {{ member.is_internal ? 'Yes' : 'No' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="Registration IP">{{
                member.registration_ip || '—'
              }}</el-descriptions-item>
              <el-descriptions-item label="Registration Area">{{
                member.registration_area || '—'
              }}</el-descriptions-item>
              <el-descriptions-item label="Registration Source">{{
                member.registration_source || '—'
              }}</el-descriptions-item>
              <el-descriptions-item label="Created">{{
                member.created_at || '—'
              }}</el-descriptions-item>
              <el-descriptions-item label="Updated">{{
                member.updated_at || '—'
              }}</el-descriptions-item>
            </el-descriptions>
            <div class="detail-actions">
              <el-button
                v-hasPermi="['members.update']"
                type="primary"
                size="small"
                @click="openProfileForm"
              >
                Edit Profile
              </el-button>
              <el-button
                v-hasPermi="['members.status.update']"
                size="small"
                @click="openStatusForm"
              >
                Change Status
              </el-button>
            </div>
          </el-tab-pane>

          <el-tab-pane v-if="canViewBanks" label="Banks" name="banks">
            <MemberBanks ref="banksRef" :member-id="memberIdValue" @changed="onBanksChanged" />
          </el-tab-pane>

          <el-tab-pane v-if="canViewWallet" label="Wallet" name="wallet">
            <MemberWallet ref="walletRef" :member-id="memberIdValue" @changed="onWalletChanged" />
          </el-tab-pane>

          <el-tab-pane v-if="canViewAudits" label="Audit History" name="audits">
            <MemberAuditLog :member-id="memberIdValue" />
          </el-tab-pane>
        </el-tabs>
      </template>
      <el-empty v-else description="Select a member to view details." />
    </div>

    <MemberForm ref="profileFormRef" @success="onProfileUpdated" @retry="loadMember" />
    <MemberStatusForm ref="statusFormRef" @success="onStatusUpdated" />
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { getMemberDetail } from '@/api/admin/member'
import type { MemberDetail } from '@/api/admin/member'
import { hasPermission } from '@/directives/permission/hasPermi'
import MemberBanks from './MemberBanks.vue'
import MemberWallet from './MemberWallet.vue'
import MemberAuditLog from './MemberAuditLog.vue'
import MemberForm from './MemberForm.vue'
import MemberStatusForm from './MemberStatusForm.vue'

const emit = defineEmits<{ updated: [] }>()

const drawerVisible = ref(false)
const loading = ref(false)
const loadError = ref(false)
const member = ref<MemberDetail | null>(null)
const activeTab = ref('profile')
const memberIdValue = ref<number | null>(null)
const profileFormRef = ref()
const statusFormRef = ref()
const banksRef = ref()
const walletRef = ref()
let requestSeq = 0

const canViewBanks = computed(() => hasPermission(['members.banks.view']))
const canViewWallet = computed(() => hasPermission(['wallets.view']))
const canViewAudits = computed(() => hasPermission(['members.audits.view']))

const invalidateRequests = () => {
  requestSeq++
}

const loadMember = async () => {
  if (memberIdValue.value === null) return
  const seq = ++requestSeq
  loading.value = true
  loadError.value = false
  try {
    const res = (await getMemberDetail(memberIdValue.value)) as any
    if (seq !== requestSeq) return
    member.value = res?.data ?? null
    if (member.value === null) loadError.value = true
  } catch (error: any) {
    if (seq !== requestSeq) return
    if (error?.response?.status === 404) {
      member.value = null
      loadError.value = true
      drawerVisible.value = false
    } else {
      loadError.value = true
    }
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

const open = (memberId: number) => {
  invalidateRequests()
  memberIdValue.value = memberId
  member.value = null
  loadError.value = false
  activeTab.value = 'profile'
  drawerVisible.value = true
  loadMember()
}

const resetState = () => {
  invalidateRequests()
  member.value = null
  memberIdValue.value = null
  loadError.value = false
  activeTab.value = 'profile'
}

const handleClose = () => {
  invalidateRequests()
  resetState()
  profileFormRef.value?.handleClose?.()
  statusFormRef.value?.handleClose?.()
  banksRef.value?.resetState?.()
  walletRef.value?.resetState?.()
}

const openProfileForm = () => {
  if (member.value) {
    profileFormRef.value?.open(member.value, loadError.value)
  }
}

const openStatusForm = () => {
  if (member.value) {
    statusFormRef.value?.open({
      id: member.value.id,
      username: member.value.username,
      status: member.value.status
    })
  }
}

const onProfileUpdated = async () => {
  emit('updated')
  await loadMember()
}

const onStatusUpdated = async () => {
  emit('updated')
  await loadMember()
}

const onBanksChanged = () => {
  emit('updated')
}

const onWalletChanged = () => {
  emit('updated')
}

onBeforeUnmount(() => {
  invalidateRequests()
})

defineExpose({ open })
</script>

<style scoped>
.detail-actions {
  margin-top: 16px;
  display: flex;
  gap: 8px;
}
</style>
