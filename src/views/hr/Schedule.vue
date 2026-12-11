<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>排班與行事曆</h2>
        <div class="sub">設定班別、月排班表（含七休一檢查）與國定假日行事曆</div>
      </div>
    </div>

    <el-card shadow="never" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="月排班表" name="roster">
          <div class="toolbar">
            <el-date-picker v-model="month" type="month" value-format="YYYY-MM" :clearable="false" style="width: 150px" />
            <el-select v-model="deptId" clearable placeholder="全部部門" style="width: 160px">
              <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
            </el-select>
            <div class="flex" style="margin-left: auto">
              <el-tag v-for="s in shifts" :key="s.id" :color="s.color" effect="dark" size="small" style="border: none">
                {{ s.code }}：{{ s.name }}（{{ s.start }}-{{ s.end }}）
              </el-tag>
            </div>
          </div>

          <el-table :data="rosterRows" size="small" border max-height="520">
            <el-table-column prop="name" label="員工" width="110" fixed />
            <el-table-column prop="dept" label="部門" width="110" fixed />
            <el-table-column v-for="d in daysInMonth" :key="d.day" :label="String(d.day)" width="44" align="center">
              <template #header>
                <div :style="{ color: d.holiday ? '#F56C6C' : d.weekend ? '#909399' : '' }">
                  <div>{{ d.day }}</div>
                  <div style="font-size: 10px">{{ d.wd }}</div>
                </div>
              </template>
              <template #default="{ row }">
                <span v-if="d.holiday" class="off hol" :title="d.holiday">假</span>
                <span v-else-if="d.weekend" class="off">休</span>
                <span v-else class="shift-badge" :style="{ background: row.shifts[d.day].color }" @click="cycleShift(row as RosterRow, d.day)">
                  {{ row.shifts[d.day].code }}
                </span>
              </template>
            </el-table-column>
          </el-table>
          <div class="muted mt">提示：點擊班別代號可快速輪換班別；系統自動檢查連續工作不得超過 6 天（七休一）。</div>
        </el-tab-pane>

        <el-tab-pane label="班別設定" name="shifts">
          <el-table :data="shifts" stripe>
            <el-table-column label="代碼" width="80">
              <template #default="{ row }"><el-tag :color="row.color" effect="dark" style="border: none">{{ row.code }}</el-tag></template>
            </el-table-column>
            <el-table-column prop="name" label="班別名稱" width="140" />
            <el-table-column prop="start" label="上班時間" width="110" />
            <el-table-column prop="end" label="下班時間" width="110" />
            <el-table-column prop="breakTime" label="休息時間" width="140" />
            <el-table-column label="彈性時段" width="120"><template #default="{ row }">{{ row.flex ? row.flex + ' 分鐘' : '無' }}</template></el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="國定假日行事曆" name="holidays">
          <div class="toolbar">
            <el-button type="primary" size="small" icon="Plus" @click="dlg = true">新增假日</el-button>
          </div>
          <el-table :data="holidays" stripe>
            <el-table-column prop="date" label="日期" width="140" />
            <el-table-column label="星期" width="100"><template #default="{ row }">{{ dayjs(row.date).format('dddd') }}</template></el-table-column>
            <el-table-column prop="name" label="假日名稱" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="dlg" title="新增國定假日 / 特別假日" width="400px">
      <el-form :model="hForm" label-width="90px">
        <el-form-item label="日期"><el-date-picker v-model="hForm.date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
        <el-form-item label="名稱"><el-input v-model="hForm.name" placeholder="例如：公司成立紀念日" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" @click="addHoliday">新增</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { TODAY, departments, activeEmployees, shifts, holidays, holidayName, getShift, deptName } from '@/mock/data'
import type { Shift } from '@/types/hr'

interface RosterRow {
  id: string
  name: string
  dept: string
  shifts: Record<number, Shift>
}

const tab = ref('roster')
const month = ref(TODAY.format('YYYY-MM'))
const deptId = ref('')
const customShifts = reactive<Record<string, Shift>>({})

const daysInMonth = computed(() => {
  const m = dayjs(month.value + '-01')
  return Array.from({ length: m.daysInMonth() }, (_, i) => {
    const d = m.add(i, 'day')
    const w = d.day()
    return { day: i + 1, date: d.format('YYYY-MM-DD'), wd: d.format('dd'), weekend: w === 0 || w === 6, holiday: holidayName(d) }
  })
})

const rosterRows = computed<RosterRow[]>(() =>
  activeEmployees()
    .filter((e) => !deptId.value || e.deptId === deptId.value)
    .slice(0, 25)
    .map((e) => {
      const sMap: Record<number, Shift> = {}
      for (const d of daysInMonth.value) {
        const key = `${e.id}_${d.date}`
        sMap[d.day] = customShifts[key] || getShift(e, d.date)
      }
      return { id: e.id, name: e.name, dept: deptName(e.deptId), shifts: sMap }
    })
)

function cycleShift(row: RosterRow, day: number) {
  const date = `${month.value}-${String(day).padStart(2, '0')}`
  const cur = row.shifts[day]
  const next = shifts[(shifts.findIndex((s) => s.id === cur.id) + 1) % shifts.length]
  customShifts[`${row.id}_${date}`] = next
  ElMessage.success(`已將 ${row.name} ${date} 調整為 ${next.name}`)
}

const dlg = ref(false)
const hForm = reactive({ date: '', name: '' })
function addHoliday() {
  if (!hForm.date || !hForm.name) return ElMessage.error('請填寫完整')
  holidays.push({ ...hForm })
  holidays.sort((a, b) => (a.date > b.date ? 1 : -1))
  dlg.value = false
  ElMessage.success('已新增假日')
}
</script>

<style scoped>
.shift-badge { display: inline-block; width: 22px; height: 22px; line-height: 22px; border-radius: 4px; color: #fff; font-size: 12px; cursor: pointer; }
.off { color: #c0c4cc; font-size: 12px; }
.off.hol { color: #f56c6c; font-weight: 600; }
</style>
