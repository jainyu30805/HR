<template>
  <div class="login-page">
    <div class="left">
      <div class="brand">
        <el-icon :size="40"><OfficeBuilding /></el-icon>
        <div>
          <h1>HRMS 人資管理系統</h1>
          <p>{{ company.name }}</p>
        </div>
      </div>
      <ul class="features">
        <li><el-icon><Check /></el-icon> 線上打卡、請假、加班一次搞定</li>
        <li><el-icon><Check /></el-icon> 特休、加班費依勞基法自動計算</li>
        <li><el-icon><Check /></el-icon> 薪資、勞健保月結一鍵完成</li>
        <li><el-icon><Check /></el-icon> 電子薪資單、多階簽核流程</li>
      </ul>
    </div>
    <div class="right">
      <el-card class="login-card" shadow="always">
        <template v-if="step === 1">
          <h2>登入</h2>
          <el-form ref="formRef" :model="form" :rules="rules" size="large" @submit.prevent="onLogin">
            <el-form-item prop="username">
              <el-input v-model="form.username" placeholder="帳號（員工編號或 Email）" prefix-icon="User" />
            </el-form-item>
            <el-form-item prop="password">
              <el-input v-model="form.password" type="password" show-password placeholder="密碼" prefix-icon="Lock" />
            </el-form-item>
            <div class="between mb">
              <el-checkbox v-model="form.remember">記住帳號</el-checkbox>
              <el-link type="primary" :underline="false" @click="ElMessage.info('示範環境：將寄送重設密碼信至公司信箱')">忘記密碼？</el-link>
            </div>
            <el-button type="primary" native-type="submit" style="width: 100%" :loading="loading">登入</el-button>
          </el-form>
          <el-divider>示範快速登入</el-divider>
          <div class="quick">
            <el-button v-for="(p, k) in PERSONAS" :key="k" size="small" @click="quick(k)">
              {{ p.label }}<span class="muted">（{{ empName(p.empId) }}）</span>
            </el-button>
          </div>
        </template>
        <template v-else>
          <h2>雙因子驗證</h2>
          <p class="muted">人資與管理員帳號需輸入驗證 App 上的 6 位數驗證碼（示範：輸入任意 6 位數字）</p>
          <el-input v-model="otp" maxlength="6" size="large" placeholder="______" class="otp" @keyup.enter="verify" />
          <el-button type="primary" size="large" style="width: 100%; margin-top: 16px" @click="verify">驗證</el-button>
          <el-button link style="margin-top: 10px" @click="step = 1">返回</el-button>
        </template>
      </el-card>
      <p class="copyright">© {{ new Date().getFullYear() }} {{ company.name }}・本系統資料皆為示範用虛構資料</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore, PERSONAS } from '@/stores/user'
import { company, empName } from '@/mock/data'
import type { RoleCode } from '@/types/hr'

const router = useRouter()
const route = useRoute()
const user = useUserStore()
const formRef = ref<FormInstance>()
const loading = ref(false)
const step = ref(1)
const otp = ref('')
const pendingRole = ref<RoleCode>('employee')
const form = reactive({ username: 'e012', password: '', remember: true })
const rules: FormRules = {
  username: [{ required: true, message: '請輸入帳號', trigger: 'blur' }],
  password: [{ required: true, message: '請輸入密碼', trigger: 'blur' }]
}

function roleByUsername(u: string): RoleCode {
  const id = u.trim().toUpperCase().split('@')[0]
  return (Object.keys(PERSONAS) as RoleCode[]).find((k) => PERSONAS[k].empId === id) || 'employee'
}

function proceed(role: RoleCode) {
  pendingRole.value = role
  if (['hr', 'admin'].includes(role)) {
    step.value = 2
    return
  }
  finish()
}
function finish() {
  user.login(pendingRole.value)
  ElMessage.success(`歡迎回來，${user.emp.name}`)
  router.push((route.query.redirect as string) || '/dashboard')
}
async function onLogin() {
  await formRef.value?.validate()
  loading.value = true
  setTimeout(() => {
    loading.value = false
    proceed(roleByUsername(form.username))
  }, 400)
}
function quick(role: RoleCode) {
  proceed(role)
}
function verify() {
  if (!/^\d{6}$/.test(otp.value)) return ElMessage.error('請輸入 6 位數字驗證碼')
  finish()
}
</script>

<style scoped>
.login-page { display: flex; height: 100vh; }
.left {
  flex: 1; background: linear-gradient(135deg, #1f2a44 0%, #3a6df0 100%); color: #fff;
  display: flex; flex-direction: column; justify-content: center; padding: 0 8%;
}
.brand { display: flex; align-items: center; gap: 16px; }
.brand h1 { margin: 0; font-size: 32px; }
.brand p { margin: 4px 0 0; opacity: 0.8; }
.features { list-style: none; padding: 0; margin-top: 48px; font-size: 17px; line-height: 2.4; }
.features li { display: flex; align-items: center; gap: 10px; }
.right { width: 520px; display: flex; flex-direction: column; justify-content: center; align-items: center; background: #fff; }
.login-card { width: 400px; padding: 10px 10px 0; }
.login-card h2 { margin-top: 0; }
.quick { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.quick .el-button { margin: 0; }
.otp :deep(input) { text-align: center; letter-spacing: 12px; font-size: 22px; }
.copyright { color: #c0c4cc; font-size: 12px; margin-top: 24px; }
@media (max-width: 900px) { .left { display: none; } .right { width: 100%; } }
</style>
