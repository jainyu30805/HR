<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>我的薪資單</h2>
        <div class="sub">依勞基法第 23 條提供工資各項目計算方式明細；薪資屬機密資料，請注意查閱環境</div>
      </div>
      <div class="flex no-print">
        <el-select v-model="periodId" style="width: 170px">
          <el-option v-for="p in availablePeriods" :key="p.id" :label="p.name" :value="p.id" />
        </el-select>
        <el-button v-if="unlocked" icon="Printer" @click="print">列印 / 下載 PDF</el-button>
        <el-button v-if="unlocked" icon="Lock" @click="unlocked = false">隱藏</el-button>
      </div>
    </div>

    <!-- 薪資密碼驗證 -->
    <el-card v-if="!unlocked" shadow="never" class="card lock-card">
      <el-icon :size="48" color="#3a6df0"><Lock /></el-icon>
      <h3>請輸入薪資查詢密碼</h3>
      <p class="muted">預設密碼為身分證後 4 碼（示範：輸入任意 4 碼或點擊「直接解鎖」）</p>
      <div class="lock-form">
        <el-input v-model="pwd" type="password" maxlength="8" placeholder="請輸入密碼" style="width: 200px" @keyup.enter="unlock" />
        <el-button type="primary" @click="unlock">解鎖查看</el-button>
        <el-button link type="primary" @click="unlocked = true">直接解鎖（示範）</el-button>
      </div>
    </el-card>

    <template v-else-if="slip">
      <el-card shadow="never" class="card payslip-box">
        <div class="slip-header">
          <div>
            <h3>{{ company.name }} — 薪資明細單</h3>
            <div class="muted">計薪期間：{{ period.start }} ~ {{ period.end }}　發薪日：{{ period.payDate }}</div>
          </div>
          <div class="net-box">
            <div class="muted">實發金額</div>
            <div class="net money">NT$ {{ fmtMoney(slip.net) }}</div>
          </div>
        </div>

        <el-descriptions :column="4" border size="small" class="mt mb">
          <el-descriptions-item label="員工編號">{{ user.emp.empNo }}</el-descriptions-item>
          <el-descriptions-item label="姓名">{{ user.emp.name }}</el-descriptions-item>
          <el-descriptions-item label="部門">{{ deptName(user.emp.deptId) }}</el-descriptions-item>
          <el-descriptions-item label="職稱">{{ user.emp.title }}</el-descriptions-item>
          <el-descriptions-item label="計薪方式">月薪制</el-descriptions-item>
          <el-descriptions-item label="平日每小時工資"><span class="money">NT$ {{ slip.hourly }}</span></el-descriptions-item>
          <el-descriptions-item label="薪轉帳號">{{ mask(user.emp.bankAccount, 4, 4) }}</el-descriptions-item>
          <el-descriptions-item label="全勤狀態">
            <el-tag :type="slip.fullAttendance ? 'success' : 'info'" size="small">{{ slip.fullAttendance ? '符合全勤' : '未達全勤' }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <el-row :gutter="20">
          <el-col :xs="24" :md="12">
            <h4 class="sec-title earn">應發項目（加項）</h4>
            <el-table :data="slip.earnings" size="small" border>
              <el-table-column prop="name" label="項目" />
              <el-table-column prop="note" label="計算說明" />
              <el-table-column label="金額" width="110" align="right">
                <template #default="{ row }"><span class="money">{{ fmtMoney(row.amount) }}</span></template>
              </el-table-column>
            </el-table>
            <div class="sub-total">應發合計：<b class="money">NT$ {{ fmtMoney(slip.gross) }}</b></div>
          </el-col>
          <el-col :xs="24" :md="12">
            <h4 class="sec-title ded">應扣項目（扣項）</h4>
            <el-table :data="slip.deductions" size="small" border>
              <el-table-column prop="name" label="項目" />
              <el-table-column prop="note" label="計算說明" />
              <el-table-column label="金額" width="110" align="right">
                <template #default="{ row }"><span class="money">{{ fmtMoney(row.amount) }}</span></template>
              </el-table-column>
            </el-table>
            <div class="sub-total">應扣合計：<b class="money" style="color: #F56C6C">NT$ {{ fmtMoney(slip.totalDeduction) }}</b></div>
          </el-col>
        </el-row>

        <el-divider />
        <div class="employer-info">
          <div class="muted">
            公司提繳／負擔明細（不扣薪）：勞保雇主負擔 NT$ {{ fmtMoney(slip.employer.labor) }}、職災 NT$ {{ fmtMoney(slip.employer.occ) }}、健保雇主負擔 NT$ {{ fmtMoney(slip.employer.health) }}、勞退 6% 提繳 NT$ {{ fmtMoney(slip.employer.pension) }}（合計 NT$ {{ fmtMoney(slip.employer.total) }}）
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="card no-print">
        <template #header>近 6 個月實領趨勢</template>
        <EChart :option="trendOption" height="240px" />
      </el-card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { EChartsOption } from 'echarts'
import { useUserStore } from '@/stores/user'
import EChart from '@/components/EChart.vue'
import { company, deptName, payrollPeriods, getPayslips } from '@/mock/data'
import { fmtMoney, mask } from '@/utils/hr'

const user = useUserStore()
const availablePeriods = computed(() => payrollPeriods.filter((p) => p.status === '已發放'))
const periodId = ref(availablePeriods.value[0]?.id || payrollPeriods[0].id)
const period = computed(() => payrollPeriods.find((p) => p.id === periodId.value)!)
const unlocked = ref(false)
const pwd = ref('')

function unlock() {
  if (!pwd.value || pwd.value.length < 4) return ElMessage.error('請輸入至少 4 碼密碼')
  unlocked.value = true
}

const slip = computed(() => getPayslips(periodId.value).find((s) => s.empId === user.empId))

const trendOption = computed<EChartsOption>(() => {
  const periods = [...availablePeriods.value].reverse()
  const data = periods.map((p) => getPayslips(p.id).find((s) => s.empId === user.empId)?.net || 0)
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 60, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'category', data: periods.map((p) => p.id) },
    yAxis: { type: 'value', axisLabel: { formatter: (v: number) => (v / 1000).toFixed(0) + 'k' } },
    series: [{ name: '實發金額', type: 'bar', barWidth: 36, itemStyle: { color: '#3a6df0', borderRadius: [4, 4, 0, 0] }, data }]
  }
})
const print = () => window.print()
</script>

<style scoped>
.lock-card { text-align: center; padding: 48px 20px; }
.lock-form { display: flex; justify-content: center; gap: 10px; margin-top: 20px; align-items: center; }
.slip-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.slip-header h3 { margin: 0 0 4px; }
.net-box { text-align: right; background: #f0f5ff; padding: 10px 20px; border-radius: 8px; }
.net { font-size: 26px; font-weight: 700; color: var(--hr-primary); }
.sec-title { margin: 0 0 8px; padding-left: 8px; border-left: 4px solid; }
.sec-title.earn { border-color: #67C23A; }
.sec-title.ded { border-color: #F56C6C; }
.sub-total { text-align: right; margin-top: 10px; font-size: 15px; }
</style>
