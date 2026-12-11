<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>報表中心</h2>
        <div class="sub">依規格書 M13 彙整出勤、請假、加班與薪資報表，支援篩選與 CSV/Excel 匯出</div>
      </div>
      <el-button type="primary" icon="Download" @click="exportCurrent">匯出目前報表</el-button>
    </div>

    <el-card shadow="never" class="card">
      <div class="toolbar">
        <el-radio-group v-model="reportType">
          <el-radio-button value="attendance">出勤月報</el-radio-button>
          <el-radio-button value="leave">請假統計</el-radio-button>
          <el-radio-button value="overtime">加班統計</el-radio-button>
          <el-radio-button v-if="user.role !== 'manager'" value="payroll">部門薪資彙總</el-radio-button>
        </el-radio-group>
        <el-date-picker v-model="month" type="month" value-format="YYYY-MM" :clearable="false" style="width: 150px" />
      </div>

      <!-- 出勤月報 -->
      <el-table v-if="reportType === 'attendance'" :data="attRows" stripe>
        <el-table-column prop="empNo" label="員編" width="80" />
        <el-table-column prop="name" label="姓名" width="100" />
        <el-table-column prop="dept" label="部門" width="120" />
        <el-table-column prop="normal" label="正常天數" width="95" align="right" />
        <el-table-column prop="late" label="遲到(次)" width="90" align="right" />
        <el-table-column prop="early" label="早退(次)" width="90" align="right" />
        <el-table-column prop="missed" label="未打卡" width="80" align="right" />
        <el-table-column prop="leave" label="請假(天)" width="90" align="right" />
        <el-table-column prop="hours" label="總工時" align="right" />
      </el-table>

      <!-- 請假統計 -->
      <el-table v-else-if="reportType === 'leave'" :data="leaveRows" stripe>
        <el-table-column prop="type" label="假別" width="150" />
        <el-table-column prop="count" label="核准件數" width="110" align="right" />
        <el-table-column prop="hours" label="總時數" width="110" align="right" />
        <el-table-column prop="days" label="折合天數" align="right" />
      </el-table>

      <!-- 加班統計 -->
      <el-table v-else-if="reportType === 'overtime'" :data="otRows" stripe>
        <el-table-column prop="empNo" label="員編" width="80" />
        <el-table-column prop="name" label="姓名" width="100" />
        <el-table-column prop="dept" label="部門" width="130" />
        <el-table-column prop="hours" label="加班總時數" width="110" align="right" />
        <el-table-column prop="payHours" label="換加班費(時)" width="120" align="right" />
        <el-table-column prop="compHours" label="換補休(時)" width="110" align="right" />
        <el-table-column label="法定上限狀態" width="130">
          <template #default="{ row }">
            <el-tag :type="row.hours > systemParams.otMonthlyLimit ? 'danger' : row.hours > 36 ? 'warning' : 'success'" size="small">
              {{ row.hours > systemParams.otMonthlyLimit ? '已超限' : row.hours > 36 ? '接近上限' : '正常' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>

      <!-- 部門薪資彙總 -->
      <el-table v-else :data="payrollRows" stripe>
        <el-table-column prop="dept" label="部門" />
        <el-table-column prop="count" label="人數" width="80" align="right" />
        <el-table-column label="應發總額" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.gross) }}</span></template></el-table-column>
        <el-table-column label="應扣總額" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.deduct) }}</span></template></el-table-column>
        <el-table-column label="實發總額" align="right"><template #default="{ row }"><b class="money">{{ fmtMoney(row.net) }}</b></template></el-table-column>
        <el-table-column label="雇主保險負擔" align="right"><template #default="{ row }"><span class="money">{{ fmtMoney(row.employer) }}</span></template></el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUserStore } from '@/stores/user'
import { TODAY, activeEmployees, subordinatesOf, deptName, getMonthAttendance, leaveTypes, leaveRequests, overtimeRequests, getPayslips, getEmp, departments, systemParams } from '@/mock/data'
import { fmtMoney, downloadCSV } from '@/utils/hr'

