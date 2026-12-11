<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>系統設定</h2>
        <div class="sub">法規參數維護、帳號權限控管（RBAC）與稽核紀錄（保存 5 年）</div>
      </div>
    </div>

    <el-card shadow="never" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="公司與法規參數" name="params">
          <el-form :model="systemParams" label-width="180px" style="max-width: 720px">
            <el-divider content-position="left">公司基本資料</el-divider>
            <el-form-item label="公司名稱"><el-input v-model="company.name" /></el-form-item>
            <el-form-item label="統一編號"><el-input v-model="company.taxId" /></el-form-item>
            <el-form-item label="薪轉銀行"><el-input v-model="company.bank" /></el-form-item>

            <el-divider content-position="left">薪資與勞健保參數</el-divider>
            <el-row :gutter="16">
              <el-col :span="12"><el-form-item label="最低月薪 (元)"><el-input-number v-model="systemParams.minMonthlyWage" :step="500" /></el-form-item></el-col>
              <el-col :span="12"><el-form-item label="全勤獎金 (元)"><el-input-number v-model="systemParams.fullAttendanceBonus" :step="500" /></el-form-item></el-col>
              <el-col :span="12"><el-form-item label="每月加班上限 (時)"><el-input-number v-model="systemParams.otMonthlyLimit" /></el-form-item></el-col>
              <el-col :span="12"><el-form-item label="發薪日 (每月幾號)"><el-input-number v-model="systemParams.payDay" :min="1" :max="28" /></el-form-item></el-col>
            </el-row>

            <el-divider content-position="left">打卡與資安參數</el-divider>
            <el-row :gutter="16">
              <el-col :span="12"><el-form-item label="GPS 打卡半徑 (公尺)"><el-input-number v-model="systemParams.gpsRadius" :step="50" /></el-form-item></el-col>
              <el-col :span="12"><el-form-item label="閒置自動登出 (分)"><el-input-number v-model="systemParams.sessionTimeout" :step="5" /></el-form-item></el-col>
            </el-row>
            <el-form-item label="允許公司 IP 網段"><el-input v-model="systemParams.allowedIps" /></el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveParams">儲存參數並重新套用</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="帳號與權限" name="accounts">
          <div class="toolbar">
            <el-input v-model="accKw" placeholder="搜尋帳號或姓名" clearable style="width: 220px" prefix-icon="Search" />
          </div>
          <el-table :data="filteredAccounts" stripe>
            <el-table-column label="員工" min-width="160"><template #default="{ row }"><EmpCell :id="row.empId" :size="28" /></template></el-table-column>
            <el-table-column prop="username" label="帳號" width="100" />
            <el-table-column label="角色" min-width="180">
              <template #default="{ row }">
                <el-tag v-for="r in row.roles" :key="r" size="small" style="margin-right: 4px">{{ roleName(r) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="雙因子驗證" width="110" align="center">
              <template #default="{ row }"><el-switch v-model="row.mfa" size="small" /></template>
            </el-table-column>
            <el-table-column label="狀態" width="90" align="center">
              <template #default="{ row }"><el-switch v-model="row.enabled" size="small" /></template>
            </el-table-column>
            <el-table-column prop="lastLogin" label="最後登入" width="150" />
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="稽核紀錄 (Audit Log)" name="audit">
          <el-table :data="auditLogs.slice(0, 50)" size="small" stripe>
            <el-table-column prop="time" label="時間" width="160" />
            <el-table-column label="操作人" width="100"><template #default="{ row }">{{ empName(row.userId) }}</template></el-table-column>
            <el-table-column prop="module" label="模組" width="80" />
            <el-table-column prop="action" label="動作" width="140" />
            <el-table-column prop="target" label="對象" width="140" />
            <el-table-column prop="detail" label="異動明細" />
            <el-table-column prop="ip" label="IP" width="120" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import EmpCell from '@/components/EmpCell.vue'
import { company, systemParams, accounts, roles, auditLogs, empName, clearPayrollCache } from '@/mock/data'
import type { RoleCode } from '@/types/hr'

const tab = ref('params')
const accKw = ref('')

const roleName = (code: RoleCode) => roles.find((r) => r.code === code)?.name || code
const filteredAccounts = computed(() =>
  accounts.filter((a) => !accKw.value || a.username.includes(accKw.value) || empName(a.empId).includes(accKw.value))
)

function saveParams() {
  clearPayrollCache()
  ElMessage.success('系統參數已儲存')
}
</script>
