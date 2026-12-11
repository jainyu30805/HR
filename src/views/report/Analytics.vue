<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>人力儀表板</h2>
        <div class="sub">全公司人力結構、到離職趨勢、年資分布與人事成本分析</div>
      </div>
    </div>

    <el-row :gutter="16">
      <el-col v-for="k in kpis" :key="k.label" :xs="12" :sm="6">
        <el-card shadow="never" class="card">
          <div class="stat-card">
            <div class="icon" :style="{ background: k.color }"><el-icon><component :is="k.icon" /></el-icon></div>
            <div>
              <div class="label">{{ k.label }}</div>
              <div class="value">{{ k.value }}<small>{{ k.unit }}</small></div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :xs="24" :md="12">
        <el-card shadow="never" class="card">
          <template #header>部門人數分布</template>
          <EChart :option="deptOpt" height="300px" />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="never" class="card">
          <template #header>近 12 個月人數與到離職趨勢</template>
          <EChart :option="trendOpt" height="300px" />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="never" class="card">
          <template #header>年資分布</template>
          <EChart :option="tenureOpt" height="280px" />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="never" class="card">
          <template #header>近 6 個月薪資與保險總支出</template>
          <EChart :option="costOpt" height="280px" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import type { EChartsOption } from 'echarts'
import EChart from '@/components/EChart.vue'
import { activeEmployees, employees, departments, deptAndChildren, monthlyHeadcount, payrollPeriods, getPayslips, TODAY } from '@/mock/data'
import { serviceYears } from '@/utils/hr'

const active = computed(() => activeEmployees())
const avgTenure = computed(() => {
  const sum = active.value.reduce((s, e) => s + serviceYears(e.hireDate), 0)
  return (sum / active.value.length).toFixed(1)
})
const yearLeaves = computed(() => employees.filter((e) => e.leaveDate && dayjs(e.leaveDate).isAfter(TODAY.subtract(1, 'year'))).length)
const turnover = computed(() => ((yearLeaves.value / active.value.length) * 100).toFixed(1))
const latestCost = computed(() => {
  const slips = getPayslips(payrollPeriods[0].id)
  return Math.round(slips.reduce((s, x) => s + x.gross + x.employer.total, 0) / 10000)
})

const kpis = computed(() => [
  { label: '目前在職人數', value: active.value.length, unit: '人', icon: 'UserFilled', color: '#3a6df0' },
  { label: '平均年資', value: avgTenure.value, unit: '年', icon: 'Medal', color: '#67C23A' },
  { label: '近一年離職率', value: turnover.value, unit: '%', icon: 'TrendCharts', color: '#E6A23C' },
  { label: '上月人事總成本', value: latestCost.value, unit: '萬元', icon: 'Money', color: '#9B59B6' }
])

const deptOpt = computed<EChartsOption>(() => {
  const topDepts = departments.filter((d) => d.parentId === 'D00' || d.id === 'D00')
  const data = topDepts.map((d) => {
    const ids = d.id === 'D00' ? ['D00'] : deptAndChildren(d.id)
    return { name: d.name, value: active.value.filter((e) => ids.includes(e.deptId)).length }
  })
  return {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [{ type: 'pie', radius: ['42%', '68%'], center: ['50%', '45%'], label: { formatter: '{b}: {c}人' }, data }]
  }
})

const trendOpt = computed<EChartsOption>(() => {
  const hc = monthlyHeadcount(12)
  return {
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0 },
    xAxis: { type: 'category', data: hc.map((x) => x.month) },
    yAxis: [{ type: 'value', name: '人數', minInterval: 1 }, { type: 'value', name: '異動', minInterval: 1 }],
    series: [
      { name: '在職人數', type: 'line', smooth: true, data: hc.map((x) => x.count) },
      { name: '到職', type: 'bar', yAxisIndex: 1, data: hc.map((x) => x.hires) },
      { name: '離職', type: 'bar', yAxisIndex: 1, data: hc.map((x) => x.leaves) }
    ]
  }
})

const tenureOpt = computed<EChartsOption>(() => {
  const buckets: Array<[string, (y: number) => boolean]> = [
    ['未滿1年', (y) => y < 1],
    ['1~3年', (y) => y >= 1 && y < 3],
    ['3~5年', (y) => y >= 3 && y < 5],
    ['5~10年', (y) => y >= 5 && y < 10],
    ['10年以上', (y) => y >= 10]
  ]
  return {
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: buckets.map((b) => b[0]) },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ type: 'bar', barWidth: 38, itemStyle: { color: '#67C23A', borderRadius: [4, 4, 0, 0] }, data: buckets.map(([, fn]) => active.value.filter((e) => fn(serviceYears(e.hireDate))).length) }]
  }
})

const costOpt = computed<EChartsOption>(() => {
  const periods = [...payrollPeriods].reverse()
  return {
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0 },
    xAxis: { type: 'category', data: periods.map((p) => p.id) },
    yAxis: { type: 'value', axisLabel: { formatter: (v: number) => (v / 10000).toFixed(0) + '萬' } },
    series: [
      { name: '應發薪資', type: 'bar', stack: 'c', data: periods.map((p) => getPayslips(p.id).reduce((s, x) => s + x.gross, 0)) },
      { name: '雇主保險提繳', type: 'bar', stack: 'c', data: periods.map((p) => getPayslips(p.id).reduce((s, x) => s + x.employer.total, 0)) }
    ]
  }
})
</script>
