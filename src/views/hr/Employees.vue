<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>員工管理</h2>
        <div class="sub">共 {{ scopedEmps.length }} 筆員工資料（支援新增、異動、離職與名冊匯出）</div>
      </div>
      <div class="flex">
        <el-button icon="Download" @click="exportCsv">匯出名冊</el-button>
        <el-button v-if="user.role === 'hr'" type="primary" icon="Plus" @click="openAdd">新增員工</el-button>
      </div>
    </div>

    <el-card shadow="never" class="card">
      <div class="toolbar">
        <el-select v-model="deptId" clearable placeholder="全部部門" style="width: 160px">
          <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-select v-model="statusFilter" clearable placeholder="在職狀態" style="width: 130px">
          <el-option v-for="s in ['在職', '試用', '留職停薪', '離職']" :key="s" :value="s" />
        </el-select>
        <el-select v-model="typeFilter" clearable placeholder="僱用類別" style="width: 130px">
          <el-option v-for="t in ['正職', '約聘', '兼職', '工讀']" :key="t" :value="t" />
        </el-select>
        <el-input v-model="kw" placeholder="搜尋姓名、員編、職稱" clearable style="width: 220px" prefix-icon="Search" />
      </div>

      <el-table :data="paged" stripe @row-click="(r) => router.push(`/employees/${r.id}`)" style="cursor: pointer">
        <el-table-column label="員工" min-width="180">
          <template #default="{ row }"><EmpCell :id="row.id" :size="32" /></template>
        </el-table-column>
        <el-table-column prop="title" label="職稱" width="140" />
        <el-table-column label="直屬主管" width="100"><template #default="{ row }">{{ empName(row.managerId) || '—' }}</template></el-table-column>
        <el-table-column prop="type" label="類別" width="80" />
        <el-table-column prop="hireDate" label="到職日" width="110" />
        <el-table-column label="年資" width="80"><template #default="{ row }">{{ serviceYears(row.hireDate) }} 年</template></el-table-column>
        <el-table-column prop="workplace" label="工作地點" width="100" />
        <el-table-column label="狀態" width="95"><template #default="{ row }"><StatusTag :status="row.status" /></template></el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click.stop="router.push(`/employees/${row.id}`)">檔案</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="between mt">
        <span class="muted">顯示第 {{ (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, filtered.length) }} 筆，共 {{ filtered.length }} 筆</span>
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="filtered.length" layout="prev, pager, next" background />
      </div>
    </el-card>

    <el-dialog v-model="dlg" title="新增員工（到職建檔）" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="95px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="姓名" prop="name"><el-input v-model="form.name" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="性別" prop="gender">
              <el-radio-group v-model="form.gender"><el-radio value="男">男</el-radio><el-radio value="女">女</el-radio></el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="部門" prop="deptId">
              <el-select v-model="form.deptId" style="width: 100%">
                <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="職稱" prop="title"><el-input v-model="form.title" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="到職日" prop="hireDate">
              <el-date-picker v-model="form.hireDate" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="僱用類別">
              <el-select v-model="form.type" style="width: 100%">
                <el-option v-for="t in ['正職', '約聘', '兼職', '工讀']" :key="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="本薪" prop="salary"><el-input-number v-model="form.salary" :min="29500" :step="1000" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手機" prop="phone"><el-input v-model="form.phone" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">建檔並開通帳號</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore } from '@/stores/user'
import EmpCell from '@/components/EmpCell.vue'
import StatusTag from '@/components/StatusTag.vue'
import { employees, departments, subordinatesOf, deptName, empName, TODAY, auditLogs, accounts } from '@/mock/data'
import { serviceYears, downloadCSV } from '@/utils/hr'
import type { Employee, EmploymentType, Gender } from '@/types/hr'

const router = useRouter()
const user = useUserStore()
const deptId = ref('')
const statusFilter = ref('在職')
const typeFilter = ref('')
const kw = ref('')
const page = ref(1)
const pageSize = 12

const scopedEmps = computed(() => (user.role === 'manager' ? subordinatesOf(user.empId) : employees))

