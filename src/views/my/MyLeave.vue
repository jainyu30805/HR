<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>請假申請</h2>
        <div class="sub">特休採{{ systemParams.annualLeaveSystem }}，最小請假單位 1 小時</div>
      </div>
      <el-button type="primary" icon="Plus" @click="openApply()">我要請假</el-button>
    </div>

    <el-row :gutter="16">
      <el-col v-for="b in balances" :key="b.code" :xs="12" :sm="8" :md="4">
        <el-card shadow="never" class="card bal" @click="openApply(b.code)">
          <div class="name">{{ b.name }}</div>
          <div class="remain">{{ fmtH(b.remain) }}</div>
          <div class="muted">已用 {{ fmtH(b.used) }} / 共 {{ fmtH(b.total) }}</div>
          <div class="muted">到期日 {{ b.expire }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="card">
      <div class="toolbar">
        <el-radio-group v-model="statusFilter" size="small">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button value="待簽核">簽核中</el-radio-button>
          <el-radio-button value="已核准">已核准</el-radio-button>
          <el-radio-button value="駁回">駁回</el-radio-button>
          <el-radio-button value="已抽單">已抽單</el-radio-button>
        </el-radio-group>
      </div>
      <el-table :data="list" stripe>
        <el-table-column prop="id" label="單號" width="130" />
        <el-table-column label="假別" width="120">
          <template #default="{ row }">
            <el-tag :color="ltColor(row.code)" effect="dark" size="small" style="border: none">{{ leaveTypeName(row.code) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="請假期間" min-width="230">
          <template #default="{ row }">{{ row.start }} ~ {{ row.end }}</template>
        </el-table-column>
        <el-table-column label="時數" width="80"><template #default="{ row }">{{ row.hours }} h</template></el-table-column>
        <el-table-column prop="reason" label="事由" min-width="120" />
        <el-table-column label="代理人" width="90"><template #default="{ row }">{{ empName(row.agentId) }}</template></el-table-column>
        <el-table-column label="狀態" width="90"><template #default="{ row }"><StatusTag :status="row.status" /></template></el-table-column>
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="detail = row as LeaveRequest">明細</el-button>
            <el-button v-if="row.status === '待簽核'" link type="danger" size="small" @click="withdraw(row as LeaveRequest)">抽單</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 請假申請 -->
    <el-dialog v-model="dlg" title="請假申請" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="假別" prop="code">
          <el-select v-model="form.code" style="width: 100%">
            <el-option v-for="t in availableTypes" :key="t.code" :label="t.name" :value="t.code">
              <span>{{ t.name }}</span>
              <span class="opt-right">{{ t.quotaText }}・{{ t.payRatio === 1 ? '全薪' : t.payRatio === 0 ? '無薪' : '半薪' }}</span>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="請假期間" prop="range">
          <el-date-picker v-model="form.range" type="datetimerange" format="YYYY-MM-DD HH:mm" value-format="YYYY-MM-DD HH:mm"
            start-placeholder="開始" end-placeholder="結束" :default-time="[new Date(2000, 1, 1, 9), new Date(2000, 1, 1, 18)]" style="width: 100%" />
        </el-form-item>
        <el-form-item label="請假時數">
          <b style="font-size: 18px">{{ calcHours }}</b>&nbsp;小時
          <span class="muted" style="margin-left: 10px">（已自動扣除非工作日與午休）</span>
        </el-form-item>
        <el-form-item v-if="currentBalance" label="剩餘額度">
          <span :style="{ color: calcHours > currentBalance.remain ? '#F56C6C' : '#67C23A' }">
            {{ fmtH(currentBalance.remain) }}{{ calcHours > currentBalance.remain ? '（額度不足）' : '' }}
          </span>
        </el-form-item>
        <el-form-item label="職務代理人" prop="agentId">
          <el-select v-model="form.agentId" filterable style="width: 100%">
            <el-option v-for="e in colleagues" :key="e.id" :label="`${e.name}（${e.title}）`" :value="e.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="事由" prop="reason">
          <el-input v-model="form.reason" type="textarea" :rows="2" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item v-if="needAttach" label="證明文件">
          <el-upload action="#" :auto-upload="false" :limit="3">
            <el-button icon="Upload">上傳附件</el-button>
            <template #tip><div class="muted">此假別需檢附證明（如診斷書、喜帖、訃聞）</div></template>
          </el-upload>
        </el-form-item>
        <el-form-item label="簽核流程">
          <el-steps :active="0" finish-status="success" simple style="width: 100%">
            <el-step title="申請人" />
            <el-step v-for="a in previewChain" :key="a" :title="empName(a)" />
          </el-steps>
        </el-form-item>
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
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore } from '@/stores/user'
import StatusTag from '@/components/StatusTag.vue'
import ApprovalDrawer from '@/components/ApprovalDrawer.vue'
import { leaveRequests, leaveTypes, leaveTypeName, empName, getLeaveBalances, employees, getEmp, systemParams, workdaysBetween } from '@/mock/data'
import type { LeaveRequest } from '@/types/hr'

const user = useUserStore()
const statusFilter = ref('')
const detail = ref<LeaveRequest | null>(null)
const fmtH = (h: number) => (h % 8 === 0 ? `${h / 8} 天` : `${Math.floor(h / 8) ? Math.floor(h / 8) + ' 天 ' : ''}${h % 8} 時`)
const ltColor = (code: string) => leaveTypes.find((t) => t.code === code)?.color

const balances = computed(() => getLeaveBalances(user.emp))
const list = computed(() =>
  leaveRequests
    .filter((r) => r.empId === user.empId && (!statusFilter.value || r.status === statusFilter.value))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
)

const availableTypes = computed(() => leaveTypes.filter((t) => !(t.code === 'menstrual' && user.emp.gender !== '女')))
const colleagues = computed(() => employees.filter((e) => e.deptId === user.emp.deptId && e.id !== user.empId && e.status !== '離職'))

const dlg = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<{ code: string; range: [string, string] | []; agentId: string; reason: string }>({
  code: 'annual',
  range: [],
  agentId: '',
  reason: ''
})
const rules: FormRules = {
  code: [{ required: true, message: '請選擇假別' }],
  range: [{ required: true, message: '請選擇請假期間' }],
  agentId: [{ required: true, message: '請選擇職務代理人' }],
  reason: [{ required: true, message: '請填寫事由' }]
}

function openApply(code?: string) {
  const d = dayjs().add(1, 'day').format('YYYY-MM-DD')
  Object.assign(form, { code: code || 'annual', range: [`${d} 09:00`, `${d} 18:00`], agentId: colleagues.value[0]?.id || '', reason: '' })
  dlg.value = true
}

/** 計算請假時數：上班 09:00-18:00，扣除 12:00-13:00 午休與非工作日 */
const calcHours = computed(() => {
  if (!form.range || form.range.length !== 2) return 0
  const [s, e] = form.range.map((x) => dayjs(x))
  let total = 0
  for (const d of workdaysBetween(s, e)) {
    const ds = d.format('YYYY-MM-DD')
    const ws = dayjs(`${ds} 09:00`)
    const we = dayjs(`${ds} 18:00`)
    const a = s.isAfter(ws) ? s : ws
    const b = e.isBefore(we) ? e : we
    if (!b.isAfter(a)) continue
    let mins = b.diff(a, 'minute')
    const ls = dayjs(`${ds} 12:00`)
    const le = dayjs(`${ds} 13:00`)
    const ov = Math.max(0, Math.min(b.valueOf(), le.valueOf()) - Math.max(a.valueOf(), ls.valueOf()))
    mins -= ov / 60000
    total += mins
  }
  return Math.ceil(total / 60)
})
const currentBalance = computed(() => balances.value.find((b) => b.code === form.code))
const needAttach = computed(() => leaveTypes.find((t) => t.code === form.code)?.attachment)
const previewChain = computed(() => {
  const chain = [user.emp.managerId || 'E003']
  if (calcHours.value > 24) {
    const m2 = getEmp(chain[0])?.managerId
    if (m2) chain.push(m2)
  }
  return chain
})

async function submit() {
  await formRef.value?.validate()
  if (!calcHours.value) return ElMessage.error('請假時數為 0，請確認期間是否為工作日')
  if (currentBalance.value && calcHours.value > currentBalance.value.remain) return ElMessage.error('假別餘額不足，無法送出')
  const now = dayjs().format('YYYY-MM-DD HH:mm')
  leaveRequests.push({
    id: 'LV' + dayjs().format('YYMMHHmmss'),
    formType: 'leave',
    empId: user.empId,
    code: form.code,
    start: form.range[0]!,
    end: form.range[1]!,
    hours: calcHours.value,
    reason: form.reason,
    agentId: form.agentId,
    status: '待簽核',
    chain: previewChain.value,
    currentApproverId: previewChain.value[0],
    logs: [{ action: '送出申請', userId: user.empId, time: now, comment: '' }],
    createdAt: now
  })
  dlg.value = false
  ElMessage.success(`已送出，並通知代理人 ${empName(form.agentId)} 與主管 ${empName(previewChain.value[0])}`)
}

function withdraw(row: LeaveRequest) {
  ElMessageBox.confirm(`確定要抽回單號 ${row.id} 嗎？`, '抽單', { type: 'warning' }).then(() => {
    row.status = '已抽單'
    row.currentApproverId = null
    row.logs.push({ action: '抽單', userId: user.empId, time: dayjs().format('YYYY-MM-DD HH:mm'), comment: '' })
    ElMessage.success('已抽單')
  })
}
</script>

<style scoped>
.bal { cursor: pointer; transition: transform 0.15s; }
.bal:hover { transform: translateY(-2px); box-shadow: 0 4px 14px rgba(0,0,0,0.08); }
.bal .name { font-weight: 600; }
.bal .remain { font-size: 22px; font-weight: 700; color: var(--hr-primary); margin: 6px 0; }
.opt-right { float: right; color: #909399; font-size: 12px; }
</style>
