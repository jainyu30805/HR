<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>我的出勤</h2>
        <div class="sub">出勤紀錄逐日記載至分鐘，依勞基法第 30 條保存 5 年</div>
      </div>
      <div class="flex">
        <el-date-picker v-model="month" type="month" :clearable="false" value-format="YYYY-MM" />
        <el-button type="primary" icon="EditPen" @click="openCorrection()">補卡申請</el-button>
        <el-button icon="Printer" @click="print">列印</el-button>
      </div>
    </div>

    <el-row :gutter="16">
      <el-col v-for="s in summary" :key="s.label" :xs="12" :sm="8" :md="4">
        <el-card shadow="never" class="card mini-stat">
          <div class="label">{{ s.label }}</div>
          <div class="value" :style="{ color: s.color }">{{ s.value }}<small>{{ s.unit }}</small></div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="月曆檢視" name="cal">
          <el-calendar v-model="calDate">
            <template #header>
              <b>{{ dayjs(calDate).format('YYYY 年 MM 月') }}</b>
            </template>
            <template #date-cell="{ data }">
              <div class="cell" :class="{ other: data.type !== 'current-month' }">
                <div class="d">{{ data.day.slice(-2) }}</div>
                <template v-if="data.type === 'current-month' && byDate[data.day]">
                  <template v-if="byDate[data.day].in">
                    <div class="t">{{ byDate[data.day].in }} - {{ byDate[data.day].out || '??:??' }}</div>
                  </template>
                  <StatusTag v-if="showTag(byDate[data.day].status)" :status="byDate[data.day].status" />
                  <div v-if="byDate[data.day].note" class="note">{{ byDate[data.day].note }}</div>
                </template>
              </div>
            </template>
          </el-calendar>
        </el-tab-pane>
        <el-tab-pane label="列表檢視" name="list">
          <el-table :data="records" size="small" stripe>
            <el-table-column label="日期" width="130">
              <template #default="{ row }">{{ row.date }}（{{ dayjs(row.date).format('dd') }}）</template>
            </el-table-column>
            <el-table-column label="班別" width="160">
              <template #default="{ row }">{{ row.shift.name }} {{ row.shift.start }}-{{ row.shift.end }}</template>
            </el-table-column>
            <el-table-column prop="in" label="上班" width="90" />
            <el-table-column prop="out" label="下班" width="90" />
            <el-table-column label="工時" width="80">
              <template #default="{ row }">{{ row.workHours || '' }}</template>
            </el-table-column>
            <el-table-column label="狀態" width="100">
              <template #default="{ row }"><StatusTag :status="row.status" /></template>
            </el-table-column>
            <el-table-column prop="note" label="備註" />
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button v-if="['未打卡', '遲到', '早退', '曠職'].includes(row.status)" link type="primary" size="small" @click="openCorrection(row as DailyAttendance)">補卡</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="補卡紀錄" name="corr">
          <el-table :data="myCorrections" size="small">
            <el-table-column prop="id" label="單號" width="130" />
            <el-table-column prop="date" label="日期" width="120" />
            <el-table-column prop="punchType" label="類別" width="80" />
            <el-table-column prop="time" label="補登時間" width="100" />
            <el-table-column prop="reason" label="原因" />
            <el-table-column label="狀態" width="100"><template #default="{ row }"><StatusTag :status="row.status" /></template></el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="dlg" title="補卡申請" width="460px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="日期" prop="date">
          <el-date-picker v-model="form.date" value-format="YYYY-MM-DD" :disabled-date="(d: Date) => d > new Date()" style="width: 100%" />
        </el-form-item>
        <el-form-item label="類別" prop="punchType">
          <el-radio-group v-model="form.punchType">
            <el-radio-button value="上班">上班</el-radio-button>
            <el-radio-button value="下班">下班</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="時間" prop="time">
          <el-time-select v-model="form.time" start="06:00" step="00:05" end="23:55" style="width: 100%" />
        </el-form-item>
        <el-form-item label="原因" prop="reason">
          <el-select v-model="form.reason" allow-create filterable style="width: 100%">
            <el-option v-for="r in ['忘記打卡', '手機沒電', '外出拜訪客戶', 'GPS 定位失敗', '系統異常']" :key="r" :value="r" />
          </el-select>
        </el-form-item>
        <el-alert type="info" :closable="false" title="補卡需經直屬主管簽核後生效，系統將保留原始打卡紀錄。" />
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" @click="submit">送出</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore } from '@/stores/user'
import StatusTag from '@/components/StatusTag.vue'
import { TODAY, getMonthAttendance, correctionRequests } from '@/mock/data'
import type { DailyAttendance } from '@/types/hr'

