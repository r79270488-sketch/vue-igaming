<template>
  <PlatformShell>
  <main class="tenant-detail" v-loading="loading">
    <header class="tenant-detail__header">
      <div>
        <el-button link @click="router.push('/platform/tenants')">Kembali ke tenant</el-button>
        <p class="tenant-detail__eyebrow">Platform Admin / Tenant</p>
        <div class="tenant-detail__title-row">
          <div>
            <h1>{{ management?.tenant.name || 'Tenant' }}</h1>
            <p class="tenant-detail__copy">
              {{ management?.tenant.slug || 'Memuat data tenant...' }}
              <span v-if="management">· ID {{ management.tenant.id }}</span>
            </p>
          </div>
          <el-tag
            v-if="management"
            :type="statusType(management.tenant.status)"
            effect="dark"
            >{{ platformStatusLabel(management.tenant.status) }}</el-tag
          >
        </div>
        <div v-if="management" class="tenant-detail__meta">
          <span>{{ primaryDomain || 'Domain belum ditetapkan' }}</span>
          <span>{{ management.tenant.default_currency }}</span>
          <span>{{ management.tenant.default_locale }}</span>
          <span>{{ management.tenant.timezone }}</span>
        </div>
      </div>
    </header>

    <el-alert
      v-if="errorMessage"
      :title="errorMessage"
      type="error"
      show-icon
      :closable="false"
      class="tenant-detail__alert"
    />

    <el-tabs v-if="management" v-model="activeTab" type="border-card" class="tenant-detail__tabs">
      <el-tab-pane label="Ringkasan" name="overview">
        <div class="summary-grid">
          <el-card class="metric-card">
            <span class="label">Domain Utama</span>
            <strong class="metric-value">{{ primaryDomain || 'Belum ditetapkan' }}</strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Mata Uang / Locale</span>
            <strong class="metric-value">
              {{ management.tenant.default_currency }} · {{ management.tenant.default_locale }}
            </strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Payment</span>
            <el-tag
              :type="
                readinessType(
                  management.payment.enabled ? 'ready' : management.payment.configuration_state
                )
              "
              >{{
                platformReadinessLabel(
                  management.payment.enabled ? 'ready' : management.payment.configuration_state
                )
              }}</el-tag
            >
          </el-card>
          <el-card class="metric-card">
            <span class="label">Gaming</span>
            <el-tag :type="readinessType(management.gaming.platform_connectivity)">
              {{ platformReadinessLabel(management.gaming.platform_connectivity) }}
            </el-tag>
          </el-card>
        </div>
        <el-card class="section-card"
          ><template #header>Ringkasan Integrasi</template
          ><el-descriptions :column="2" border
            ><el-descriptions-item label="Agent Dash">{{
              management.gaming.agent_code || 'Belum diprovision'
            }}</el-descriptions-item
            ><el-descriptions-item label="Katalog"
              >{{ formatNumber(management.gaming.catalog.providers) }} providers ·
              {{ formatNumber(management.gaming.catalog.games) }} games</el-descriptions-item
            ><el-descriptions-item label="Game tenant aktif">{{
              management.gaming.catalog.enabled_games
            }}</el-descriptions-item
            ><el-descriptions-item label="Sinkronisasi katalog terakhir">{{
              formatDateTime(management.gaming.catalog.last_sync)
            }}</el-descriptions-item></el-descriptions
          ></el-card
        >
      </el-tab-pane>

      <el-tab-pane label="Umum" name="general">
        <el-form v-if="generalForm" :model="generalForm" label-position="top" class="form-grid">
          <el-form-item label="Nama"><el-input v-model="generalForm.name" /></el-form-item>
          <el-form-item label="Slug"><el-input v-model="generalForm.slug" /></el-form-item>
          <el-form-item label="Status"
            ><el-select v-model="generalForm.status"
              ><el-option label="Aktif" value="active" /><el-option
                label="Ditangguhkan"
                value="suspended" /><el-option label="Nonaktif" value="inactive" /></el-select
          ></el-form-item>
          <el-form-item label="Mata Uang"
            ><el-input v-model="generalForm.default_currency" maxlength="3"
          /></el-form-item>
          <el-form-item label="Locale"
            ><el-input v-model="generalForm.default_locale" maxlength="2"
          /></el-form-item>
          <el-form-item label="Zona Waktu"
            ><el-input v-model="generalForm.timezone"
          /></el-form-item>
        </el-form>
        <el-button type="primary" :loading="savingGeneral" @click="saveGeneral"
          >Simpan pengaturan umum</el-button
        >
      </el-tab-pane>

      <el-tab-pane label="Domain" name="domains">
        <div class="tab-actions"
          ><el-button type="primary" @click="domainVisible = true">Tambah domain</el-button></div
        >
        <el-table :data="management.tenant.domains" row-key="id" border
          ><el-table-column prop="domain" label="Domain" min-width="250" /><el-table-column
            label="Utama"
            width="110"
            ><template #default="{ row }"
              ><el-tag v-if="row.is_primary" type="success">Utama</el-tag></template
            ></el-table-column
          ><el-table-column prop="status" label="Status" width="130" /><el-table-column
            label="Aksi"
            width="240"
            ><template #default="{ row }"
              ><el-button
                v-if="!row.is_primary && row.status === 'active'"
                link
                type="primary"
                @click="setPrimary(row.id)"
                >Jadikan utama</el-button
              ><el-button link @click="toggleDomain(row)">{{
                row.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'
              }}</el-button></template
            ></el-table-column
          ><template #empty><el-empty description="Belum ada domain." /></template
        ></el-table>
      </el-tab-pane>

      <el-tab-pane label="Akses Admin" name="admins">
        <div class="tab-actions"
          ><el-button type="primary" @click="adminVisible = true">Buat admin</el-button></div
        >
        <el-table :data="management.admins" row-key="id" border
          ><el-table-column prop="name" label="Nama" /><el-table-column
            prop="email"
            label="Email"
            min-width="230"
          /><el-table-column prop="role" label="Peran" /><el-table-column
            prop="status"
            label="Status"
          /><el-table-column
            prop="last_login_at"
            label="Login terakhir"
            min-width="180"
          /><el-table-column label="Aksi" width="220"
            ><template #default="{ row }"
              ><el-button link @click="openReset(row)">Reset password</el-button
              ><el-button link type="warning" @click="toggleAdmin(row)">{{
                row.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'
              }}</el-button></template
            ></el-table-column
          ></el-table
        >
      </el-tab-pane>

      <el-tab-pane label="Payment" name="payment">
        <el-card class="status-section">
          <div class="section-heading">
            <div>
              <span class="label">Provider Payment</span>
              <h2>{{ management.payment.provider }}</h2>
            </div>
            <el-tag :type="readinessType(management.payment.configuration_state)">
              {{ platformReadinessLabel(management.payment.configuration_state) }}
            </el-tag>
          </div>
          <el-descriptions :column="2" border
          ><el-descriptions-item label="Provider">{{
            management.payment.provider
          }}</el-descriptions-item
          ><el-descriptions-item label="Base URL">{{
            management.payment.base_url || 'Belum dikonfigurasi'
          }}</el-descriptions-item
          ><el-descriptions-item label="Konfigurasi">{{
            platformReadinessLabel(management.payment.configuration_state)
          }}</el-descriptions-item
          ><el-descriptions-item label="Aktif">{{
            management.payment.enabled ? 'Yes' : 'No'
          }}</el-descriptions-item
          ><el-descriptions-item label="Kredensial API">{{
            platformCredentialLabel(management.payment.api_credential)
          }}</el-descriptions-item
          ><el-descriptions-item label="Secret Webhook">{{
            platformCredentialLabel(management.payment.webhook_secret)
          }}</el-descriptions-item
           ><el-descriptions-item label="Callback URL" :span="2">{{
             management.payment.callback_url || 'Belum dikonfigurasi'
           }}</el-descriptions-item
           ><el-descriptions-item label="Channels" :span="2">{{
             management.payment.channels.length
           }}</el-descriptions-item></el-descriptions
         >
        </el-card>
        <h3>Channel terkonfigurasi</h3
        ><el-table :data="management.payment.channels" border
          ><el-table-column prop="display_name" label="Channel" /><el-table-column
            prop="code"
            label="Kode" /><el-table-column prop="status" label="Status" /><el-table-column
            prop="config_status"
            label="Konfigurasi" /><el-table-column label="Deposit / withdrawal"
            ><template #default="{ row }"
              >{{ row.deposit_enabled ? 'Deposit' : '' }}
              {{ row.withdrawal_enabled ? 'Withdrawal' : '' }}</template
             ></el-table-column><el-table-column label="Aksi" width="110"><template #default="{ row }"><el-button link type="primary" @click="togglePaymentChannel(row)">{{ row.status === 'active' ? 'Disable' : 'Enable' }}</el-button></template></el-table-column
           ><template #empty
             ><div class="compact-empty">Belum ada channel payment.</div></template
          ></el-table>
        <el-alert
          v-if="management.payment.channels.length"
          title="Kredensial hanya dapat ditulis dan tidak pernah ditampilkan setelah disimpan."
          type="info"
          :closable="false"
          class="section-alert"
        />
         <el-form
           :model="paymentForm"
          label-position="top"
          class="form-grid"
          ><el-form-item label="Channel"
            ><el-select v-model="paymentForm.channel_id"
              ><el-option
                v-for="channel in management.payment.channels"
                :key="channel.id"
                :label="channel.display_name"
                 :value="channel.id" /><el-option v-if="!management.payment.channels.length" label="QRIS" value="QRIS" /><el-option v-if="!management.payment.channels.length" label="DANA" value="DANA" /></el-select></el-form-item
           ><el-form-item label="Callback Alias"
             ><el-input v-model="paymentForm.callback_alias" /><small v-if="paymentForm.callback_alias" class="callback-url">https://demo.saktiplay.it.com/api/v1/payment-callbacks/{{ paymentForm.callback_alias }}</small></el-form-item
          ><el-form-item label="API key OwnPay"
            ><el-input v-model="paymentForm.api_key" type="password" show-password /></el-form-item
          ><el-form-item label="Secret webhook OwnPay"
            ><el-input
              v-model="paymentForm.webhook_secret"
              type="password"
              show-password /></el-form-item
          ><el-form-item label="Gateway"
            ><el-input v-model="paymentForm.gateway" disabled /></el-form-item
        ></el-form>
         <el-button
           type="primary"
          :loading="savingPayment"
          @click="savePayment"
          >Simpan kredensial provider</el-button
        >
      </el-tab-pane>

      <el-tab-pane label="Gaming" name="gaming">
        <div class="status-grid">
          <el-card class="metric-card">
            <span class="label">Platform Connection</span>
            <el-tag :type="readinessType(management.gaming.platform_connectivity)">
              {{ platformReadinessLabel(management.gaming.platform_connectivity) }}
            </el-tag>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Provisioning</span>
            <el-tag :type="readinessType(management.gaming.provisioning_status)">
              {{ platformReadinessLabel(management.gaming.provisioning_status) }}
            </el-tag>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Agent Status</span>
            <el-tag :type="statusType(management.gaming.agent_status)">
              {{ platformStatusLabel(management.gaming.agent_status) }}
            </el-tag>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Merchant Credential</span>
            <el-tag :type="readinessType(management.gaming.credential_state)">
              {{ platformCredentialLabel(management.gaming.credential_state) }}
            </el-tag>
          </el-card>
        </div>
        <el-card class="status-section">
          <el-descriptions :column="2" border
          ><el-descriptions-item label="Aggregator">{{
            management.gaming.aggregator
          }}</el-descriptions-item
          ><el-descriptions-item label="Koneksi Platform">{{
            platformReadinessLabel(management.gaming.platform_connectivity)
          }}</el-descriptions-item
          ><el-descriptions-item label="Provisioning">{{
            platformReadinessLabel(management.gaming.provisioning_status)
          }}</el-descriptions-item
          ><el-descriptions-item label="Agent Code">{{
            management.gaming.agent_code || 'Belum diprovision'
          }}</el-descriptions-item
          ><el-descriptions-item label="Status Agent">{{
            platformStatusLabel(management.gaming.agent_status)
          }}</el-descriptions-item
          ><el-descriptions-item label="Kredensial Merchant">{{
            platformCredentialLabel(management.gaming.credential_state)
          }}</el-descriptions-item
          ><el-descriptions-item label="Versi kredensial">{{
            management.gaming.credential_version || 'Belum tersedia'
          }}</el-descriptions-item
          ><el-descriptions-item label="Percobaan terakhir" :title="management.gaming.last_provisioning_attempt || ''">{{
            formatDateTime(management.gaming.last_provisioning_attempt)
          }}</el-descriptions-item
          ><el-descriptions-item
            v-if="management.gaming.last_error"
            label="Error terakhir"
            :span="2"
            >{{ management.gaming.last_error }}</el-descriptions-item
           ></el-descriptions
         >
        </el-card>
         <div class="tab-actions gaming-actions"
          ><el-button
            :loading="gamingAction === 'provisioning'"
            :disabled="gamingAction !== null"
            @click="recoverProvisioning"
            >Coba provisioning</el-button
          ><el-button
            :loading="gamingAction === 'status'"
            :disabled="gamingAction !== null"
            @click="checkGamingStatus"
            >Periksa status Agent</el-button
          ><el-button
            type="primary"
            :loading="gamingAction === 'catalog'"
            :disabled="gamingAction !== null"
            @click="syncCatalog"
            >Sinkronkan katalog</el-button></div
        >
      </el-tab-pane>

      <el-tab-pane label="Katalog" name="catalog">
        <div class="summary-grid">
          <el-card class="metric-card">
            <span class="label">Providers</span>
            <strong class="metric-number">{{ formatNumber(management.gaming.catalog.providers) }}</strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Games</span>
            <strong class="metric-number">{{ formatNumber(management.gaming.catalog.games) }}</strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Tenant Projection</span>
            <strong class="metric-number">{{ formatNumber(management.gaming.catalog.tenant_games) }}</strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Enabled</span>
            <strong class="metric-number">{{ formatNumber(management.gaming.catalog.enabled_games) }}</strong>
          </el-card>
        </div>
        <el-alert
          title="Sinkronisasi katalog hanya membaca data dan tidak mengaktifkan game otomatis."
          type="info"
          :closable="false"
        />
      </el-tab-pane>

      <el-tab-pane label="Kesehatan / Audit" name="health">
        <div class="summary-grid health-grid">
          <el-card class="metric-card">
            <span class="label">Tenant aktif</span>
            <strong class="metric-value">{{ management.health.tenant_active ? 'Ya' : 'Tidak' }}</strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Domain aktif</span>
            <strong class="metric-number">{{ management.health.active_domains }}</strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Job gagal</span>
            <strong class="metric-number">{{ management.health.failed_jobs ?? '–' }}</strong>
          </el-card>
          <el-card class="metric-card">
            <span class="label">Job pending</span>
            <strong class="metric-number">{{ management.health.pending_jobs ?? '–' }}</strong>
          </el-card>
        </div>
        <h3>Aksi platform terbaru</h3
         ><el-table :data="management.audit" border
           ><el-table-column label="Waktu" min-width="180"
             ><template #default="{ row }"
               ><span :title="row.created_at || ''">{{ formatDateTime(row.created_at) }}</span></template
             ></el-table-column
           ><el-table-column
            prop="action"
             label="Aksi"
             min-width="260" /><el-table-column
             prop="subject_type"
             label="Subjek" /><el-table-column prop="subject_id" label="ID" /><template #empty
            ><el-empty description="Belum ada aksi platform." /></template
        ></el-table>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="domainVisible" title="Tambah domain" width="460px"
      ><el-form :model="domainForm" label-position="top"
        ><el-form-item label="Domain"
          ><el-input v-model="domainForm.domain" placeholder="tenant.example.com" /></el-form-item
        ><el-checkbox v-model="domainForm.is_primary">Set as primary</el-checkbox></el-form
      ><template #footer
        ><el-button @click="domainVisible = false">Batal</el-button
        ><el-button type="primary" @click="addDomain">Tambah</el-button></template
      ></el-dialog
    >
    <el-dialog v-model="adminVisible" title="Buat admin tenant" width="460px"
      ><el-form :model="adminForm" label-position="top"
        ><el-form-item label="Nama"><el-input v-model="adminForm.name" /></el-form-item
        ><el-form-item label="Email"><el-input v-model="adminForm.email" /></el-form-item
        ><el-form-item label="Password"
          ><el-input
            v-model="adminForm.password"
            type="password"
            show-password /></el-form-item></el-form
      ><template #footer
        ><el-button @click="adminVisible = false">Batal</el-button
        ><el-button type="primary" @click="addAdmin">Buat</el-button></template
      ></el-dialog
    >
    <el-dialog v-model="resetVisible" title="Reset password admin tenant" width="460px"
      ><el-form :model="resetForm" label-position="top"
        ><el-form-item label="New password"
          ><el-input
            v-model="resetForm.password"
            type="password"
            show-password /></el-form-item></el-form
      ><template #footer
        ><el-button @click="resetVisible = false">Batal</el-button
        ><el-button type="primary" @click="resetAdmin">Reset password</el-button></template
      ></el-dialog
    >
  </main>
  </PlatformShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  checkPlatformGamingStatus,
  configurePlatformPayment,
  createPlatformTenantAdmin,
  createPlatformTenantDomain,
  getPlatformTenantManagement,
  recoverPlatformGamingProvisioning,
  syncPlatformGamingCatalog,
  togglePlatformPaymentChannel,
  updatePlatformTenant,
  updatePlatformTenantAdmin,
  updatePlatformTenantDomain
} from '@/api/platform/tenants'
import type {
  PlatformTenantAdmin,
  PlatformTenantDomain,
  PlatformTenantManagement
} from '@/api/platform/types'
import {
  platformCredentialLabel,
  platformReadinessLabel,
  platformStatusLabel
} from './platformTenantLabels'
import PlatformShell from './PlatformShell.vue'

