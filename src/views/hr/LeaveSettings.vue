<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>假別與特休管理</h2>
        <div class="sub">依勞基法與性別平等工作法預設假別，所有天數與計薪比例皆可調整</div>
      </div>
    </div>

    <el-card shadow="never" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="假別參數設定" name="types">
          <el-table :data="leaveTypes" stripe>
            <el-table-column label="假別" width="160">
              <template #default="{ row }">
                <el-tag :color="row.color" effect="dark" size="small" style="border: none">{{ row.name }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="quotaText" label="年度上限" width="150" />
            <el-table-column label="計薪比例" width="120">
              <template #default="{ row }">
                <el-select v-model="row.payRatio" size="small" @change="ElMessage.success(`已更新「${row.name}」計薪比例`)">
                  <el-option label="全薪 (100%)" :value="1" />
                  <el-option label="半薪 (50%)" :value="0.5" />
                  <el-option label="無薪 (0%)" :value="0" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="最小單位" width="110">
              <template #default="{ row }">{{ row.unit }} 小時</template>
            </el-table-column>
            <el-table-column label="需附件" width="90" align="center">
              <template #default="{ row }"><el-switch v-model="row.attachment" size="small" /></template>
            </el-table-column>
            <el-table-column label="影響全勤" width="90" align="center">
              <template #default="{ row }"><el-switch v-model="row.fullAttendance" size="small" /></template>
            </el-table-column>
            <el-table-column prop="note" label="法規說明" />
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="全員特休餘額總覽" name="annual">
          <div class="toolbar">
            <el-input v-model="kw" placeholder="搜尋員工姓名" clearable style="width: 200px" prefix-icon="Search" />
            <span class="muted">制度：{{ systemParams.annualLeaveSystem }}・未休完處理：{{ systemParams.annualLeaveUnused }}</span>
          </div>
          <el-table :data="annualList" stripe>
            <el-table-column label="員工" min-width="170">
              <template #default="{ row }"><EmpCell :id="row.id" :size="28" link /></template>
            </el-table-column>
            <el-table-column prop="hireDate" label="到職日" width="110" />
            <el-table-column label="年資" width="90"><template #default="{ row }">{{ serviceYears(row.hireDate) }} 年</template></el-table-column>
            <el-table-column label="應得特休" width="110"><template #default="{ row }">{{ (row.annual.total / 8).toFixed(1) }} 天</template></el-table-column>
            <el-table-column label="已休" width="100"><template #default="{ row }">{{ (row.annual.used / 8).toFixed(1) }} 天</template></el-table-column>
            <el-table-column label="剩餘" width="110">
              <template #default="{ row }"><b style="color: var(--hr-primary)">{{ (row.annual.remain / 8).toFixed(1) }} 天</b></template>
            </el-table-column>
            <el-table-column label="到期日" width="120"><template #default="{ row }">{{ row.annual.expire }}</template></el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="勞基法特休天數表" name="rules">
          <el-table :data="ANNUAL_LEAVE_RULES" border style="max-width: 520px">
            <el-table-column prop="range" label="工作年資" />
            <el-table-column prop="days" label="特休日數" width="180" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import EmpCell from '@/components/EmpCell.vue'
import { leaveTypes, activeEmployees, getLeaveBalances, systemParams } from '@/mock/data'
import { ANNUAL_LEAVE_RULES, serviceYears } from '@/utils/hr'

const tab = ref('types')
const kw = ref('')

const annualList = computed(() =>
  activeEmployees()
    .filter((e) => !kw.value || e.name.includes(kw.value))
    .map((e) => ({ ...e, annual: getLeaveBalances(e).find((b) => b.code === 'annual')! }))
)
</script>