const user = useUserStore()
const reportType = ref<'attendance' | 'leave' | 'overtime' | 'payroll'>('attendance')
const month = ref(TODAY.subtract(1, 'month').format('YYYY-MM'))

const scope = computed(() => (user.role === 'manager' ? subordinatesOf(user.empId) : activeEmployees()))

const attRows = computed(() =>
  scope.value.map((e) => {
    const list = getMonthAttendance(e, month.value)
    const cnt = (s: string) => list.filter((x) => x.status === s).length
    return {
      empNo: e.empNo,
      name: e.name,
      dept: deptName(e.deptId),
      normal: cnt('正常'),
      late: cnt('遲到'),
      early: cnt('早退'),
      missed: cnt('未打卡') + cnt('曠職'),
      leave: cnt('請假'),
      hours: list.reduce((s, x) => s + x.workHours, 0).toFixed(1)
    }
  })
)

const leaveRows = computed(() => {
  const ids = new Set(scope.value.map((e) => e.id))
  return leaveTypes.map((lt) => {
    const list = leaveRequests.filter((l) => ids.has(l.empId) && l.status === '已核准' && l.code === lt.code && l.start.startsWith(month.value))
    const hours = list.reduce((s, l) => s + l.hours, 0)
    return { type: lt.name, count: list.length, hours, days: (hours / 8).toFixed(1) }
  }).filter((r) => r.count > 0)
})

const otRows = computed(() =>
  scope.value
    .map((e) => {
      const list = overtimeRequests.filter((o) => o.empId === e.id && o.status === '已核准' && o.date.startsWith(month.value))
      const hours = list.reduce((s, o) => s + o.hours, 0)
      return {
        empNo: e.empNo,
        name: e.name,
        dept: deptName(e.deptId),
        hours,
        payHours: list.filter((o) => o.compensation === '加班費').reduce((s, o) => s + o.hours, 0),
        compHours: list.filter((o) => o.compensation === '補休').reduce((s, o) => s + o.hours, 0)
      }
    })
    .filter((r) => r.hours > 0)
)

const payrollRows = computed(() => {
  const slips = getPayslips(month.value)
  return departments
    .map((d) => {
      const list = slips.filter((s) => getEmp(s.empId)?.deptId === d.id)
      return {
        dept: d.name,
        count: list.length,
        gross: list.reduce((s, x) => s + x.gross, 0),
        deduct: list.reduce((s, x) => s + x.totalDeduction, 0),
        net: list.reduce((s, x) => s + x.net, 0),
        employer: list.reduce((s, x) => s + x.employer.total, 0)
      }
    })
    .filter((r) => r.count > 0)
})

function exportCurrent() {
  if (reportType.value === 'attendance') {
    downloadCSV(`出勤月報_${month.value}.csv`, ['員編', '姓名', '部門', '正常', '遲到', '早退', '未打卡', '請假', '總工時'], attRows.value.map((r) => [r.empNo, r.name, r.dept, r.normal, r.late, r.early, r.missed, r.leave, r.hours]))
  } else if (reportType.value === 'leave') {
    downloadCSV(`請假統計_${month.value}.csv`, ['假別', '件數', '總時數', '折合天數'], leaveRows.value.map((r) => [r.type, r.count, r.hours, r.days]))
  } else if (reportType.value === 'overtime') {
    downloadCSV(`加班統計_${month.value}.csv`, ['員編', '姓名', '部門', '總時數', '加班費時數', '補休時數'], otRows.value.map((r) => [r.empNo, r.name, r.dept, r.hours, r.payHours, r.compHours]))
  } else {
    downloadCSV(`部門薪資彙總_${month.value}.csv`, ['部門', '人數', '應發總額', '應扣總額', '實發總額', '雇主負擔'], payrollRows.value.map((r) => [r.dept, r.count, r.gross, r.deduct, r.net, r.employer]))
  }
}
</script>
