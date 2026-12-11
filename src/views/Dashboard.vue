<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>{{ greeting }}，{{ user.emp.name }} 👋</h2>
        <div class="sub">{{ TODAY.format('YYYY 年 M 月 D 日 dddd') }}・{{ deptName(user.emp.deptId) }} {{ user.emp.title }}</div>
      </div>
    </div>

    <!-- 主管 / HR 統計 -->
    <el-row v-if="isMgr" :gutter="16">
      <el-col v-for="s in stats" :key="s.label" :xs="12" :sm="12" :md="6">
        <el-card class="card" shadow="never">
          <div class="stat-card">
            <div class="icon" :style="{ background: s.color }"><el-icon><component :is="s.icon" /></el-icon></div>
            <div>
              <div class="label">{{ s.label }}</div>
              <div class="value">{{ s.value }}<small>{{ s.unit }}</small></div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <!-- 打卡 -->
      <el-col :xs="24" :md="8">
        <el-card class="card punch-card" shadow="never">
          <div class="clock">{{ now.format('HH:mm:ss') }}</div>
          <div class="muted center">今日班別：{{ today.shift.name }} {{ today.shift.start }} - {{ today.shift.end }}
            <span v-if="today.shift.flex">（彈性 {{ today.shift.flex }} 分鐘）</span></div>
          <el-row class="punch-times" :gutter="10">
            <el-col :span="12">
              <div class="pt-label">上班</div>
              <div class="pt-value">{{ punchIn || '--:--' }}</div>
            </el-col>
            <el-col :span="12">
              <div class="pt-label">下班</div>
              <div class="pt-value">{{ punchOut || '--:--' }}</div>
            </el-col>
          </el-row>
          <div class="punch-btns">
            <el-button type="primary" size="large" round :disabled="!!punchIn || !workday" @click="punch('in')">
              <el-icon><Sunrise /></el-icon>&nbsp;上班打卡
            </el-button>
            <el-button type="success" size="large" round :disabled="!punchIn || !workday" @click="punch('out')">
              <el-icon><Sunset /></el-icon>&nbsp;下班打卡
            </el-button>
          </div>
          <div class="muted center">
            <el-icon><Location /></el-icon> 台北總部（距離約 35 公尺・GPS 範圍內）
          </div>
          <el-alert v-if="!workday" type="info" :closable="false" class="mt" :title="`今天是${holidayName(TODAY) || '休息日'}，不需打卡`" />
        </el-card>

        <el-card class="card" shadow="never">
          <template #header>
            <div class="between">我的假別餘額 <el-button link type="primary" @click="router.push('/my/leave')">請假</el-button></div>
          </template>
          <div v-for="b in balances" :key="b.code" class="balance-row">
            <div class="between">
              <span>{{ b.name }}</span>
              <span><b>{{ (b.remain / 8).toFixed(1) }}</b> / {{ (b.total / 8).toFixed(1) }} 天</span>
            </div>
            <el-progress :percentage="b.total ? Math.round((b.remain / b.total) * 100) : 0" :show-text="false" :stroke-width="6" />
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="16">
        <el-row :gutter="16">
          <el-col :xs="24" :lg="isMgr ? 12 : 24">
            <el-card class="card" shadow="never">
              <template #header>
                <div class="between">我的申請 <el-tag size="small" type="warning">{{ myPending.length }} 筆簽核中</el-tag></div>
              </template>
              <el-empty v-if="!myRecent.length" :image-size="60" description="尚無申請紀錄" />
              <div v-for="r in myRecent" :key="r.id" class="list-row">
                <div>
                  <div>{{ r.title }}</div>
                  <div class="muted">{{ r.desc }}</div>
                </div>
                <StatusTag :status="r.status" />
              </div>
            </el-card>
          </el-col>
          <el-col v-if="isMgr" :xs="24" :lg="12">
            <el-card class="card" shadow="never">
              <template #header>
                <div class="between">待我簽核
                  <el-button link type="primary" @click="router.push('/approvals')">前往簽核中心 →</el-button></div>
              </template>
              <el-empty v-if="!user.pendingApprovals.length" :image-size="60" description="目前沒有待簽核單據" />
              <div v-for="r in user.pendingApprovals.slice(0, 5)" :key="r.id" class="list-row">
                <EmpCell :id="r.empId" :size="28" />
                <div class="text-right">
                  <div>{{ formTitle(r) }}</div>
                  <div class="muted">{{ r.createdAt }}</div>
                </div>
              </div>
            </el-card>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col v-if="isMgr" :xs="24" :lg="12">
            <el-card class="card" shadow="never">
              <template #header>今日出勤狀況（{{ scopeLabel }}）</template>
              <EChart :option="attendanceOption" height="260px" />
            </el-card>
          </el-col>
          <el-col :xs="24" :lg="isMgr ? 12 : 24">
            <el-card class="card" shadow="never">
              <template #header>本週請假同仁（{{ deptName(user.emp.deptId) }}）</template>
              <el-empty v-if="!teamLeaves.length" :image-size="60" description="本週部門無人請假" />
              <div v-for="l in teamLeaves" :key="l.id" class="list-row">
                <EmpCell :id="l.empId" :size="28" :show-dept="false" />
                <div class="text-right">
                  <el-tag size="small" effect="plain">{{ leaveTypeName(l.code) }}</el-tag>
                  <div class="muted">{{ l.start.slice(5) }} ~ {{ l.end.slice(5) }}</div>
                </div>
              </div>
            </el-card>
          </el-col>
        </el-row>

        <el-card class="card" shadow="never">
          <template #header>公司公告</template>
          <el-collapse accordion>
            <el-collapse-item v-for="a in announcements" :key="a.id" :name="a.id">
              <template #title>
                <div class="flex ann-title">
                  <el-tag v-if="a.top" size="small" type="danger" effect="dark">置頂</el-tag>
                  <span>{{ a.title }}</span>
                  <span class="muted">{{ a.date }}・{{ a.author }}</span>
                </div>
              </template>
              <div class="ann-content">{{ a.content }}</div>
            </el-collapse-item>
          </el-collapse>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { EChartsOption } from 'echarts'