const route = useRoute()
const router = useRouter()
const tenantId = Number(route.params.id)
const management = ref<PlatformTenantManagement | null>(null)
const loading = ref(false)
const errorMessage = ref('')
const activeTab = ref('overview')
const savingGeneral = ref(false)
const savingPayment = ref(false)
const gamingAction = ref<'provisioning' | 'status' | 'catalog' | null>(null)
const domainVisible = ref(false)
const adminVisible = ref(false)
const resetVisible = ref(false)
const resetTarget = ref<PlatformTenantAdmin | null>(null)
const generalForm = reactive({
  name: '',
  slug: '',
  status: '',
  default_currency: '',
  default_locale: '',
  timezone: ''
})
const domainForm = reactive({ domain: '', is_primary: false })
const adminForm = reactive({ name: '', email: '', password: '' })
const resetForm = reactive({ password: '' })
const paymentForm = reactive({
  channel_id: '',
  callback_alias: '',
  api_key: '',
  webhook_secret: '',
  gateway: 'gspay' as const
})

const primaryDomain = computed(
  () => management.value?.tenant.domains.find((domain) => domain.is_primary)?.domain
)
const readinessType = (value?: string) =>
  ['completed', 'configured', 'ready', 'connected', 'active'].includes(value || '')
    ? 'success'
    : ['error', 'failed', 'recovery_required'].includes(value || '')
      ? 'danger'
      : 'warning'
