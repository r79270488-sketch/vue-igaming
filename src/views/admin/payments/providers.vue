<template>
  <div class="payment-page">
    <el-card v-loading="loading">
      <template #header><div class="page-header"><span>Payment Providers</span><el-button @click="load">Refresh</el-button></div></template>
      <el-empty v-if="!loading && !providers.length" description="No payment providers are available." />
      <el-row v-else :gutter="16">
        <el-col v-for="provider in providers" :key="provider.code" :xs="24" :sm="12" :lg="8">
          <el-card shadow="hover" class="provider-card">
            <div class="provider-title"><el-avatar>{{ provider.name.slice(0, 1) }}</el-avatar><div><strong>{{ provider.name }}</strong><div>{{ provider.type }}</div></div></div>
            <p>{{ provider.description }}</p>
            <div class="state-row"><el-tag :type="provider.installation.installed ? 'success' : 'info'">{{ provider.installation.installed ? 'Installed' : 'Available' }}</el-tag><el-tag :type="provider.installation.configured ? 'success' : 'warning'">{{ provider.installation.configured ? 'Configured' : 'Not configured' }}</el-tag><el-tag :type="provider.installation.enabled ? 'success' : 'info'">{{ provider.installation.enabled ? 'Enabled' : 'Disabled' }}</el-tag></div>
            <div class="section-label">Capabilities</div><div class="tag-list"><el-tag v-for="(enabled, capability) in provider.capabilities" v-show="enabled" :key="capability" size="small">{{ capability }}</el-tag></div>
            <div class="section-label">Supported channels</div><div>{{ provider.supported_channels.join(', ') || '—' }}</div>
            <el-button v-hasPermi="['payments.channels.credentials.manage']" class="configure-button" type="primary" plain @click="openConfigure(provider)">{{ provider.installation.configured ? 'Update Credentials' : 'Configure' }}</el-button>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
    <el-dialog v-model="dialogVisible" :title="`Configure ${selected?.name || ''}`" width="520px" @closed="clearForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="150px" @submit.prevent>
        <el-form-item label="API Key" prop="api_key"><el-input v-model="form.api_key" type="password" show-password autocomplete="new-password" placeholder="Enter a new API key" /></el-form-item>
        <el-form-item label="Gateway" prop="gateway"><el-select v-model="form.gateway" style="width: 100%"><el-option label="gspay" value="gspay" /></el-select></el-form-item>
        <el-form-item label="Webhook Secret" prop="webhook_secret"><el-input v-model="form.webhook_secret" type="password" show-password autocomplete="new-password" placeholder="Enter a new webhook secret" /></el-form-item>
        <el-form-item label="Callback Alias" prop="callback_alias"><el-input v-model="form.callback_alias" maxlength="128" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">Cancel</el-button><el-button type="primary" :loading="saving" @click="save">Save Configuration</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { getPaymentChannels, getPaymentProviders, rotatePaymentChannelCredentials, createIdempotencyKey, type PaymentProvider } from '@/api/admin/payments'

const providers = ref<PaymentProvider[]>([]); const loading = ref(false); const saving = ref(false); const dialogVisible = ref(false); const selected = ref<PaymentProvider>(); const formRef = ref<FormInstance>(); const form = reactive({ api_key: '', gateway: 'gspay', webhook_secret: '', callback_alias: '' })
const rules: FormRules = { api_key: [{ required: true, message: 'API key is required', trigger: 'blur' }], gateway: [{ required: true, message: 'Gateway is required', trigger: 'change' }], webhook_secret: [{ required: true, message: 'Webhook secret is required', trigger: 'blur' }], callback_alias: [{ required: true, message: 'Callback alias is required', trigger: 'blur' }] }
const load = async () => { loading.value = true; try { const response = await getPaymentProviders(); providers.value = response.data || [] } finally { loading.value = false } }
const openConfigure = (provider: PaymentProvider) => { selected.value = provider; form.gateway = provider.configuration.find((item) => item.key === 'gateway')?.default || ''; dialogVisible.value = true }
const clearForm = () => { form.api_key = ''; form.webhook_secret = ''; form.callback_alias = ''; selected.value = undefined }
const save = async () => { if (!selected.value || saving.value) return; const valid = await formRef.value?.validate().catch(() => false); if (!valid) return; saving.value = true; try { const channels = await getPaymentChannels(); const channel = channels.data.find((item) => selected.value?.supported_channels.includes(item.display_name) || selected.value?.supported_channels.includes(item.category || '')); if (!channel) { ElMessage.error('A configured payment channel is required before credentials can be saved.'); return } await rotatePaymentChannelCredentials(channel.id, { provider_code: selected.value.code, credentials: { api_key: form.api_key, gateway: form.gateway, webhook_secret: form.webhook_secret }, callback_alias: form.callback_alias }, createIdempotencyKey()); dialogVisible.value = false; clearForm(); await load(); ElMessage.success('Configuration saved') } finally { saving.value = false } }
onMounted(load)
</script>
<style scoped>
.payment-page { padding: 16px; }.page-header,.provider-title,.state-row { display:flex; align-items:center; gap:10px; }.page-header { justify-content:space-between; }.provider-card { margin-bottom:16px; min-height:300px; }.provider-title { margin-bottom:12px; }.provider-title strong { font-size:18px; }.provider-title div div { color:var(--el-text-color-secondary); text-transform:capitalize; }.provider-card p { min-height:44px; color:var(--el-text-color-secondary); }.state-row { flex-wrap:wrap; }.section-label { margin:14px 0 6px; font-weight:600; }.tag-list { display:flex; flex-wrap:wrap; gap:6px; }.configure-button { width:100%; margin-top:18px; }
</style>
