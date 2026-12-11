<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>組織架構</h2>
        <div class="sub">共 {{ departments.length }} 個部門單位・在職 {{ activeEmployees().length }} 人</div>
      </div>
    </div>

    <el-row :gutter="16">
      <el-col :xs="24" :md="9">
        <el-card shadow="never" class="card">
          <template #header>組織樹狀圖</template>
          <el-tree :data="treeData" node-key="id" default-expand-all highlight-current @node-click="onSelect">
            <template #default="{ data }">
              <div class="tree-node">
                <span>{{ data.name }}</span>
                <el-tag size="small" type="info" effect="plain">{{ data.count }} 人</el-tag>
              </div>
            </template>
          </el-tree>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="15">
        <el-card v-if="selectedDept" shadow="never" class="card">
          <template #header>
            <div class="between">
              <span>{{ selectedDept.name }}（{{ selectedDept.id }}）</span>
              <span class="muted">部門主管：{{ empName(selectedDept.managerId) || '未設定' }}</span>
            </div>
          </template>
          <el-table :data="deptMembers" stripe>
            <el-table-column label="員工" min-width="170">
              <template #default="{ row }"><EmpCell :id="row.id" :size="28" link /></template>
            </el-table-column>
            <el-table-column prop="title" label="職稱" />
            <el-table-column prop="type" label="類別" width="80" />
            <el-table-column prop="hireDate" label="到職日" width="110" />
            <el-table-column label="狀態" width="90"><template #default="{ row }"><StatusTag :status="row.status" /></template></el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import EmpCell from '@/components/EmpCell.vue'
import StatusTag from '@/components/StatusTag.vue'
import { departments, activeEmployees, deptAndChildren, empName } from '@/mock/data'
import type { Department } from '@/types/hr'

interface DeptTreeNode extends Department {
  count: number
  children: DeptTreeNode[]
}

const selectedId = ref('D00')
const selectedDept = computed(() => departments.find((d) => d.id === selectedId.value))

function buildTree(parentId: string | null = null): DeptTreeNode[] {
  return departments
    .filter((d) => d.parentId === parentId)
    .map((d) => {
      const ids = deptAndChildren(d.id)
      return {
        ...d,
        count: activeEmployees().filter((e) => ids.includes(e.deptId)).length,
        children: buildTree(d.id)
      }
    })
}
const treeData = computed(() => buildTree(null))
const deptMembers = computed(() => {
  const ids = deptAndChildren(selectedId.value)
  return activeEmployees().filter((e) => ids.includes(e.deptId))
})
const onSelect = (node: DeptTreeNode) => {
  selectedId.value = node.id
}
</script>

<style scoped>
.tree-node { flex: 1; display: flex; justify-content: space-between; align-items: center; padding-right: 8px; }
</style>
