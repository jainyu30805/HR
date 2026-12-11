<template>
  <div ref="el" class="chart" :style="{ height }"></div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'

const props = withDefaults(defineProps<{
  option: EChartsOption
  height?: string
}>(), {
  height: '300px'
})
const el = ref<HTMLElement>()
let chart: ECharts | undefined
let ro: ResizeObserver | undefined

onMounted(() => {
  if (!el.value) return
  chart = echarts.init(el.value)
  chart.setOption(props.option)
  ro = new ResizeObserver(() => chart?.resize())
  ro.observe(el.value)
})
watch(
  () => props.option,
  (opt) => chart?.setOption(opt, true),
  { deep: true }
)
onBeforeUnmount(() => {
  ro?.disconnect()
  chart?.dispose()
})
</script>