const statusType = (value?: string) => (value === 'active' ? 'success' : 'warning')
const formatNumber = (value: number) => new Intl.NumberFormat('id-ID').format(value)
const formatDateTime = (value: string | null) => {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date)
}

const load = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    management.value = (await getPlatformTenantManagement(tenantId)).data
    Object.assign(generalForm, management.value.tenant)
     paymentForm.channel_id = management.value.payment.channels[0]?.id || 'QRIS'
     paymentForm.callback_alias = management.value.payment.callback_alias || `tenant-${tenantId}-ownpay`
  } catch {
    errorMessage.value = 'Unable to load tenant management data.'
  } finally {
    loading.value = false
  }
}

const saveGeneral = async () => {
  savingGeneral.value = true
  try {
    await updatePlatformTenant(tenantId, { ...generalForm })
    await load()
    ElMessage.success('Tenant settings saved')
  } finally {
    savingGeneral.value = false
  }
}
const addDomain = async () => {
  await createPlatformTenantDomain(tenantId, { ...domainForm })
  domainVisible.value = false
  Object.assign(domainForm, { domain: '', is_primary: false })
  await load()
  ElMessage.success('Domain added')
}
const setPrimary = async (id: number) => {
  await updatePlatformTenantDomain(tenantId, id, { is_primary: true })
  await load()
}
const toggleDomain = async (domain: PlatformTenantDomain) => {
  await updatePlatformTenantDomain(tenantId, domain.id, {
    status: domain.status === 'active' ? 'inactive' : 'active'
  })
  await load()
}
const addAdmin = async () => {
  await createPlatformTenantAdmin(tenantId, { ...adminForm })
  adminVisible.value = false
  Object.assign(adminForm, { name: '', email: '', password: '' })
  await load()
  ElMessage.success('Tenant admin created')
}
const toggleAdmin = async (admin: PlatformTenantAdmin) => {
  await updatePlatformTenantAdmin(tenantId, admin.id, {
    status: admin.status === 'active' ? 'inactive' : 'active'
  })
  await load()
}
const openReset = (admin: PlatformTenantAdmin) => {
  resetTarget.value = admin
  resetVisible.value = true
}
const resetAdmin = async () => {
  if (!resetTarget.value) return
  await updatePlatformTenantAdmin(tenantId, resetTarget.value.id, { password: resetForm.password })
  resetVisible.value = false
  resetForm.password = ''
  await load()
  ElMessage.success('Password reset')
}
const togglePaymentChannel = async (channel: { id: string; status: string }) => {
  await togglePlatformPaymentChannel(tenantId, channel.id, channel.status !== 'active')
  await load()
  ElMessage.success('Payment channel status updated')
}
const savePayment = async () => {
  savingPayment.value = true
  try {
    await configurePlatformPayment(tenantId, {
      channel_id: paymentForm.channel_id,
      provider_code: 'ownpay',
      credential_key_version: 'v1',
      callback_alias: paymentForm.callback_alias,
      credentials: {
        api_key: paymentForm.api_key,
        gateway: paymentForm.gateway,
        webhook_secret: paymentForm.webhook_secret
      }
    })
    paymentForm.api_key = ''
    paymentForm.webhook_secret = ''
    await load()
    ElMessage.success('Payment credentials saved')
  } finally {
    savingPayment.value = false
  }
}
const recoverProvisioning = async () => {
  gamingAction.value = 'provisioning'
  try {
    await recoverPlatformGamingProvisioning(tenantId)
    await load()
    ElMessage.success('Provisioning retry queued')
  } finally {
    gamingAction.value = null
  }
}
const checkGamingStatus = async () => {
  gamingAction.value = 'status'
  try {
    await checkPlatformGamingStatus(tenantId)
    await load()
    ElMessage.success('Status Agent diperbarui')
  } finally {
    gamingAction.value = null
  }
}
const syncCatalog = async () => {
  gamingAction.value = 'catalog'
  try {
    await syncPlatformGamingCatalog(tenantId)
    await load()
    ElMessage.success('Sinkronisasi katalog selesai')
  } finally {
    gamingAction.value = null
  }
}