const user = useUserStore()
const month = ref(TODAY.format('YYYY-MM'))
const calDate = ref(TODAY.toDate())
const tab = ref('cal')
watch(month, (m) => (calDate.value = dayjs(m + '-01').toDate()))
watch(calDate, (d) => (month.value = dayjs(d).format('YYYY-MM')))

const records = computed(() => getMonthAttendance(user.emp, month.value).filter((r) => r.status !== '未到'))
const byDate = computed<Record<string, DailyAttendance>>(() =>
  Object.fromEntries(getMonthAttendance(user.emp, month.value).map((r) => [r.date, r]))
)
const showTag = (s: string) => !['正常', '休息日', '未到'].includes(s)
const cnt = (s: string) => records.value.filter((r) => r.status === s).length

const summary = computed(() => {
  const work = records.value.filter((r) => r.in)
  return [
    { label: '應出勤', value: records.value.filter((r) => !['休息日', '國定假日', '非在職'].includes(r.status)).length, unit: '天', color: '#303133' },
    { label: '實際出勤', value: work.length, unit: '天', color: '#67C23A' },
    { label: '總工時', value: work.reduce((s, r) => s + r.workHours, 0).toFixed(1), unit: '時', color: '#409EFF' },
    { label: '遲到 / 早退', value: `${cnt('遲到')} / ${cnt('早退')}`, unit: '次', color: '#E6A23C' },
    { label: '未打卡 / 曠職', value: `${cnt('未打卡')} / ${cnt('曠職')}`, unit: '次', color: '#F56C6C' },
    { label: '請假', value: cnt('請假'), unit: '天', color: '#909399' }
  ]
})

const myCorrections = computed(() => correctionRequests.filter((c) => c.empId === user.empId))

const dlg = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<{ date: string; punchType: '上班' | '下班'; time: string; reason: string }>({
  date: '',
  punchType: '下班',
  time: '18:00',
  reason: '忘記打卡'
})
const rules: FormRules = {
  date: [{ required: true, message: '請選擇日期' }],
  time: [{ required: true, message: '請選擇時間' }],
  reason: [{ required: true, message: '請填寫原因' }]
}
function openCorrection(row?: DailyAttendance) {
  form.date = row?.date || TODAY.format('YYYY-MM-DD')
  form.punchType = row && !row.in ? '上班' : '下班'
  dlg.value = true
}
async function submit() {
  await formRef.value?.validate()
  const emp = user.emp
  correctionRequests.unshift({
    id: 'CR' + dayjs().format('YYMMHHmmss'),
    formType: 'correction',
    empId: emp.id,
    ...form,
    status: '待簽核',
    chain: emp.managerId ? [emp.managerId] : ['E003'],
    currentApproverId: emp.managerId || 'E003',
    logs: [{ action: '送出申請', userId: emp.id, time: dayjs().format('YYYY-MM-DD HH:mm'), comment: '' }],
    createdAt: dayjs().format('YYYY-MM-DD HH:mm')
  })
  dlg.value = false
  tab.value = 'corr'
  ElMessage.success('補卡申請已送出，等待主管簽核')
}
const print = () => window.print()
</script>

<style scoped>
.mini-stat .label { color: #909399; font-size: 13px; }
.mini-stat .value { font-size: 22px; font-weight: 700; margin-top: 4px; }
.mini-stat .value small { font-size: 12px; color: #909399; font-weight: 400; margin-left: 2px; }
.cell { height: 100%; font-size: 12px; display: flex; flex-direction: column; gap: 3px; }
.cell.other { opacity: 0.35; }
.cell .d { font-weight: 600; font-size: 14px; }
.cell .t { color: #606266; }
.cell .note { color: #909399; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
:deep(.el-calendar-table .el-calendar-day) { height: 92px; }
</style>
