<template>
  <div class="page" v-if="emp">
    <div class="page-header">
      <div class="flex">
        <el-button icon="ArrowLeft" circle @click="router.push('/employees')" />
        <div>
          <h2>{{ emp.name }}（{{ emp.empNo }}）</h2>
          <div class="sub">{{ deptName(emp.deptId) }}・{{ emp.title }}・到職日 {{ emp.hireDate }}</div>
        </div>
      </div>
      <div v-if="user.role === 'hr'" class="flex">
        <el-button type="primary" icon="Edit" @click="openChange('調職／調薪')">人事異動</el-button>
        <el-button v-if="emp.status !== '離職'" type="danger" plain icon="Remove" @click="openChange('離職')">辦理離職</el-button>
      </div>
    </div>

    <el-card shadow="never" class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="基本資料" name="basic">
          <div class="between mb">
            <div><StatusTag :status="emp.status" /> <el-tag size="small" effect="plain">{{ emp.type }}</el-tag></div>
            <el-switch v-model="showSensitive" active-text="顯示敏感欄位" />
          </div>
          <el-descriptions :column="3" border size="small">
            <el-descriptions-item label="員工編號">{{ emp.empNo }}</el-descriptions-item>
            <el-descriptions-item label="姓名">{{ emp.name }}</el-descriptions-item>
            <el-descriptions-item label="性別">{{ emp.gender }}</el-descriptions-item>
            <el-descriptions-item label="生日">{{ showSensitive ? emp.birthday : mask(emp.birthday, 4, 2) }}</el-descriptions-item>
            <el-descriptions-item label="身分證字號">{{ showSensitive ? emp.nationalId : mask(emp.nationalId, 3, 3) }}</el-descriptions-item>
            <el-descriptions-item label="學歷">{{ emp.education }}</el-descriptions-item>
            <el-descriptions-item label="部門">{{ deptName(emp.deptId) }}</el-descriptions-item>
            <el-descriptions-item label="職稱">{{ emp.title }}</el-descriptions-item>
            <el-descriptions-item label="直屬主管">{{ empName(emp.managerId) || '—' }}</el-descriptions-item>
            <el-descriptions-item label="到職日">{{ emp.hireDate }}</el-descriptions-item>
            <el-descriptions-item label="試用期滿日">{{ emp.probationEnd }}</el-descriptions-item>
            <el-descriptions-item label="年資">{{ serviceYears(emp.hireDate) }} 年</el-descriptions-item>
            <el-descriptions-item label="手機">{{ emp.phone }}</el-descriptions-item>
            <el-descriptions-item label="Email">{{ emp.email }}</el-descriptions-item>
            <el-descriptions-item label="工作地點">{{ emp.workplace }}</el-descriptions-item>
            <el-descriptions-item label="通訊地址" :span="2">{{ emp.address }}</el-descriptions-item>
            <el-descriptions-item label="緊急聯絡人">{{ emp.emergency.name }}（{{ emp.emergency.relation }}）{{ emp.emergency.phone }}</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>

        <el-tab-pane v-if="canSeeSalary" label="薪資與勞健保" name="salary">
          <el-descriptions :column="3" border size="small" class="mb">
            <el-descriptions-item label="本薪"><span class="money">NT$ {{ fmtMoney(emp.salary) }}</span></el-descriptions-item>
            <el-descriptions-item label="職務加給"><span class="money">NT$ {{ fmtMoney(emp.positionAllowance) }}</span></el-descriptions-item>
            <el-descriptions-item label="伙食津貼"><span class="money">NT$ {{ fmtMoney(emp.mealAllowance) }}</span></el-descriptions-item>
            <el-descriptions-item label="經常性薪資合計"><b class="money">NT$ {{ fmtMoney(ins.wage) }}</b></el-descriptions-item>
            <el-descriptions-item label="薪轉帳號">{{ showSensitive ? emp.bankAccount : mask(emp.bankAccount, 4, 4) }}</el-descriptions-item>
            <el-descriptions-item label="勞退自提 / 健保眷屬">{{ (emp.pensionSelfRate * 100).toFixed(0) }}% / {{ emp.dependents }} 口</el-descriptions-item>
            <el-descriptions-item label="勞保投保級距">NT$ {{ fmtMoney(ins.laborGrade) }}（自付 {{ fmtMoney(ins.laborEmp) }}）</el-descriptions-item>
            <el-descriptions-item label="健保投保級距">NT$ {{ fmtMoney(ins.healthGrade) }}（自付 {{ fmtMoney(ins.healthEmp) }}）</el-descriptions-item>
            <el-descriptions-item label="勞退月提繳級距">NT$ {{ fmtMoney(ins.pensionGrade) }}（雇主 {{ fmtMoney(ins.pensionEr) }}）</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>

        <el-tab-pane label="假別餘額" name="leave">
          <el-table :data="balances" size="small" border>
            <el-table-column prop="name" label="假別" />
            <el-table-column label="總額度"><template #default="{ row }">{{ row.total }} 小時（{{ (row.total / 8).toFixed(1) }} 天）</template></el-table-column>
            <el-table-column label="已使用"><template #default="{ row }">{{ row.used }} 小時</template></el-table-column>
            <el-table-column label="剩餘"><template #default="{ row }"><b>{{ row.remain }} 小時</b></template></el-table-column>
            <el-table-column prop="expire" label="到期日" />
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="人事異動歷程" name="history">
          <el-timeline>
            <el-timeline-item v-for="(h, i) in history" :key="i" :timestamp="h.date" placement="top">
              <el-tag size="small" effect="plain">{{ h.type }}</el-tag> {{ h.content }}
            </el-timeline-item>
          </el-timeline>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="dlg" :title="changeType === '離職' ? '辦理離職作業' : '人事異動'" width="460px">
      <el-form :model="chg" label-width="95px">
        <template v-if="changeType === '離職'">
          <el-form-item label="離職日期"><el-date-picker v-model="chg.date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
          <el-form-item label="離職原因"><el-input v-model="chg.reason" placeholder="例如：生涯規劃" /></el-form-item>
          <el-alert type="warning" :closable="false" :title="`離職時需結算剩餘特休 ${annualRemain} 小時折算工資，並辦理勞健保退保與帳號停用。`" />
        </template>
        <template v-else>
          <el-form-item label="異動部門">
            <el-select v-model="chg.deptId" style="width: 100%">
              <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="異動職稱"><el-input v-model="chg.title" /></el-form-item>
          <el-form-item label="調整本薪"><el-input-number v-model="chg.salary" :min="29500" :step="1000" style="width: 100%" /></el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" @click="saveChange">確認送出</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import StatusTag from '@/components/StatusTag.vue'
