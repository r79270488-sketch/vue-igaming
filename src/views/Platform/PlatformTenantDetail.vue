<template>
  <main class="tenant-detail" v-loading="loading">
    <header class="tenant-detail__header">
      <div>
        <el-button link @click="router.push('/platform/tenants')">Back to tenants</el-button>
        <p class="tenant-detail__eyebrow">Platform Admin / Tenant</p>
        <h1>{{ management?.tenant.name || 'Tenant' }}</h1>
        <p class="tenant-detail__copy">{{
          management?.tenant.slug || 'Loading tenant management data...'
        }}</p>
      </div>
      <el-tag
        v-if="management"
        :type="management.tenant.status === 'active' ? 'success' : 'warning'"
        >{{ management.tenant.status }}</el-tag
      >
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
      <el-tab-pane label="Overview" name="overview">
        <div class="summary-grid">
          <el-card
            ><span class="label">Primary domain</span
            ><strong>{{ primaryDomain || 'Not assigned' }}</strong></el-card
          >
          <el-card
            ><span class="label">Currency / locale</span
            ><strong
              >{{ management.tenant.default_currency }} /
              {{ management.tenant.default_locale }}</strong
            ></el-card
          >
          <el-card
            ><span class="label">Payment</span
            ><el-tag
              :type="
                readinessType(
                  management.payment.enabled ? 'ready' : management.payment.configuration_state
                )
              "
              >{{
                labelize(
                  management.payment.enabled ? 'ready' : management.payment.configuration_state
                )
              }}</el-tag
            ></el-card
          >
          <el-card
            ><span class="label">Gaming</span
            ><el-tag :type="readinessType(management.gaming.provisioning_status)">{{
              labelize(management.gaming.provisioning_status)
            }}</el-tag></el-card
          >
        </div>
        <el-card class="section-card"
          ><template #header>Integration snapshot</template
          ><el-descriptions :column="2" border
            ><el-descriptions-item label="Dash Agent">{{
              management.gaming.agent_code || 'Not provisioned'
            }}</el-descriptions-item
            ><el-descriptions-item label="Catalog"
              >{{ management.gaming.catalog.providers }} providers /
              {{ management.gaming.catalog.games }} games</el-descriptions-item
            ><el-descriptions-item label="Enabled tenant games">{{
              management.gaming.catalog.enabled_games
            }}</el-descriptions-item
            ><el-descriptions-item label="Last catalog sync">{{
              management.gaming.catalog.last_sync || 'Not available'
            }}</el-descriptions-item></el-descriptions
          ></el-card
        >
      </el-tab-pane>

      <el-tab-pane label="General" name="general">
        <el-form v-if="generalForm" :model="generalForm" label-position="top" class="form-grid">
          <el-form-item label="Name"><el-input v-model="generalForm.name" /></el-form-item>
          <el-form-item label="Slug"><el-input v-model="generalForm.slug" /></el-form-item>
          <el-form-item label="Status"
            ><el-select v-model="generalForm.status"
              ><el-option label="Active" value="active" /><el-option
                label="Suspended"
                value="suspended" /><el-option label="Inactive" value="inactive" /></el-select
          ></el-form-item>
          <el-form-item label="Default currency"
            ><el-input v-model="generalForm.default_currency" maxlength="3"
          /></el-form-item>
          <el-form-item label="Default locale"
            ><el-input v-model="generalForm.default_locale" maxlength="2"
          /></el-form-item>
          <el-form-item label="Timezone"><el-input v-model="generalForm.timezone" /></el-form-item>
        </el-form>
        <el-button type="primary" :loading="savingGeneral" @click="saveGeneral"
          >Save general settings</el-button
        >
      </el-tab-pane>

      <el-tab-pane label="Domains" name="domains">
        <div class="tab-actions"
          ><el-button type="primary" @click="domainVisible = true">Add domain</el-button></div
        >
        <el-table :data="management.tenant.domains" row-key="id" border
          ><el-table-column prop="domain" label="Domain" min-width="250" /><el-table-column
            label="Primary"
            width="110"
            ><template #default="{ row }"
              ><el-tag v-if="row.is_primary" type="success">Primary</el-tag></template
            ></el-table-column
          ><el-table-column prop="status" label="Status" width="130" /><el-table-column
            label="Actions"
            width="240"
            ><template #default="{ row }"
              ><el-button
                v-if="!row.is_primary && row.status === 'active'"
                link
                type="primary"
                @click="setPrimary(row.id)"
                >Set primary</el-button
              ><el-button link @click="toggleDomain(row)">{{
                row.status === 'active' ? 'Deactivate' : 'Activate'
              }}</el-button></template
            ></el-table-column
          ><template #empty><el-empty description="No domains configured." /></template
        ></el-table>
      </el-tab-pane>

      <el-tab-pane label="Admin Access" name="admins">
        <div class="tab-actions"
          ><el-button type="primary" @click="adminVisible = true">Create admin</el-button></div
        >
        <el-table :data="management.admins" row-key="id" border
          ><el-table-column prop="name" label="Name" /><el-table-column
            prop="email"
            label="Email"
            min-width="230"
          /><el-table-column prop="role" label="Role" /><el-table-column
            prop="status"
            label="Status"
          /><el-table-column
            prop="last_login_at"
            label="Last login"
            min-width="180"
          /><el-table-column label="Actions" width="220"
            ><template #default="{ row }"
              ><el-button link @click="openReset(row)">Reset password</el-button
              ><el-button link type="warning" @click="toggleAdmin(row)">{{
                row.status === 'active' ? 'Disable' : 'Enable'
              }}</el-button></template
            ></el-table-column
          ></el-table
        >
      </el-tab-pane>

      <el-tab-pane label="Payment Integration" name="payment">
        <el-descriptions :column="2" border
          ><el-descriptions-item label="Provider">{{
            management.payment.provider
          }}</el-descriptions-item
          ><el-descriptions-item label="Base URL">{{
            management.payment.base_url || 'Not configured'
          }}</el-descriptions-item
          ><el-descriptions-item label="Configuration">{{
            labelize(management.payment.configuration_state)
          }}</el-descriptions-item
          ><el-descriptions-item label="Enabled">{{
            management.payment.enabled ? 'Yes' : 'No'
          }}</el-descriptions-item
          ><el-descriptions-item label="API credential">{{
            management.payment.api_credential
          }}</el-descriptions-item
          ><el-descriptions-item label="Webhook secret">{{
            management.payment.webhook_secret
          }}</el-descriptions-item
          ><el-descriptions-item label="Callback URL" :span="2">{{
            management.payment.callback_url || 'Not configured'
          }}</el-descriptions-item></el-descriptions
        >
        <h3>Configured channels</h3
        ><el-table :data="management.payment.channels" border
          ><el-table-column prop="display_name" label="Channel" /><el-table-column
            prop="code"
            label="Code" /><el-table-column prop="status" label="Status" /><el-table-column
            prop="config_status"
            label="Configuration" /><el-table-column label="Deposit / withdrawal"
            ><template #default="{ row }"
              >{{ row.deposit_enabled ? 'Deposit' : '' }}
              {{ row.withdrawal_enabled ? 'Withdrawal' : '' }}</template
            ></el-table-column
          ><template #empty
            ><el-empty description="No tenant payment channels configured." /></template
        ></el-table>
        <el-alert
          v-if="management.payment.channels.length"
          title="Credential fields are write-only and are never returned after save."
          type="info"
          :closable="false"
          class="section-alert"
        />
        <el-form
          v-if="management.payment.channels.length"
          :model="paymentForm"
          label-position="top"
          class="form-grid"
          ><el-form-item label="Channel"
            ><el-select v-model="paymentForm.channel_id"
              ><el-option
                v-for="channel in management.payment.channels"
                :key="channel.id"
                :label="channel.display_name"
                :value="channel.id" /></el-select></el-form-item
          ><el-form-item label="Callback alias"
            ><el-input v-model="paymentForm.callback_alias" /></el-form-item
          ><el-form-item label="OwnPay API key"
            ><el-input v-model="paymentForm.api_key" type="password" show-password /></el-form-item
          ><el-form-item label="OwnPay webhook secret"
            ><el-input
              v-model="paymentForm.webhook_secret"
              type="password"
              show-password /></el-form-item
          ><el-form-item label="Gateway"
            ><el-input v-model="paymentForm.gateway" disabled /></el-form-item
        ></el-form>
        <el-button
          v-if="management.payment.channels.length"
          type="primary"
          :loading="savingPayment"
          @click="savePayment"
          >Save provider credentials</el-button
        >
      </el-tab-pane>

      <el-tab-pane label="Gaming Integration" name="gaming">
        <el-descriptions :column="2" border
          ><el-descriptions-item label="Aggregator">{{
            management.gaming.aggregator
          }}</el-descriptions-item
          ><el-descriptions-item label="Connectivity">{{
            labelize(management.gaming.platform_connectivity)
          }}</el-descriptions-item
          ><el-descriptions-item label="Provisioning">{{
            labelize(management.gaming.provisioning_status)
          }}</el-descriptions-item
          ><el-descriptions-item label="Agent code">{{
            management.gaming.agent_code || 'Not provisioned'
          }}</el-descriptions-item
          ><el-descriptions-item label="Agent status">{{
            management.gaming.agent_status
          }}</el-descriptions-item
          ><el-descriptions-item label="Merchant credential">{{
            management.gaming.credential_state === 'configured' ? 'Configured' : 'Missing'
          }}</el-descriptions-item
          ><el-descriptions-item label="Credential version">{{
            management.gaming.credential_version || 'Not available'
          }}</el-descriptions-item
          ><el-descriptions-item label="Last attempt">{{
            management.gaming.last_provisioning_attempt || 'Not available'
          }}</el-descriptions-item
          ><el-descriptions-item v-if="management.gaming.last_error" label="Last error" :span="2">{{
            management.gaming.last_error
          }}</el-descriptions-item></el-descriptions
        >
        <div class="tab-actions"
          ><el-button @click="recoverProvisioning">Retry provisioning</el-button
          ><el-button @click="checkGamingStatus">Check Agent status</el-button
          ><el-button @click="syncCatalog">Sync catalog</el-button></div
        >
      </el-tab-pane>

      <el-tab-pane label="Catalog" name="catalog">
        <div class="summary-grid"
          ><el-card
            ><span class="label">Providers</span
            ><strong>{{ management.gaming.catalog.providers }}</strong></el-card
          ><el-card
            ><span class="label">Games</span
            ><strong>{{ management.gaming.catalog.games }}</strong></el-card
          ><el-card
            ><span class="label">Tenant projection</span
            ><strong>{{ management.gaming.catalog.tenant_games }}</strong></el-card
          ><el-card
            ><span class="label">Enabled</span
            ><strong>{{ management.gaming.catalog.enabled_games }}</strong></el-card
          ></div
        >
        <el-alert
          title="Catalog sync is read-only from this console and does not enable games automatically."
          type="info"
          :closable="false"
        />
      </el-tab-pane>

      <el-tab-pane label="Health / Audit" name="health">
        <el-descriptions :column="2" border
          ><el-descriptions-item label="Tenant active">{{
            management.health.tenant_active ? 'Yes' : 'No'
          }}</el-descriptions-item
          ><el-descriptions-item label="Active domains">{{
            management.health.active_domains
          }}</el-descriptions-item
          ><el-descriptions-item label="Failed jobs">{{
            management.health.failed_jobs ?? 'Unavailable'
          }}</el-descriptions-item
          ><el-descriptions-item label="Pending jobs">{{
            management.health.pending_jobs ?? 'Unavailable'
          }}</el-descriptions-item></el-descriptions
        >
        <h3>Recent platform actions</h3
        ><el-table :data="management.audit" border
          ><el-table-column prop="created_at" label="Time" min-width="180" /><el-table-column
            prop="action"
            label="Action"
            min-width="260" /><el-table-column
            prop="subject_type"
            label="Subject" /><el-table-column prop="subject_id" label="ID" /><template #empty
            ><el-empty description="No platform actions recorded." /></template
        ></el-table>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="domainVisible" title="Add domain" width="460px"
      ><el-form :model="domainForm" label-position="top"
        ><el-form-item label="Domain"
          ><el-input v-model="domainForm.domain" placeholder="tenant.example.com" /></el-form-item
        ><el-checkbox v-model="domainForm.is_primary">Set as primary</el-checkbox></el-form
      ><template #footer
        ><el-button @click="domainVisible = false">Cancel</el-button
        ><el-button type="primary" @click="addDomain">Add</el-button></template
      ></el-dialog
    >
    <el-dialog v-model="adminVisible" title="Create tenant admin" width="460px"
      ><el-form :model="adminForm" label-position="top"
        ><el-form-item label="Name"><el-input v-model="adminForm.name" /></el-form-item
        ><el-form-item label="Email"><el-input v-model="adminForm.email" /></el-form-item
        ><el-form-item label="Password"
          ><el-input
            v-model="adminForm.password"
            type="password"
            show-password /></el-form-item></el-form
      ><template #footer
        ><el-button @click="adminVisible = false">Cancel</el-button
        ><el-button type="primary" @click="addAdmin">Create</el-button></template
      ></el-dialog
    >
    <el-dialog v-model="resetVisible" title="Reset tenant admin password" width="460px"
      ><el-form :model="resetForm" label-position="top"
        ><el-form-item label="New password"
          ><el-input
            v-model="resetForm.password"
            type="password"
            show-password /></el-form-item></el-form
      ><template #footer
        ><el-button @click="resetVisible = false">Cancel</el-button
        ><el-button type="primary" @click="resetAdmin">Reset password</el-button></template
      ></el-dialog
    >
  </main>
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
  updatePlatformTenant,
  updatePlatformTenantAdmin,
  updatePlatformTenantDomain
} from '@/api/platform/tenants'
import type {
  PlatformTenantAdmin,
  PlatformTenantDomain,
  PlatformTenantManagement
} from '@/api/platform/types'

