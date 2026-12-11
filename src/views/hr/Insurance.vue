<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>勞健保與勞退管理</h2>
        <div class="sub">依每年公告級距與費率自動計算，產出 e 化申報檔與對帳清單</div>
      </div>
      <el-button icon="Download" @click="exportList">匯出投保明細</el-button>
    </div>

    <el-row :gutter="16">
      <el-col v-for="s in summary" :key="s.label" :xs="12" :sm="6">
        <el-card shadow="never" class="card">
          <div class="muted">{{ s.label }}</div>
          <div class="ins-val money" :style="{ color: s.color }">NT$ {{ fmtMoney(s.value) }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="員工投保明細" name="list">
          <div class="toolbar">
            <el-input v-model="kw" placeholder="搜尋姓名" clearable style="width: 200px" prefix-icon="Search" />
          </div>
          <el-table :data="rows" stripe>
            <el-table-column label="員工" min-width="160"><template #default="{ row }"><EmpCell :id="row.id" :size="28" link /></template></el-table-column>
            <el-table-column label="月薪總額" width="110" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.ins.wage) }}</span></template></el-table-column>
            <el-table-column label="勞保級距" width="100" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.ins.laborGrade) }}</span></template></el-table-column>
            <el-table-column label="健保級距" width="100" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.ins.healthGrade) }}</span></template></el-table-column>
            <el-table-column label="員工負擔(勞+健)" width="130" align="right">
              <template #default="{ row }"><span class="money">{{ fmtMoney(row.ins.laborEmp + row.ins.healthEmp) }}</span></template>
            </el-table-column>
            <el-table-column label="雇主(勞+職+健)" width="130" align="right">
              <template #default="{ row }"><span class="money">{{ fmtMoney(row.ins.laborEr + row.ins.occEr + row.ins.healthEr) }}</span></template>
            </el-table-column>
            <el-table-column label="勞退提繳(雇6%/自)" width="140" align="right">
              <template #default="{ row }"><span class="money">{{ fmtMoney(row.ins.pensionEr) }} / {{ fmtMoney(row.ins.pensionEmp) }}</span></template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane :label="`加退保與異動清單 (${changes.length})`" name="changes">
          <div class="toolbar">
            <el-button type="primary" size="small" icon="Download" @click="ElMessage.success('已產出勞保局 e 化服務系統 / 健保署申報檔')">匯出申報檔</el-button>
          </div>
          <el-table :data="changes" stripe>
            <el-table-column label="員工" min-width="160"><template #default="{ row }"><EmpCell :id="row.empId" :size="28" /></template></el-table-column>
            <el-table-column label="異動類別" width="100">
              <template #default="{ row }">
                <el-tag :type="row.type === '加保' ? 'success' : row.type === '退保' ? 'danger' : 'warning'" size="small">{{ row.type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="date" label="生效日期" width="120" />
            <el-table-column label="狀態" width="100"><template #default="{ row }"><StatusTag :status="row.status" /></template></el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-button v-if="row.status === '待申報'" link type="primary" size="small" @click="row.status = '已申報'; ElMessage.success('已標記申報完成')">標記已申報</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="投保級距表" name="grades">
          <div class="muted mb">目前內建 {{ GRADES.length }} 級距（最低 {{ fmtMoney(GRADES[0]) }} 元、最高 {{ fmtMoney(GRADES[GRADES.length - 1]) }} 元），可於系統參數調整上限。</div>
          <el-table :data="gradeRows" size="small" border max-height="420" style="max-width: 600px">
            <el-table-column prop="level" label="級數" width="70" align="center" />
            <el-table-column label="月投保薪資" width="130" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.grade) }}</span></template></el-table-column>
            <el-table-column label="勞保員工(20%)" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.laborEmp) }}</span></template></el-table-column>
            <el-table-column label="勞保雇主(70%)" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.laborEr) }}</span></template></el-table-column>
            <el-table-column label="健保本人(30%)" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.healthEmp) }}</span></template></el-table-column>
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
import StatusTag from '@/components/StatusTag.vue'
import { activeEmployees, systemParams, getInsuranceChanges, deptName } from '@/mock/data'
import { calcInsurance, fmtMoney, GRADES, downloadCSV } from '@/utils/hr'
import type { InsuranceCalculation } from '@/types/hr'

const tab = ref('list')
const kw = ref('')
const changes = ref(getInsuranceChanges())

const allRows = computed(() => activeEmployees().map((e) => ({ ...e, ins: calcInsurance(e, systemParams) })))
const rows = computed(() => allRows.value.filter((r) => !kw.value || r.name.includes(kw.value)))

const sum = (fn: (i: InsuranceCalculation) => number) => allRows.value.reduce((s, r) => s + fn(r.ins), 0)
const summary = computed(() => [
  { label: '勞保每月總計（含職災）', value: sum((i) => i.laborEmp + i.laborEr + i.occEr), color: '#3a6df0' },
  { label: '健保每月總計', value: sum((i) => i.healthEmp + i.healthEr), color: '#67C23A' },
  { label: '勞退每月提繳總計', value: sum((i) => i.pensionEr + i.pensionEmp), color: '#E6A23C' },
  { label: '雇主每月保險總負擔', value: sum((i) => i.laborEr + i.occEr + i.healthEr + i.pensionEr), color: '#303133' }
])

const gradeRows = computed(() =>
  GRADES.map((g, i) => ({
    level: i + 1,
    grade: g,
    laborEmp: Math.round(Math.min(g, systemParams.laborMaxGrade) * (systemParams.laborRate + systemParams.employmentRate) * 0.2),
    laborEr: Math.round(Math.min(g, systemParams.laborMaxGrade) * (systemParams.laborRate + systemParams.employmentRate) * 0.7),
    healthEmp: Math.round(g * systemParams.healthRate * 0.3)
  }))
)

function exportList() {
  downloadCSV(
    '員工勞健保明細.csv',
    ['員工編號', '姓名', '部門', '勞保級距', '健保級距', '員工自付', '雇主負擔', '勞退雇主6%'],
    rows.value.map((r) => [r.empNo, r.name, deptName(r.deptId), r.ins.laborGrade, r.ins.healthGrade, r.ins.laborEmp + r.ins.healthEmp, r.ins.laborEr + r.ins.occEr + r.ins.healthEr, r.ins.pensionEr])
  )
}
</script>

<style scoped>
.ins-val { font-size: 22px; font-weight: 700; margin-top: 6px; }
</style>