const filtered = computed(() =>
  scopedEmps.value.filter((e) => {
    if (deptId.value && e.deptId !== deptId.value) return false
    if (statusFilter.value && e.status !== statusFilter.value) return false
    if (typeFilter.value && e.type !== typeFilter.value) return false
    if (kw.value && !e.name.includes(kw.value) && !e.empNo.toLowerCase().includes(kw.value.toLowerCase()) && !e.title.includes(kw.value)) return false
    return true
  })
)
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))

const dlg = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<{
  name: string
  gender: Gender
  deptId: string
  title: string
  hireDate: string
  type: EmploymentType
  salary: number
  phone: string
}>({ name: '', gender: '男', deptId: 'D31', title: '軟體工程師', hireDate: TODAY.format('YYYY-MM-DD'), type: '正職', salary: 45000, phone: '0912-345-678' })
const rules: FormRules = {
  name: [{ required: true, message: '請輸入姓名' }],
  deptId: [{ required: true, message: '請選擇部門' }],
  title: [{ required: true, message: '請輸入職稱' }],
  hireDate: [{ required: true, message: '請選擇到職日' }]
}

function openAdd() {
  Object.assign(form, { name: '', gender: '男', deptId: 'D31', title: '軟體工程師', hireDate: TODAY.format('YYYY-MM-DD'), type: '正職', salary: 45000, phone: '0912-345-678' })
  dlg.value = true
}

async function submitAdd() {
  await formRef.value?.validate()
  const seq = employees.length + 1
  const id = 'E' + String(seq).padStart(3, '0')
  const dept = departments.find((d) => d.id === form.deptId)
  const hire = dayjs(form.hireDate)
  const newEmp: Employee = {
    id,
    empNo: id,
    name: form.name,
    gender: form.gender,
    birthday: '1995-05-10',
    deptId: form.deptId,
    title: form.title,
    managerId: dept?.managerId || 'E003',
    hireDate: form.hireDate,
    probationEnd: hire.add(3, 'month').subtract(1, 'day').format('YYYY-MM-DD'),
    leaveDate: null,
    leaveReason: '',
    type: form.type,
    status: TODAY.diff(hire, 'month') < 3 ? '試用' : '在職',
    workplace: '台北總部',
    salary: form.salary,
    positionAllowance: 0,
    mealAllowance: 3000,
    phone: form.phone,
    email: `${id.toLowerCase()}@smarthub.com.tw`,
    nationalId: (form.gender === '男' ? 'A1' : 'A2') + String(Math.floor(10000000 + Math.random() * 89999999)),
    bankAccount: '822-123456789012',
    address: '台北市內湖區瑞光路 100 號',
    emergency: { name: '緊急聯絡人', relation: '配偶', phone: '0922-000-111' },
    education: '國立臺灣科技大學 資訊工程系',
    dependents: 0,
    pensionSelfRate: 0,
    leaveUsed: { annual: 0, personal: 0, sick: 0, menstrual: 0, family: 0 },
    compHours: 0,
    avatarColor: '#409EFF'
  }
  employees.unshift(newEmp)
  accounts.push({ empId: id, username: id.toLowerCase(), roles: ['employee'], enabled: true, mfa: false, lastLogin: '尚未登入' })
  auditLogs.unshift({ id: Date.now(), time: dayjs().format('YYYY-MM-DD HH:mm:ss'), userId: user.empId, action: '新增員工', module: '員工', type: 'create', target: form.name, ip: '210.61.12.88', detail: `${id} ${deptName(form.deptId)}` })
  dlg.value = false
  ElMessage.success(`已建檔 ${form.name} (${id})，並提醒勞健保加保作業`)
}

function exportCsv() {
  downloadCSV(
    `員工名冊_${TODAY.format('YYYYMMDD')}.csv`,
    ['員工編號', '姓名', '性別', '部門', '職稱', '類別', '狀態', '到職日', '工作地點', '手機', 'Email'],
    filtered.value.map((e) => [e.empNo, e.name, e.gender, deptName(e.deptId), e.title, e.type, e.status, e.hireDate, e.workplace, e.phone, e.email])
  )
}
</script>
