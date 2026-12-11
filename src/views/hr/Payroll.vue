<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>薪資作業</h2>
        <div class="sub">計薪期間：{{ period.start }} ~ {{ period.end }}・發薪日 {{ period.payDate }}・工資清冊保存 5 年</div>
      </div>
      <div class="flex">
        <el-select v-model="periodId" style="width: 170px">
          <el-option v-for="p in payrollPeriods" :key="p.id" :label="`${p.name} (${p.status})`" :value="p.id" />
        </el-select>
        <el-button icon="Download" @click="exportBankFile">匯出銀行轉帳檔</el-button>
        <el-button icon="Document" @click="exportSummary">匯出薪資清冊</el-button>
      </div>
    </div>

    <el-card shadow="never" class="card">
      <el-steps :active="period.step" finish-status="success" simple>
        <el-step title="1. 鎖定出勤" />
        <el-step title="2. 薪資試算" />
        <el-step title="3. HR 檢查調整" />
        <el-step title="4. 主管核准" />
        <el-step title="5. 關帳鎖定" />
        <el-step title="6. 發送薪資單" />
      </el-steps>
      <div class="between mt" v-if="period.status !== '已發放'">
        <span class="muted">目前階段：{{ period.status }}（關帳後不可修改，僅能透過補發／補扣處理）</span>
        <div class="flex">
          <el-button v-if="period.step < 5" type="primary" @click="nextStep">推進下一階段</el-button>
          <el-button v-if="period.step >= 4 && period.step < 6" type="success" @click="closeAndSend">關帳並發送電子薪資單</el-button>
        </div>
      </div>
    </el-card>

    <el-row :gutter="16">
      <el-col v-for="s in totals" :key="s.label" :xs="12" :sm="6">
        <el-card shadow="never" class="card">
          <div class="muted">{{ s.label }}</div>
          <div class="sum-val money" :style="{ color: s.color }">NT$ {{ fmtMoney(s.value) }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="card">
      <div class="toolbar">
        <el-select v-model="deptId" clearable placeholder="全部部門" style="width: 160px">
          <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-input v-model="kw" placeholder="搜尋員工姓名" clearable style="width: 200px" prefix-icon="Search" />
      </div>

      <el-table :data="filtered" stripe show-summary :summary-method="getSummary">
        <el-table-column label="員工" min-width="160">
          <template #default="{ row }"><EmpCell :id="row.empId" :size="28" /></template>
        </el-table-column>
        <el-table-column label="應發合計" prop="gross" width="120" align="right">
          <template #default="{ row }"><span class="money">{{ fmtMoney(row.gross) }}</span></template>
        </el-table-column>
        <el-table-column label="加班費" width="100" align="right">
          <template #default="{ row }"><span class="money">{{ fmtMoney(itemAmt(row.earnings, '加班費')) }}</span></template>
        </el-table-column>
        <el-table-column label="全勤獎金" width="100" align="right">
          <template #default="{ row }"><span class="money">{{ fmtMoney(itemAmt(row.earnings, '全勤獎金')) }}</span></template>
        </el-table-column>
        <el-table-column label="應扣合計" prop="totalDeduction" width="110" align="right">
          <template #default="{ row }"><span class="money" style="color: #F56C6C">-{{ fmtMoney(row.totalDeduction) }}</span></template>
        </el-table-column>
        <el-table-column label="實發金額" prop="net" width="130" align="right">
          <template #default="{ row }"><b class="money" style="color: var(--hr-primary)">{{ fmtMoney(row.net) }}</b></template>
        </el-table-column>
        <el-table-column label="雇主負擔" width="120" align="right">
          <template #default="{ row }"><span class="money muted">{{ fmtMoney(row.employer.total) }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="detail = row as Payslip">明細</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-drawer :model-value="!!detail" title="員工薪資明細" size="480px" @close="detail = null">
      <template v-if="detail">
        <h4>{{ empName(detail.empId) }} — {{ period.name }}</h4>
        <el-table :data="detail.earnings" size="small" border class="mb">
          <el-table-column prop="name" label="應發項目" />
          <el-table-column prop="note" label="說明" />
          <el-table-column label="金額" width="100" align="right"><template #default="{ row }">{{ fmtMoney(row.amount) }}</template></el-table-column>
        </el-table>
        <el-table :data="detail.deductions" size="small" border class="mb">
          <el-table-column prop="name" label="應扣項目" />
          <el-table-column prop="note" label="說明" />
          <el-table-column label="金額" width="100" align="right"><template #default="{ row }">{{ fmtMoney(row.amount) }}</template></el-table-column>
        </el-table>
        <div class="text-right">實發金額：<b class="money" style="font-size: 20px; color: var(--hr-primary)">NT$ {{ fmtMoney(detail.net) }}</b></div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { TableColumnCtx } from 'element-plus'
import { useUserStore } from '@/stores/user'
import EmpCell from '@/components/EmpCell.vue'
import { payrollPeriods, getPayslips, departments, getEmp, empName, deptName, auditLogs } from '@/mock/data'
import { fmtMoney, downloadCSV } from '@/utils/hr'
import type { PayLineItem, Payslip } from '@/types/hr'

const user = useUserStore()
const periodId = ref(payrollPeriods[0].id)
const period = computed(() => payrollPeriods.find((p) => p.id === periodId.value)!)
const deptId = ref('')
const kw = ref('')
const detail = ref<Payslip | null>(null)

const slips = computed(() => getPayslips(periodId.value))
const filtered = computed(() =>
  slips.value.filter((s) => {
    const e = getEmp(s.empId)!
    if (deptId.value && e.deptId !== deptId.value) return false
    if (kw.value && !e.name.includes(kw.value)) return false
    return true
  })
)

const itemAmt = (arr: PayLineItem[], name: string) => arr.find((x) => x.name === name)?.amount || 0
const sumBy = (fn: (r: Payslip) => number) => filtered.value.reduce((s, r) => s + fn(r), 0)

const totals = computed(() => [
  { label: `計薪人數：${filtered.value.length} 人（應發總額）`, value: sumBy((r) => r.gross), color: '#303133' },
  { label: '代扣總額（勞健保／稅）', value: sumBy((r) => r.totalDeduction), color: '#F56C6C' },
  { label: '實發淨額（銀行轉帳）', value: sumBy((r) => r.net), color: '#3a6df0' },
  { label: '雇主法定提繳合計', value: sumBy((r) => r.employer.total), color: '#67C23A' }
])

function getSummary({ columns }: { columns: TableColumnCtx<Payslip>[] }) {
  return columns.map((col, idx) => {
    if (idx === 0) return '合計'
    if (col.property === 'gross') return fmtMoney(sumBy((r) => r.gross))
    if (col.property === 'totalDeduction') return '-' + fmtMoney(sumBy((r) => r.totalDeduction))
    if (col.property === 'net') return fmtMoney(sumBy((r) => r.net))
    return ''
  })
}

function nextStep() {
  period.value.step++
  ElMessage.success('已進入下一計薪階段')
}

function closeAndSend() {
  ElMessageBox.confirm(`確定關帳「${period.value.name}」並發送加密電子薪資單給全員嗎？`, '薪資關帳', { type: 'warning' }).then(() => {
    period.value.step = 6
    period.value.status = '已發放'
    auditLogs.unshift({ id: Date.now(), time: dayjs().format('YYYY-MM-DD HH:mm:ss'), userId: user.empId, action: '薪資關帳發放', module: '薪資', type: 'execute', target: period.value.name, ip: '210.61.12.88', detail: `共 ${slips.value.length} 人` })
    ElMessage.success('已完成關帳並寄出電子薪資單')
  })
}

function exportBankFile() {
  downloadCSV(
    `中國信託薪轉檔_${periodId.value}.csv`,
    ['員工編號', '姓名', '銀行帳號', '轉帳金額'],
    filtered.value.map((r) => {
      const e = getEmp(r.empId)!
      return [e.empNo, e.name, e.bankAccount, r.net]
    })
  )
}

function exportSummary() {
  downloadCSV(
    `薪資清冊_${periodId.value}.csv`,
    ['員工編號', '姓名', '部門', '應發合計', '應扣合計', '實發金額', '雇主負擔'],
    filtered.value.map((r) => {
      const e = getEmp(r.empId)!
      return [e.empNo, e.name, deptName(e.deptId), r.gross, r.totalDeduction, r.net, r.employer.total]
    })
  )
}
</script>

<style scoped>
.sum-val { font-size: 22px; font-weight: 700; margin-top: 6px; }
</style>