import { getEmp, deptName, empName, departments, systemParams, getLeaveBalances, getEmploymentHistory, TODAY, auditLogs } from '@/mock/data'
import { fmtMoney, mask, serviceYears, calcInsurance } from '@/utils/hr'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const emp = computed(() => getEmp(route.params.id as string))
const tab = ref('basic')
const showSensitive = ref(false)
const canSeeSalary = computed(() => ['hr', 'executive'].includes(user.role) || user.empId === emp.value?.id)
const ins = computed(() => calcInsurance(emp.value!, systemParams))
const balances = computed(() => getLeaveBalances(emp.value!))
const annualRemain = computed(() => balances.value.find((b) => b.code === 'annual')?.remain || 0)
const history = computed(() => getEmploymentHistory(emp.value!))

const dlg = ref(false)
const changeType = ref('')
const chg = reactive({ date: TODAY.format('YYYY-MM-DD'), reason: '', deptId: '', title: '', salary: 0 })
function openChange(t: string) {
  if (!emp.value) return
  changeType.value = t
  Object.assign(chg, { date: TODAY.format('YYYY-MM-DD'), reason: '', deptId: emp.value.deptId, title: emp.value.title, salary: emp.value.salary })
  dlg.value = true
}
function saveChange() {
  if (!emp.value) return
  if (changeType.value === '離職') {
    emp.value.status = '離職'
    emp.value.leaveDate = chg.date
    emp.value.leaveReason = chg.reason || '生涯規劃'
    ElMessage.success('已完成離職設定，並已加入勞健保退保清單')
  } else {
    emp.value.deptId = chg.deptId
    emp.value.title = chg.title
    emp.value.salary = chg.salary
    ElMessage.success('人事異動已更新')
  }
  auditLogs.unshift({ id: Date.now(), time: dayjs().format('YYYY-MM-DD HH:mm:ss'), userId: user.empId, action: `員工${changeType.value}`, module: '員工', type: 'update', target: emp.value.name, ip: '210.61.12.88', detail: changeType.value })
  dlg.value = false
}
</script>
