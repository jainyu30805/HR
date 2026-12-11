<template>
  <div class="emp-cell" :class="{ clickable: link }" @click="go">
    <el-avatar :size="size" :style="{ background: emp?.avatarColor, fontSize: size / 2.6 + 'px' }">{{ emp?.name.slice(-2) }}</el-avatar>
    <div class="txt">
      <div class="name">{{ emp?.name }}</div>
      <div v-if="showDept" class="muted">{{ emp?.empNo }}・{{ deptName(emp?.deptId) }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { getEmp, deptName } from '@/mock/data'

const props = withDefaults(defineProps<{
  id?: string
  size?: number
  showDept?: boolean
  link?: boolean
}>(), {
  size: 30,
  showDept: true,
  link: false
})
const router = useRouter()
const emp = computed(() => getEmp(props.id))
const go = () => {
  if (props.link && props.id) router.push(`/employees/${props.id}`)
}
</script>

<style scoped>
.emp-cell { display: flex; align-items: center; gap: 8px; }
.emp-cell.clickable { cursor: pointer; }
.emp-cell.clickable .name { color: var(--el-color-primary); }
.txt { line-height: 1.3; }
.name { font-size: 14px; }
</style>
