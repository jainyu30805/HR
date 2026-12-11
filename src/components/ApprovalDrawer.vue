<template>
  <el-drawer :model-value="!!modelValue" :title="title" size="480px" @close="$emit('update:modelValue', null)">
    <template v-if="r">
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="單號">{{ r.id }}</el-descriptions-item>
        <el-descriptions-item label="申請人">{{ empName(r.empId) }}（{{ deptName(getEmp(r.empId)?.deptId) }}）</el-descriptions-item>
        <template v-if="r.formType === 'leave'">
          <el-descriptions-item label="假別">{{ leaveTypeName(r.code) }}</el-descriptions-item>
          <el-descriptions-item label="期間">{{ r.start }} ~ {{ r.end }}</el-descriptions-item>
          <el-descriptions-item label="時數">{{ r.hours }} 小時</el-descriptions-item>
          <el-descriptions-item label="代理人">{{ empName(r.agentId) }}</el-descriptions-item>
        </template>
        <template v-else-if="r.formType === 'overtime'">
          <el-descriptions-item label="加班類別">{{ OT_TYPES[r.type] }}</el-descriptions-item>
          <el-descriptions-item label="日期時間">{{ r.date }} {{ r.start }} - {{ r.end }}</el-descriptions-item>
          <el-descriptions-item label="時數">{{ r.hours }} 小時</el-descriptions-item>
          <el-descriptions-item label="補償方式">{{ r.compensation }}</el-descriptions-item>
          <el-descriptions-item v-if="r.compensation === '加班費'" label="預估加班費">
            <span class="money">NT$ {{ fmtMoney(otPay) }}</span>
          </el-descriptions-item>
        </template>
        <template v-else>
          <el-descriptions-item label="補卡日期">{{ r.date }}</el-descriptions-item>
          <el-descriptions-item label="類別 / 時間">{{ r.punchType }} {{ r.time }}</el-descriptions-item>
        </template>
        <el-descriptions-item label="事由">{{ r.reason }}</el-descriptions-item>
        <el-descriptions-item label="狀態"><StatusTag :status="r.status" /></el-descriptions-item>
      </el-descriptions>

      <h4>簽核歷程</h4>
      <el-timeline>
        <el-timeline-item v-for="(l, i) in r.logs" :key="i" :timestamp="l.time" :type="logType(l.action)" placement="top">
          <b>{{ empName(l.userId) }}</b>　{{ l.action }}
          <div v-if="l.comment" class="muted">意見：{{ l.comment }}</div>
        </el-timeline-item>
        <el-timeline-item v-if="r.status === '待簽核'" type="warning" hollow>
          等待 <b>{{ empName(r.currentApproverId) }}</b> 簽核中…
        </el-timeline-item>
      </el-timeline>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import StatusTag from './StatusTag.vue'
import { empName, deptName, getEmp, leaveTypeName } from '@/mock/data'
import { OT_TYPES, fmtMoney, overtimePay, hourlyWage } from '@/utils/hr'
import type { ApprovalRequest } from '@/types/hr'

const props = defineProps<{ modelValue: ApprovalRequest | null }>()
defineEmits<{ (e: 'update:modelValue', value: ApprovalRequest | null): void }>()
const r = computed(() => props.modelValue)
const title = computed(() => (r.value?.formType === 'leave' ? '請假單明細' : r.value?.formType === 'overtime' ? '加班單明細' : '補卡單明細'))
const otPay = computed(() => {
  if (r.value?.formType !== 'overtime') return 0
  const emp = getEmp(r.value.empId)
  return emp ? overtimePay(hourlyWage(emp), r.value.hours, r.value.type).amount : 0
})
const logType = (a: string) => (a === '核准' ? 'success' : a === '駁回' ? 'danger' : a === '抽單' ? 'info' : 'primary')
</script>