const route = useRoute()
const router = useRouter()
const tenantId = Number(route.params.id)
const management = ref<PlatformTenantManagement | null>(null)
const loading = ref(false)
const errorMessage = ref('')
const activeTab = ref('overview')
const savingGeneral = ref(false)
const savingPayment = ref(false)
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
  gateway: 'gspay'
})

const primaryDomain = computed(
  () => management.value?.tenant.domains.find((domain) => domain.is_primary)?.domain
)
const labelize = (value?: string | null) => (value || 'not configured').replaceAll('_', ' ')
const readinessType = (value?: string) =>
  ['completed', 'configured', 'ready', 'connected', 'active'].includes(value || '')
    ? 'success'
    : ['error', 'failed', 'recovery_required'].includes(value || '')
      ? 'danger'
      : 'warning'

const load = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    management.value = (await getPlatformTenantManagement(tenantId)).data
    Object.assign(generalForm, management.value.tenant)
    paymentForm.channel_id = management.value.payment.channels[0]?.id || ''
    paymentForm.callback_alias = management.value.payment.callback_alias || ''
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
  await recoverPlatformGamingProvisioning(tenantId)
  await load()
  ElMessage.success('Provisioning retry queued')
}
const checkGamingStatus = async () => {
  await checkPlatformGamingStatus(tenantId)
  await load()
}
const syncCatalog = async () => {
  await syncPlatformGamingCatalog(tenantId)
  await load()
  ElMessage.success('Catalog sync requested')
}

onMounted(load)
</script>

<style scoped>
.tenant-detail {
  min-height: 100%;
  padding: 28px;
  background: #f4f7fb;
}
.tenant-detail__header,
.tenant-detail__tabs,
.tenant-detail__alert {
  max-width: 1400px;
  margin-left: auto;
  margin-right: auto;
}
.tenant-detail__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 20px;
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
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 18px;
}
.summary-grid .el-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  text-transform: uppercase;
}
.section-card,
.section-alert,
h3 {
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
  .form-grid {
    grid-template-columns: 1fr;
  }
  .tenant-detail__header {
    flex-direction: column;
  }
}
</style>
