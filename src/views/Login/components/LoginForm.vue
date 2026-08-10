<template>
  <el-form
    ref="formRef"
    :model="loginForm"
    :rules="loginRules"
    class="login-form"
    label-position="top"
    label-width="120px"
    size="large"
    @keyup.enter="handleLogin"
  >
    <el-row class="mx-[-10px]">
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <LoginFormTitle class="w-full" />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="email">
          <el-input
            v-model="loginForm.email"
            placeholder="Email"
            prefix-icon="Message"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            placeholder="Password"
            prefix-icon="Lock"
            show-password
            type="password"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <el-button :loading="loading" class="w-full" type="primary" @click="handleLogin">
            Log In
          </el-button>
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { extractTenantLoginPayload, login as loginApi } from '@/api/admin/auth'
import { setToken } from '@/utils/auth'
import { safeRedirect } from '@/utils/safeRedirect'

const route = useRoute()
const router = useRouter()

const formRef = ref<FormInstance>()
const loading = ref(false)

const loginForm = reactive({
  email: '',
  password: ''
})

const loginRules: FormRules = {
  email: [
    { required: true, message: 'Email is required', trigger: 'blur' },
    { type: 'email', message: 'Please enter a valid email', trigger: 'blur' }
  ],
  password: [
    { required: true, message: 'Password is required', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    loading.value = true
    try {
      const response = await loginApi({ email: loginForm.email, password: loginForm.password })
      const payload = extractTenantLoginPayload(response)
      setToken(payload.token)
      await router.replace(safeRedirect(route.query.redirect, '/admin'))
    } catch (error: any) {
      const msg = error?.response?.data?.error?.message || error?.message || 'Login failed'
      ElMessage.error(msg)
    } finally {
      loading.value = false
    }
  })
}
</script>
