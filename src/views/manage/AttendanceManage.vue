<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>出勤管理</h2>
        <div class="sub">{{ user.role === 'manager' ? '檢視所屬部門同仁每日出勤狀況' : '全公司每日出勤監控與異常修正' }}</div>
      </div>
      <el-button icon="Download" @click="exportCsv">匯出出勤紀錄</el-button>
    </div>

    <el-row :gutter="16">
      <el-col v-for="s in stats" :key="s.label" :xs="12" :sm="8" :md="4">
        <el-card shadow="never" class="card mini">
          <div class="muted">{{ s.label }}</div>
          <div class="val" :style="{ color: s.color }">{{ s.value }} <small>人</small></div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="card">
      <div class="toolbar">
        <el-date-picker v-model="date" type="date" value-format="YYYY-MM-DD" :clearable="false" style="width: 150px" />
        <el-select v-model="deptId" clearable placeholder="全部部門" style="width: 160px">
          <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-select v-model="statusFilter" clearable placeholder="全部狀態" style="width: 140px">
          <el-option v-for="s in ['正常', '上班中', '遲到', '早退', '未打卡', '曠職', '請假']" :key="s" :value="s" />
        </el-select>
        <el-checkbox v-model="onlyAbnormal">只看異常（遲到／早退／未打卡／曠職）</el-checkbox>
        <el-input v-model="kw" placeholder="搜尋姓名或員編" clearable style="width: 180px" prefix-icon="Search" />
      </div>

      <el-table :data="filtered" stripe>
        <el-table-column label="員工" min-width="160">
          <template #default="{ row }"><EmpCell :id="row.empId" :size="28" link /></template>
        </el-table-column>
        <el-table-column label="班別" width="150">
          <template #default="{ row }">{{ row.shift.name }} {{ row.shift.start }}-{{ row.shift.end }}</template>
        </el-table-column>
        <el-table-column prop="in" label="上班時間" width="100" />
        <el-table-column prop="out" label="下班時間" width="100" />
        <el-table-column label="工時" width="80">
          <template #default="{ row }">{{ row.workHours ? row.workHours + ' h' : '—' }}</template>
        </el-table-column>
        <el-table-column label="狀態" width="100">
          <template #default="{ row }"><StatusTag :status="row.status" /></template>
        </el-table-column>
        <el-table-column prop="note" label="備註" min-width="140" />
        <el-table-column v-if="user.role === 'hr'" label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openFix(row as DailyAttendance)">修正</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dlg" title="HR 出勤異常修正" width="440px">
      <el-form :model="fixForm" label-width="90px">
        <el-form-item label="員工">{{ empName(fixForm.empId) }}（{{ date }}）</el-form-item>
        <el-form-item label="上班時間"><el-time-select v-model="fixForm.in" start="06:00" step="00:05" end="23:55" style="width: 100%" /></el-form-item>
        <el-form-item label="下班時間"><el-time-select v-model="fixForm.out" start="06:00" step="00:05" end="23:55" style="width: 100%" /></el-form-item>
        <el-form-item label="修正狀態">
          <el-select v-model="fixForm.status" style="width: 100%">
            <el-option v-for="s in ['正常', '請假', '遲到', '早退', '曠職']" :key="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="修正原因"><el-input v-model="fixForm.note" placeholder="請填寫修正原因（將寫入稽核紀錄）" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" @click="saveFix">儲存修正</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import EmpCell from '@/components/EmpCell.vue'
import StatusTag from '@/components/StatusTag.vue'
import { TODAY, departments, activeEmployees, subordinatesOf, getDailyAttendance, getEmp, empName, deptName, auditLogs } from '@/mock/data'
import { downloadCSV } from '@/utils/hr'
import type { DailyAttendance } from '@/types/hr'

const user = useUserStore()
const date = ref(TODAY.format('YYYY-MM-DD'))
const deptId = ref('')
const statusFilter = ref('')
const onlyAbnormal = ref(false)
const kw = ref('')
const overrides = reactive<Record<string, Partial<DailyAttendance>>>({})

const scope = computed(() => (user.role === 'manager' ? subordinatesOf(user.empId) : activeEmployees()))

const records = computed<DailyAttendance[]>(() =>
  scope.value.map((e) => {
    const k = `${date.value}_${e.id}`
    const base = getDailyAttendance(e, date.value)
    return overrides[k] ? { ...base, ...overrides[k] } : base
  })
)

const abnormalStatuses = ['遲到', '早退', '未打卡', '曠職']
const cnt = (s: string | string[]) => records.value.filter((r) => (Array.isArray(s) ? s.includes(r.status) : r.status === s)).length
const stats = computed(() => [
  { label: '應出勤', value: records.value.length, color: '#303133' },
  { label: '正常 / 上班中', value: cnt(['正常', '上班中']), color: '#67C23A' },
  { label: '遲到 / 早退', value: cnt(['遲到', '早退']), color: '#E6A23C' },
  { label: '未打卡 / 曠職', value: cnt(['未打卡', '曠職']), color: '#F56C6C' },
  { label: '請假', value: cnt('請假'), color: '#409EFF' },
  { label: '休假 / 未上班', value: cnt(['休息日', '國定假日', '尚未上班']), color: '#909399' }
])

const filtered = computed(() =>
  records.value.filter((r) => {
    const e = getEmp(r.empId)!
    if (deptId.value && e.deptId !== deptId.value) return false
    if (statusFilter.value && r.status !== statusFilter.value) return false
    if (onlyAbnormal.value && !abnormalStatuses.includes(r.status)) return false
    if (kw.value && !e.name.includes(kw.value) && !e.empNo.toLowerCase().includes(kw.value.toLowerCase())) return false
    return true
  })
)

const dlg = ref(false)
const fixForm = reactive({ empId: '', in: '', out: '', status: '正常', note: '' })
function openFix(row: DailyAttendance) {
  Object.assign(fixForm, { empId: row.empId, in: row.in || '09:00', out: row.out || '18:00', status: row.status, note: row.note || '' })
  dlg.value = true
}
function saveFix() {
  if (!fixForm.note.trim()) return ElMessage.error('請填寫修正原因')
  overrides[`${date.value}_${fixForm.empId}`] = { in: fixForm.in, out: fixForm.out, status: fixForm.status, note: `[HR修正] ${fixForm.note}` }
  auditLogs.unshift({ id: Date.now(), time: dayjs().format('YYYY-MM-DD HH:mm:ss'), userId: user.empId, action: '修正出勤紀錄', module: '出勤', type: 'update', target: empName(fixForm.empId), ip: '210.61.12.88', detail: `${date.value} → ${fixForm.status} (${fixForm.note})` })
  dlg.value = false
  ElMessage.success('出勤紀錄已修正')
}

function exportCsv() {
  downloadCSV(
    `出勤紀錄_${date.value}.csv`,
    ['員工編號', '姓名', '部門', '日期', '班別', '上班', '下班', '工時', '狀態', '備註'],
    filtered.value.map((r) => {
      const e = getEmp(r.empId)!
      return [e.empNo, e.name, deptName(e.deptId), r.date, r.shift.name, r.in, r.out, r.workHours, r.status, r.note]
    })
  )
}
</script>

<style scoped>
.mini .val { font-size: 22px; font-weight: 700; margin-top: 4px; }
.mini .val small { font-size: 12px; color: #909399; font-weight: 400; }
</style>