import { useUserStore } from '@/stores/user'
import EChart from '@/components/EChart.vue'
import EmpCell from '@/components/EmpCell.vue'
import StatusTag from '@/components/StatusTag.vue'
import {
  TODAY, deptName, leaveTypeName, getLeaveBalances, getDailyAttendance, isWorkday, holidayName,
  leaveRequests, overtimeRequests, correctionRequests, announcements, activeEmployees, subordinatesOf, auditLogs
} from '@/mock/data'
import { OT_TYPES } from '@/utils/hr'
import type { ApprovalRequest } from '@/types/hr'

const router = useRouter()
const user = useUserStore()
const now = ref(dayjs())
const timer = setInterval(() => (now.value = dayjs()), 1000)
onBeforeUnmount(() => clearInterval(timer))

const greeting = computed(() => {
  const h = now.value.hour()
  return h < 12 ? '早安' : h < 18 ? '午安' : '晚安'
})
const isMgr = computed(() => ['manager', 'hr', 'executive'].includes(user.role))
const workday = isWorkday(TODAY)
const today = getDailyAttendance(user.emp, TODAY)
const punchIn = ref(today.in)
const punchOut = ref(today.out)

function punch(type: 'in' | 'out') {
  const t = dayjs().format('HH:mm')
  ElMessageBox.confirm(
    `打卡時間：${t}<br/>定位：25.0797, 121.5753（台北總部，誤差 15 公尺）<br/>IP：210.61.12.88`,
    type === 'in' ? '確認上班打卡' : '確認下班打卡',
    { dangerouslyUseHTMLString: true, confirmButtonText: '打卡', type: 'info' }
  ).then(() => {
    if (type === 'in') punchIn.value = t
    else punchOut.value = t
    auditLogs.unshift({ id: Date.now(), time: dayjs().format('YYYY-MM-DD HH:mm:ss'), userId: user.empId, action: type === 'in' ? '上班打卡' : '下班打卡', module: '出勤', type: 'create', target: '', ip: '210.61.12.88', detail: 'Web 打卡' })
    ElMessage.success(`${type === 'in' ? '上班' : '下班'}打卡成功 ${t}`)
  })
}

const balances = computed(() => getLeaveBalances(user.emp).slice(0, 4))

const formTitle = (r: ApprovalRequest) =>
  r.formType === 'leave' ? `${leaveTypeName(r.code)} ${r.hours} 小時` : r.formType === 'overtime' ? `加班 ${r.hours} 小時` : `補卡（${r.punchType}）`

