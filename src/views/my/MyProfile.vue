<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>個人資料</h2>
        <div class="sub">依據《個人資料保護法》保護您的個人資料，敏感欄位預設遮罩顯示</div>
      </div>
      <el-button type="primary" icon="Edit" @click="openEdit">申請修改聯絡資料</el-button>
    </div>

    <el-row :gutter="16">
      <el-col :xs="24" :md="8">
        <el-card shadow="never" class="card profile-side">
          <el-avatar :size="80" :style="{ background: emp.avatarColor, fontSize: '28px' }">{{ emp.name.slice(-2) }}</el-avatar>
          <h3>{{ emp.name }}</h3>
          <div class="muted">{{ emp.empNo }}・{{ deptName(emp.deptId) }}・{{ emp.title }}</div>
          <div class="mt"><StatusTag :status="emp.status" /> <el-tag size="small" effect="plain">{{ emp.type }}</el-tag></div>
          <el-divider />
          <div class="side-kv"><span>到職日</span><b>{{ emp.hireDate }}</b></div>
          <div class="side-kv"><span>年資</span><b>{{ serviceYears(emp.hireDate) }} 年</b></div>
          <div class="side-kv"><span>直屬主管</span><b>{{ empName(emp.managerId) || '—' }}</b></div>
          <div class="side-kv"><span>工作地點</span><b>{{ emp.workplace }}</b></div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="16">
        <el-card shadow="never" class="card">
          <template #header>
            <div class="between">
              基本與聯絡資料
              <el-switch v-model="showSensitive" active-text="顯示敏感欄位" />
            </div>
          </template>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="性別">{{ emp.gender }}</el-descriptions-item>
            <el-descriptions-item label="生日">{{ showSensitive ? emp.birthday : mask(emp.birthday, 4, 2) }}</el-descriptions-item>
            <el-descriptions-item label="身分證字號">{{ showSensitive ? emp.nationalId : mask(emp.nationalId, 3, 3) }}</el-descriptions-item>
            <el-descriptions-item label="學歷">{{ emp.education }}</el-descriptions-item>
            <el-descriptions-item label="手機">{{ emp.phone }}</el-descriptions-item>
            <el-descriptions-item label="Email">{{ emp.email }}</el-descriptions-item>
            <el-descriptions-item label="通訊地址" :span="2">{{ emp.address }}</el-descriptions-item>
            <el-descriptions-item label="緊急聯絡人">{{ emp.emergency.name }}（{{ emp.emergency.relation }}）</el-descriptions-item>
            <el-descriptions-item label="緊急聯絡電話">{{ emp.emergency.phone }}</el-descriptions-item>
            <el-descriptions-item label="薪轉帳號">{{ showSensitive ? emp.bankAccount : mask(emp.bankAccount, 4, 4) }}</el-descriptions-item>
            <el-descriptions-item label="勞退自提 / 健保眷屬">{{ (emp.pensionSelfRate * 100).toFixed(0) }}% / {{ emp.dependents }} 口</el-descriptions-item>
          </el-descriptions>
        </el-card>

        <el-card shadow="never" class="card">
          <template #header>任職異動歷程</template>
          <el-timeline>
            <el-timeline-item v-for="(h, i) in history" :key="i" :timestamp="h.date" placement="top">
              <el-tag size="small" effect="plain">{{ h.type }}</el-tag> {{ h.content }}
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="dlg" title="更新聯絡資料" width="480px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="手機"><el-input v-model="form.phone" /></el-form-item>
        <el-form-item label="通訊地址"><el-input v-model="form.address" /></el-form-item>
        <el-form-item label="緊急聯絡人"><el-input v-model="form.emName" /></el-form-item>
        <el-form-item label="緊急聯絡電話"><el-input v-model="form.emPhone" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" @click="save">儲存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import StatusTag from '@/components/StatusTag.vue'
import { deptName, empName, getEmploymentHistory } from '@/mock/data'
import { serviceYears, mask } from '@/utils/hr'

const user = useUserStore()
const emp = computed(() => user.emp)
const showSensitive = ref(false)
const history = computed(() => getEmploymentHistory(emp.value))

const dlg = ref(false)
const form = reactive({ phone: '', address: '', emName: '', emPhone: '' })
function openEdit() {
  Object.assign(form, {
    phone: emp.value.phone,
    address: emp.value.address,
    emName: emp.value.emergency.name,
    emPhone: emp.value.emergency.phone
  })
  dlg.value = true
}
function save() {
  emp.value.phone = form.phone
  emp.value.address = form.address
  emp.value.emergency.name = form.emName
  emp.value.emergency.phone = form.emPhone
  dlg.value = false
  ElMessage.success('聯絡資料已更新')
}
</script>

<style scoped>
.profile-side { text-align: center; }
.profile-side h3 { margin: 12px 0 4px; }
.side-kv { display: flex; justify-content: space-between; padding: 7px 0; font-size: 14px; }
.side-kv span { color: #909399; }
</style>