onMounted(load)
</script>

<style scoped>
.tenant-detail {
  min-height: 100%;
  padding: 24px;
  background: #f4f7fb;
}
.tenant-detail__header,
.tenant-detail__tabs,
.tenant-detail__alert {
  max-width: 1360px;
  margin-left: auto;
  margin-right: auto;
}
.tenant-detail__header {
  margin-bottom: 24px;
}
.tenant-detail__eyebrow {
  margin: 12px 0 6px;
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
h1 {
  margin: 0;
  color: #172033;
  font-size: 32px;
}
.tenant-detail__copy {
  margin: 8px 0 0;
  color: #667085;
}
.tenant-detail__title-row,
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.tenant-detail__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 14px;
  color: #667085;
  font-size: 13px;
}
.tenant-detail__meta span:not(:last-child)::after {
  margin-left: 16px;
  color: #c5ccd8;
  content: '·';
}
.tenant-detail__tabs :deep(.el-tabs__header) {
  margin-bottom: 20px;
}
.tenant-detail__tabs :deep(.el-tabs__item) {
  padding: 0 18px;
}
.summary-grid,
.status-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 18px;
}
.metric-card :deep(.el-card__body) {
  display: flex;
  min-height: 76px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 10px;
  padding: 16px;
}
.metric-value {
  color: #172033;
  font-size: 16px;
  line-height: 1.4;
}
.metric-number {
  color: #172033;
  font-size: 28px;
  line-height: 1;
}
.label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  text-transform: uppercase;
}
.section-card,
.section-alert,
.status-section,
h3 {
  margin-top: 18px;
}
.status-section :deep(.el-card__body) {
  padding: 18px;
}
.section-heading {
  margin-bottom: 16px;
}
.section-heading h2 {
  margin: 4px 0 0;
  color: #172033;
  font-size: 22px;
}
.compact-empty {
  padding: 20px;
  color: var(--el-text-color-secondary);
  text-align: center;
}
.gaming-actions {
  margin-top: 18px;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 18px;
  max-width: 800px;
}
.tab-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}
@media (max-width: 800px) {
  .tenant-detail {
    padding: 18px 12px;
  }
  .summary-grid,
  .status-grid,
  .form-grid {
    grid-template-columns: 1fr;
  }
  .tenant-detail__header,
  .tenant-detail__title-row,
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