const myAll = computed(() =>
  [
    ...leaveRequests.filter((r) => r.empId === user.empId).map((r) => ({ ...r, title: `${leaveTypeName(r.code)} ${r.hours} 小時`, desc: `${r.start} ~ ${r.end.slice(11)}` })),
    ...overtimeRequests.filter((r) => r.empId === user.empId).map((r) => ({ ...r, title: `${OT_TYPES[r.type]} ${r.hours} 小時`, desc: `${r.date} ${r.start}-${r.end}・${r.compensation}` })),
    ...correctionRequests.filter((r) => r.empId === user.empId).map((r) => ({ ...r, title: `補卡（${r.punchType} ${r.time}）`, desc: r.date }))
  ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
)
const myRecent = computed(() => myAll.value.slice(0, 5))
const myPending = computed(() => myAll.value.filter((r) => r.status === '待簽核'))

const scope = computed(() => (user.role === 'manager' ? subordinatesOf(user.empId) : activeEmployees()))
const scopeLabel = computed(() => (user.role === 'manager' ? `部屬 ${scope.value.length} 人` : `全公司 ${scope.value.length} 人`))
const todayList = computed(() => scope.value.map((e) => getDailyAttendance(e, TODAY)))
const countBy = (s: string | string[]) => todayList.value.filter((a) => (Array.isArray(s) ? s.includes(a.status) : a.status === s)).length

const stats = computed(() => [
  { label: user.role === 'manager' ? '部屬人數' : '在職人數', value: scope.value.length, unit: '人', icon: 'UserFilled', color: '#3a6df0' },
  { label: '今日已出勤', value: countBy(['正常', '遲到', '早退', '上班中', '未打卡']), unit: '人', icon: 'CircleCheck', color: '#67C23A' },
  { label: '今日請假', value: countBy('請假'), unit: '人', icon: 'Suitcase', color: '#E6A23C' },
  { label: '待簽核單據', value: user.pendingApprovals.length, unit: '筆', icon: 'Stamp', color: '#F56C6C' }
])

const attendanceOption = computed<EChartsOption>(() => {
  const groups: Record<string, string[]> = { 正常: ['正常', '上班中'], 遲到: ['遲到'], 早退: ['早退'], 請假: ['請假'], 未打卡: ['未打卡', '曠職', '尚未上班'], 休假: ['休息日', '國定假日', '留職停薪'] }
  const colors = ['#67C23A', '#E6A23C', '#F2C55C', '#409EFF', '#F56C6C', '#C0C4CC']
  return {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    color: colors,
    series: [{
      type: 'pie', radius: ['45%', '70%'], center: ['50%', '45%'], label: { formatter: '{b}\n{c} 人' },
      data: Object.entries(groups).map(([name, s]) => ({ name, value: countBy(s) })).filter((d) => d.value)
    }]
  }
})

const teamLeaves = computed(() => {
  const ws = TODAY.startOf('week').format('YYYY-MM-DD')
  const we = TODAY.endOf('week').format('YYYY-MM-DD')
  const deptEmpIds = activeEmployees().filter((e) => e.deptId === user.emp.deptId).map((e) => e.id)
  return leaveRequests.filter((l) => deptEmpIds.includes(l.empId) && l.status !== '駁回' && l.start.slice(0, 10) <= we && l.end.slice(0, 10) >= ws)
})
</script>

<style scoped>
.punch-card { text-align: center; }
.clock { font-size: 44px; font-weight: 700; font-family: Consolas, monospace; color: var(--hr-primary); }
.center { text-align: center; }
.punch-times { margin: 20px 0; }
.pt-label { color: #909399; font-size: 13px; }
.pt-value { font-size: 24px; font-weight: 600; }
.punch-btns { display: flex; justify-content: center; gap: 12px; margin-bottom: 14px; }
.balance-row { margin-bottom: 14px; font-size: 14px; }
.balance-row .el-progress { margin-top: 6px; }
.list-row { display: flex; justify-content: space-between; align-items: center; padding: 9px 0; border-bottom: 1px solid #f2f2f2; font-size: 14px; }
.list-row:last-child { border-bottom: none; }
.ann-title { gap: 10px; }
.ann-content { color: #606266; line-height: 1.8; }
</style>
