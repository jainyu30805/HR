<template>
  <el-tag :type="type" :effect="effect" size="small" disable-transitions>{{ status }}</el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type TagType = 'success' | 'warning' | 'danger' | 'info' | 'primary'

const props = withDefaults(defineProps<{
  status?: string
  effect?: 'dark' | 'light' | 'plain'
}>(), {
  status: '',
  effect: 'light'
})

const MAP: Record<string, TagType> = {
  正常: 'success', 已核准: 'success', 在職: 'success', 已發放: 'success', 已申報: 'success', 啟用: 'success', 上班中: 'primary',
  待簽核: 'warning', 試用: 'warning', 遲到: 'warning', 早退: 'warning', 試算中: 'warning', 待申報: 'warning', 尚未上班: 'info',
  駁回: 'danger', 曠職: 'danger', 未打卡: 'danger', 離職: 'info', 已抽單: 'info', 停用: 'info',
  請假: 'primary', 留職停薪: 'info', 休息日: 'info', 國定假日: 'info', 未到: 'info', 非在職: 'info'
}
const type = computed<TagType>(() => MAP[props.status] || 'info')
</script>
