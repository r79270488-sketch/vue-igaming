<template>
  <main class="platform-login">
    <el-card class="platform-login__card">
      <p class="platform-login__eyebrow">SaktiPlay SaaS</p>
      <h1>Platform Admin</h1>
      <p class="platform-login__copy">Manage tenants and platform operations.</p>
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        size="large"
        @keyup.enter="handleLogin"
      >
        <el-form-item label="Email" prop="email">
          <el-input v-model="form.email" autocomplete="username" placeholder="Email" />
        </el-form-item>
        <el-form-item label="Password" prop="password">
          <el-input
            v-model="form.password"
            autocomplete="current-password"
            placeholder="Password"
            show-password
            type="password"
          />
        </el-form-item>
        <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" />
        <el-button class="platform-login__submit" :loading="loading" type="primary" @click="handleLogin">
          Sign in
        </el-button>
      </el-form>
    </el-card>
  </main>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { login as loginApi } from '@/api/platform/auth'
import { usePlatformStore } from '@/store/modules/platform'
import {
  normalizePlatformLoginResponse,
  platformLoginErrorMessage,
  safePlatformRedirect,
  setPlatformAccessToken
} from '@/utils/platformAuth'

const route = useRoute()
const router = useRouter()
const platformStore = usePlatformStore()
const formRef = ref<FormInstance>()
const loading = ref(false)
const errorMessage = ref('')
const form = reactive({ email: '', password: '' })
const rules: FormRules = {
  email: [
    { required: true, message: 'Email is required', trigger: 'blur' },
    { type: 'email', message: 'Please enter a valid email', trigger: 'blur' }
  ],
  password: [{ required: true, message: 'Password is required', trigger: 'blur' }]
}

const handleLogin = async (): Promise<void> => {
  if (!formRef.value || loading.value) return

  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  errorMessage.value = ''
  try {
    const payload = normalizePlatformLoginResponse(await loginApi(form))
    setPlatformAccessToken(payload.token)
    platformStore.setAdmin(payload.admin)
    await router.replace(safePlatformRedirect(route.query.redirect))
  } catch (error: unknown) {
    errorMessage.value = platformLoginErrorMessage(error)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.platform-login {
  min-height: 100%;
  display: grid;
  place-items: center;
  padding: 24px;
  background: linear-gradient(145deg, #101827 0%, #1d3557 100%);
}

.platform-login__card {
  width: min(100%, 440px);
}

.platform-login__eyebrow {
  margin: 0 0 8px;
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 30px;
}

.platform-login__copy {
  margin: 8px 0 24px;
  color: var(--el-text-color-secondary);
}

.platform-login__submit {
  width: 100%;
  margin-top: 20px;
}
</style>
