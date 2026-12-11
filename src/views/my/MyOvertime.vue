<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>加班申請</h2>
        <div class="sub">加班費依勞基法第 24 條計算；平日每小時工資 NT$ {{ hourly.toFixed(2) }}</div>
      </div>
      <el-button type="primary" icon="Plus" @click="openApply">申請加班</el-button>
    </div>

    <el-row :gutter="16">
      <el-col :xs="24" :md="8">
        <el-card shadow="never" class="card">
          <div class="muted">本月加班時數（上限 {{ systemParams.otMonthlyLimit }} 小時）</div>
          <div class="big">{{ monthHours }} <small>小時</small></div>
          <el-progress :percentage="Math.min(100, Math.round((monthHours / systemParams.otMonthlyLimit) * 100))" :status="monthHours > 40 ? 'exception' : ''" />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="8">
        <el-card shadow="never" class="card">
          <div class="muted">近 3 個月累計（上限 {{ systemParams.otQuarterLimit }} 小時）</div>
          <div class="big">{{ quarterHours }} <small>小時</small></div>
          <el-progress :percentage="Math.min(100, Math.round((quarterHours / systemParams.otQuarterLimit) * 100))" color="#E6A23C" />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="8">
        <el-card shadow="never" class="card">
          <div class="muted">補休餘額 / 本月預估加班費</div>
          <div class="big">{{ comp }} <small>小時</small> ／ <span class="money">${{ fmtMoney(monthPay) }}</span></div>
          <div class="muted">補休到期未休完者，依原加班日倍率折發加班費</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="card">
      <el-table :data="list" stripe>
        <el-table-column prop="id" label="單號" width="130" />
        <el-table-column prop="date" label="日期" width="110" />
        <el-table-column label="類別" width="130"><template #default="{ row }">{{ OT_TYPES[(row as OvertimeRequest).type] }}</template></el-table-column>
        <el-table-column label="時間" width="120"><template #default="{ row }">{{ row.start }} - {{ row.end }}</template></el-table-column>
        <el-table-column label="時數" width="70"><template #default="{ row }">{{ row.hours }}</template></el-table-column>
        <el-table-column prop="compensation" label="補償方式" width="90" />
        <el-table-column label="加班費" width="100" align="right">
          <template #default="{ row }">
            <span v-if="row.compensation === '加班費'" class="money">{{ fmtMoney(overtimePay(hourly, row.hours, row.type).amount) }}</span>
            <span v-else class="muted">補休 {{ row.hours }}h</span>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="事由" min-width="120" />
        <el-table-column label="狀態" width="90"><template #default="{ row }"><StatusTag :status="row.status" /></template></el-table-column>
        <el-table-column label="" width="70"><template #default="{ row }"><el-button link type="primary" size="small" @click="detail = row as OvertimeRequest">明細</el-button></template></el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dlg" title="加班申請" width="600px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="加班日期" prop="date">
          <el-date-picker v-model="form.date" value-format="YYYY-MM-DD" style="width: 100%" @change="detectType" />
        </el-form-item>
        <el-form-item label="加班類別">
          <el-radio-group v-model="form.type">
            <el-radio-button v-for="(v, k) in OT_TYPES" :key="k" :value="k">{{ v }}</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="時間" prop="start">
          <div class="flex" style="width: 100%">
            <el-time-select v-model="form.start" start="06:00" step="00:30" end="23:30" placeholder="開始" />
            <span>至</span>
            <el-time-select v-model="form.end" start="06:30" step="00:30" end="23:59" placeholder="結束" :min-time="form.start" />
          </div>
        </el-form-item>
        <el-form-item label="加班時數">
          <b style="font-size: 18px">{{ hours }}</b>&nbsp;小時
          <span v-if="form.type !== 'weekday' && hours >= 5" class="muted">（已扣除休息 1 小時）</span>
        </el-form-item>
        <el-form-item label="補償方式">
          <el-radio-group v-model="form.compensation">
            <el-radio value="加班費">加班費</el-radio>
            <el-radio value="補休">補休（1:1 換算）</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="事由" prop="reason">
          <el-input v-model="form.reason" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item v-if="form.compensation === '加班費' && hours" label="試算">
          <el-table :data="calc.segments" size="small" border style="width: 100%">
            <el-table-column prop="label" label="時段" />
            <el-table-column prop="hours" label="時數" width="60" />
            <el-table-column label="金額" width="100" align="right"><template #default="{ row }">{{ fmtMoney(row.amount) }}</template></el-table-column>
          </el-table>
          <div class="calc-total">合計 NT$ <b>{{ fmtMoney(calc.amount) }}</b></div>
        </el-form-item>
        <el-alert v-if="monthHours + hours > systemParams.otMonthlyLimit" type="error" :closable="false"
          :title="`送出後本月加班將達 ${monthHours + hours} 小時，超過法定上限 ${systemParams.otMonthlyLimit} 小時`" />
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" @click="submit">送出申請</el-button>
      </template>
    </el-dialog>

    <ApprovalDrawer v-model="detail" />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore } from '@/stores/user'
