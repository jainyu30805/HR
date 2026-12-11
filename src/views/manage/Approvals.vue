<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>簽核中心</h2>
        <div class="sub">集中處理請假、加班與補卡申請；駁回時需填寫原因</div>
      </div>
      <div v-if="tab === 'pending' && selected.length" class="flex">
        <el-button type="success" icon="Check" @click="batchApprove">批次核准（{{ selected.length }}）</el-button>
      </div>
    </div>

    <el-card shadow="never" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane :label="`待簽核 (${pendingList.length})`" name="pending" />
        <el-tab-pane label="已處理紀錄" name="done" />
      </el-tabs>

      <div class="toolbar">
        <el-radio-group v-model="typeFilter" size="small">
          <el-radio-button value="">全部類型</el-radio-button>
          <el-radio-button value="leave">請假</el-radio-button>
          <el-radio-button value="overtime">加班</el-radio-button>
          <el-radio-button value="correction">補卡</el-radio-button>
        </el-radio-group>
        <el-input v-model="kw" placeholder="搜尋申請人姓名或單號" clearable style="width: 220px" prefix-icon="Search" />
      </div>

      <el-table :data="list" stripe @selection-change="(v) => (selected = v)">
        <el-table-column v-if="tab === 'pending'" type="selection" width="45" />
        <el-table-column prop="id" label="單號" width="130" />
        <el-table-column label="申請人" width="160">
          <template #default="{ row }"><EmpCell :id="row.empId" :size="28" /></template>
        </el-table-column>
        <el-table-column label="表單類型" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="formTag(row.formType)">{{ formLabel(row as ApprovalRequest) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="申請內容" min-width="220">
          <template #default="{ row }">{{ contentText(row as ApprovalRequest) }}</template>
        </el-table-column>
        <el-table-column prop="reason" label="事由" min-width="130" show-overflow-tooltip />
        <el-table-column prop="createdAt" label="申請時間" width="140" />
        <el-table-column label="狀態" width="90"><template #default="{ row }"><StatusTag :status="row.status" /></template></el-table-column>
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <template v-if="tab === 'pending'">
              <el-button link type="success" size="small" @click="approve(row as ApprovalRequest)">核准</el-button>
              <el-button link type="danger" size="small" @click="reject(row as ApprovalRequest)">駁回</el-button>
            </template>
            <el-button link type="primary" size="small" @click="detail = row as ApprovalRequest">明細</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <ApprovalDrawer v-model="detail" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import EmpCell from '@/components/EmpCell.vue'
import StatusTag from '@/components/StatusTag.vue'
import ApprovalDrawer from '@/components/ApprovalDrawer.vue'
import { leaveRequests, overtimeRequests, correctionRequests, leaveTypeName, empName, auditLogs } from '@/mock/data'
import { OT_TYPES } from '@/utils/hr'
import type { ApprovalRequest, FormType } from '@/types/hr'

const user = useUserStore()
const tab = ref<'pending' | 'done'>('pending')
const typeFilter = ref('')
const kw = ref('')
const selected = ref<ApprovalRequest[]>([])
const detail = ref<ApprovalRequest | null>(null)

const allForms = computed<ApprovalRequest[]>(() => [...leaveRequests, ...overtimeRequests, ...correctionRequests])

const pendingList = computed(() =>
  user.pendingApprovals.filter(
    (r) =>
      (!typeFilter.value || r.formType === typeFilter.value) &&
      (!kw.value || r.id.includes(kw.value) || empName(r.empId).includes(kw.value))
  )
)

const doneList = computed(() =>
  allForms.value
    .filter(
      (r) =>
        r.status !== '待簽核' &&
        (user.role === 'hr' || r.chain?.includes(user.empId)) &&
        (!typeFilter.value || r.formType === typeFilter.value) &&
        (!kw.value || r.id.includes(kw.value) || empName(r.empId).includes(kw.value))
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
)

const list = computed(() => (tab.value === 'pending' ? pendingList.value : doneList.value))

const formTag = (t: FormType) => (t === 'leave' ? 'primary' : t === 'overtime' ? 'warning' : 'info')
const formLabel = (r: ApprovalRequest) => (r.formType === 'leave' ? leaveTypeName(r.code) : r.formType === 'overtime' ? '加班' : '補卡')
const contentText = (r: ApprovalRequest) => {
  if (r.formType === 'leave') return `${r.start} ~ ${r.end.slice(5)}（${r.hours}h）`
  if (r.formType === 'overtime') return `${r.date} ${r.start}-${r.end}（${OT_TYPES[r.type]} ${r.hours}h・${r.compensation}）`
  return `${r.date} ${r.punchType} ${r.time}`
}

function doApprove(r: ApprovalRequest, comment = '同意') {
  const now = dayjs().format('YYYY-MM-DD HH:mm')
  r.logs.push({ action: '核准', userId: user.empId, time: now, comment })
  const idx = r.currentApproverId ? r.chain.indexOf(r.currentApproverId) : -1
  if (idx >= 0 && idx + 1 < r.chain.length && user.role !== 'hr') {
    r.currentApproverId = r.chain[idx + 1]
  } else {
    r.status = '已核准'
    r.currentApproverId = null
  }
  auditLogs.unshift({ id: Date.now(), time: dayjs().format('YYYY-MM-DD HH:mm:ss'), userId: user.empId, action: `核准${formLabel(r)}單`, module: '簽核', type: 'approve', target: `${empName(r.empId)} (${r.id})`, ip: '210.61.12.88', detail: comment })
}

function approve(row: ApprovalRequest) {
  ElMessageBox.prompt('簽核意見（選填）', `核准 ${empName(row.empId)} 的申請`, { inputPlaceholder: '同意' }).then(({ value }) => {
    doApprove(row, value || '同意')
    ElMessage.success('已核准')
  })
}

function batchApprove() {
  ElMessageBox.confirm(`確定要批次核准所選的 ${selected.value.length} 筆申請嗎？`, '批次核准', { type: 'info' }).then(() => {
    selected.value.forEach((r) => doApprove(r, '批次核准'))
    selected.value = []
    ElMessage.success('已完成批次核准')
  })
}

function reject(row: ApprovalRequest) {
  ElMessageBox.prompt('請填寫駁回原因（必填）', `駁回 ${empName(row.empId)} 的申請`, {
    inputValidator: (v) => (v && v.trim() ? true : '駁回必須填寫原因')
  }).then(({ value }) => {
    const now = dayjs().format('YYYY-MM-DD HH:mm')
    row.status = '駁回'
    row.currentApproverId = null
    row.logs.push({ action: '駁回', userId: user.empId, time: now, comment: value })
    auditLogs.unshift({ id: Date.now(), time: dayjs().format('YYYY-MM-DD HH:mm:ss'), userId: user.empId, action: `駁回${formLabel(row)}單`, module: '簽核', type: 'reject', target: `${empName(row.empId)} (${row.id})`, ip: '210.61.12.88', detail: value })
    ElMessage.warning('已駁回')
  })
}
</script>