import StatusTag from '@/components/StatusTag.vue'
import ApprovalDrawer from '@/components/ApprovalDrawer.vue'
import { overtimeRequests, systemParams, isWorkday, holidayName, TODAY } from '@/mock/data'
import { OT_TYPES, overtimePay, hourlyWage, fmtMoney } from '@/utils/hr'
import type { OvertimeRequest, OvertimeType } from '@/types/hr'

const user = useUserStore()
const detail = ref<OvertimeRequest | null>(null)
const hourly = computed(() => hourlyWage(user.emp))
const mine = computed(() => overtimeRequests.filter((o) => o.empId === user.empId))
const list = computed(() => [...mine.value].sort((a, b) => (a.date < b.date ? 1 : -1)))
const valid = (o: OvertimeRequest) => o.status !== '駁回' && o.status !== '已抽單'
const monthHours = computed(() => mine.value.filter((o) => valid(o) && o.date.startsWith(TODAY.format('YYYY-MM'))).reduce((s, o) => s + o.hours, 0))
const quarterHours = computed(() => {
  const from = TODAY.subtract(2, 'month').startOf('month').format('YYYY-MM-DD')
  return mine.value.filter((o) => valid(o) && o.date >= from).reduce((s, o) => s + o.hours, 0)
})
const monthPay = computed(() =>
  mine.value
    .filter((o) => valid(o) && o.compensation === '加班費' && o.date.startsWith(TODAY.format('YYYY-MM')))
    .reduce((s, o) => s + overtimePay(hourly.value, o.hours, o.type).amount, 0)
)
const comp = computed(() => user.emp.compHours)

const dlg = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<{
  date: string
  type: OvertimeType
  start: string
  end: string
  compensation: '加班費' | '補休'
  reason: string
}>({ date: '', type: 'weekday', start: '18:30', end: '20:30', compensation: '加班費', reason: '' })
const rules: FormRules = {
  date: [{ required: true, message: '請選擇日期' }],
  start: [{ required: true, message: '請選擇時間' }],
  reason: [{ required: true, message: '請填寫事由' }]
}
function detectType() {
  if (!form.date) return
  if (holidayName(form.date)) form.type = 'holiday'
  else if (!isWorkday(form.date)) form.type = 'restday'
  else form.type = 'weekday'
  if (form.type === 'weekday') Object.assign(form, { start: '18:30', end: '20:30' })
  else Object.assign(form, { start: '09:00', end: '18:00' })
}
function openApply() {
  form.date = TODAY.format('YYYY-MM-DD')
  form.reason = ''
  detectType()
  dlg.value = true
}
const hours = computed(() => {
  if (!form.start || !form.end) return 0
  const toM = (s: string) => s.split(':').reduce((h, m) => h * 60 + Number(m), 0)
  let h = (toM(form.end) - toM(form.start)) / 60
  if (form.type !== 'weekday' && h >= 5) h -= 1
  return Math.max(0, Math.floor(h * 2) / 2)
})
const calc = computed(() => overtimePay(hourly.value, hours.value, form.type))

async function submit() {
  await formRef.value?.validate()
  if (!hours.value) return ElMessage.error('加班時數需大於 0')
  if (form.type === 'weekday' && hours.value > 4) return ElMessage.error('平日延長工時連同正常工時一日不得超過 12 小時（最多 4 小時）')
  if (monthHours.value + hours.value > systemParams.otMonthlyLimit) return ElMessage.error('超過每月加班上限，無法送出')
  const now = dayjs().format('YYYY-MM-DD HH:mm')
  const approver = user.emp.managerId || 'E003'
  overtimeRequests.push({
    id: 'OT' + dayjs().format('YYMMHHmmss'),
    formType: 'overtime',
    empId: user.empId,
    date: form.date,
    type: form.type,
    start: form.start,
    end: form.end,
    hours: hours.value,
    compensation: form.compensation,
    reason: form.reason,
    status: '待簽核',
    chain: [approver],
    currentApproverId: approver,
    logs: [{ action: '送出申請', userId: user.empId, time: now, comment: '' }],
    createdAt: now
  })
  dlg.value = false
  ElMessage.success('加班申請已送出')
}
</script>

<style scoped>
.big { font-size: 26px; font-weight: 700; margin: 8px 0; }
.big small { font-size: 13px; color: #909399; font-weight: 400; }
.calc-total { margin-top: 8px; text-align: right; width: 100%; }
.calc-total b { font-size: 18px; color: #F56C6C; }
</style>
