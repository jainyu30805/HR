// ============================================================
// 示範資料（Mock Data）
// 所有資料為程式依固定亂數種子產生的虛構資料，僅供畫面展示
// ============================================================
import { reactive } from 'vue'
import dayjs, { type ConfigType, type Dayjs } from 'dayjs'
import { annualLeaveDays, calcPayslip } from '@/utils/hr'
import type {
  Account,
  Announcement,
  ApprovalLog,
  AuditLog,
  CompanyInfo,
  CorrectionRequest,
  DailyAttendance,
  Department,
  Employee,
  EmploymentHistoryItem,
  Gender,
  Holiday,
  InsuranceChange,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
  OvertimeRequest,
  OvertimeType,
  PayrollPeriod,
  Payslip,
  RequestStatus,
  RoleCode,
  RoleDefinition,
  Shift,
  SystemParams
} from '@/types/hr'

// ---------- 亂數工具（固定種子，每次產生相同資料） ----------
function mulberry32(a: number): () => number {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20261211)
const ri = (min: number, max: number): number => Math.floor(rand() * (max - min + 1)) + min
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]

/** 依字串產生固定的 0~1 亂數 */
export function hashRand(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return mulberry32(h >>> 0)()
}
const pad = (n: number, l = 2): string => String(n).padStart(l, '0')
const hm = (min: number): string => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
const toMin = (s: string): number => {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}

export const TODAY = dayjs().startOf('day')

// ---------- 公司與系統參數 ----------
export const company = reactive<CompanyInfo>({
  name: '智匯科技股份有限公司',
  taxId: '24536871',
  owner: '王大明',
  address: '台北市內湖區瑞光路 513 巷 22 號 8 樓',
  phone: '02-2799-1234',
  laborInsNo: '04123456',
  healthInsNo: '12345678',
  bank: '822 中國信託 內湖分行'
})

export const systemParams = reactive<SystemParams>({
  minMonthlyWage: 29500,
  minHourlyWage: 196,
  laborRate: 0.115,
  employmentRate: 0.01,
  occRate: 0.0021,
  healthRate: 0.0517,
  avgDependents: 0.56,
  supplementRate: 0.0211,
  pensionEmployerRate: 0.06,
  laborMaxGrade: 45800,
  occMaxGrade: 72800,
  healthMaxGrade: 219500,
  pensionMaxGrade: 150000,
  taxThreshold: 88501,
  taxRate: 0.05,
  welfareRate: 0.005,
  fullAttendanceBonus: 2000,
  otMonthlyLimit: 46,
  otMonthlyLimitExt: 54,
  otQuarterLimit: 138,
  annualLeaveSystem: '週年制',
  annualLeaveUnused: '折算工資',
  compExpireMonths: 6,
  gpsRadius: 200,
  officeLat: 25.0797,
  officeLng: 121.5753,
  allowedIps: '210.61.12.0/24',
  sessionTimeout: 30,
  passwordExpireDays: 90,
  loginLockCount: 5,
  payDay: 5
})

// ---------- 組織 ----------
export const departments = reactive<Department[]>([
  { id: 'D00', name: '總經理室', parentId: null, managerId: 'E001' },
  { id: 'D10', name: '管理部', parentId: 'D00', managerId: 'E003' },
  { id: 'D11', name: '人資課', parentId: 'D10', managerId: 'E003' },
  { id: 'D12', name: '財務課', parentId: 'D10', managerId: 'E005' },
  { id: 'D20', name: '業務部', parentId: 'D00', managerId: 'E006' },
  { id: 'D21', name: '國內業務課', parentId: 'D20', managerId: 'E006' },
  { id: 'D22', name: '海外業務課', parentId: 'D20', managerId: 'E007' },
  { id: 'D30', name: '研發部', parentId: 'D00', managerId: 'E008' },
  { id: 'D31', name: '軟體課', parentId: 'D30', managerId: 'E008' },
  { id: 'D32', name: '硬體課', parentId: 'D30', managerId: 'E009' },
  { id: 'D40', name: '營運部', parentId: 'D00', managerId: 'E010' },
  { id: 'D41', name: '客服課', parentId: 'D40', managerId: 'E010' },
  { id: 'D42', name: '倉儲物流課', parentId: 'D40', managerId: 'E011' }
])

export const shifts = reactive<Shift[]>([
  { id: 'S1', code: 'A', name: '標準班', start: '09:00', end: '18:00', breakTime: '12:00-13:00', flex: 0, color: '#409EFF' },
  { id: 'S2', code: 'F', name: '彈性班', start: '08:30', end: '17:30', breakTime: '12:00-13:00', flex: 60, color: '#67C23A' },
  { id: 'S3', code: 'M', name: '早班', start: '07:00', end: '16:00', breakTime: '11:00-12:00', flex: 0, color: '#E6A23C' },
  { id: 'S4', code: 'N', name: '晚班', start: '13:00', end: '22:00', breakTime: '17:00-18:00', flex: 0, color: '#9B59B6' }
])

export const holidays = reactive<Holiday[]>([
  { date: '2026-01-01', name: '中華民國開國紀念日' },
  { date: '2026-02-16', name: '春節（除夕）' },
  { date: '2026-02-17', name: '春節' },
  { date: '2026-02-18', name: '春節' },
  { date: '2026-02-19', name: '春節' },
  { date: '2026-02-20', name: '春節（補假）' },
  { date: '2026-02-27', name: '和平紀念日（補假）' },
  { date: '2026-04-03', name: '兒童節（補假）' },
  { date: '2026-04-06', name: '清明節（補假）' },
  { date: '2026-05-01', name: '勞動節' },
  { date: '2026-06-19', name: '端午節' },
  { date: '2026-09-25', name: '中秋節' },
  { date: '2026-09-28', name: '教師節' },
  { date: '2026-10-09', name: '國慶日（補假）' },
  { date: '2026-10-26', name: '臺灣光復暨金門古寧頭大捷紀念日（補假）' },
  { date: '2026-12-25', name: '行憲紀念日' },
  { date: '2027-01-01', name: '中華民國開國紀念日' }
])
const holidaySet = (): Set<string> => new Set(holidays.map((h) => h.date))
export function holidayName(date: ConfigType): string | undefined {
  return holidays.find((h) => h.date === dayjs(date).format('YYYY-MM-DD'))?.name
}
export function isWorkday(date: ConfigType): boolean {
  const d = dayjs(date)
  const w = d.day()
  return w !== 0 && w !== 6 && !holidaySet().has(d.format('YYYY-MM-DD'))
}
export function workdaysBetween(start: ConfigType, end: ConfigType): Dayjs[] {
  const out: Dayjs[] = []
  let d = dayjs(start).startOf('day')
  const e = dayjs(end).startOf('day')
  while (!d.isAfter(e)) {
    if (isWorkday(d)) out.push(d)
    d = d.add(1, 'day')
  }
  return out
}
function addWorkdays(date: ConfigType, n: number): Dayjs {
  let d = dayjs(date)
  let c = 0
  while (c < n) {
    d = d.add(1, 'day')
    if (isWorkday(d)) c++
  }
  return d
}
function nextWorkday(date: ConfigType): Dayjs {
  let d = dayjs(date)
  while (!isWorkday(d)) d = d.add(1, 'day')
  return d
}

// ---------- 員工 ----------
const surnames = ['陳', '林', '黃', '張', '李', '王', '吳', '劉', '蔡', '楊', '許', '鄭', '謝', '郭', '洪', '曾', '邱', '廖', '賴', '周', '徐', '蘇', '葉', '莊']
const givenM = ['冠宇', '承恩', '柏翰', '家豪', '俊宏', '宗翰', '建志', '文傑', '彥廷', '明哲', '志明', '偉倫', '家瑋', '育誠', '哲瑋', '昱辰', '品睿', '子豪', '信宏', '博文']
const givenF = ['怡君', '宜庭', '詩涵', '雅雯', '佩珊', '欣怡', '思妤', '婉婷', '品妤', '筱涵', '淑芬', '雅琪', '靜宜', '惠雯', '佳蓉', '心怡', '郁雯', '曉萱', '芷瑄', '珮瑜']
const schools = ['國立臺灣大學', '國立清華大學', '國立成功大學', '國立政治大學', '國立臺北科技大學', '輔仁大學', '淡江大學', '逢甲大學', '中原大學', '銘傳大學']
const majors: Record<string, string> = {
  D11: '人力資源學系', D12: '會計學系', D21: '企業管理學系', D22: '國際貿易學系',
  D31: '資訊工程學系', D32: '電機工程學系', D41: '應用外語學系', D42: '物流管理學系', D00: '企業管理學系'
}
const cities = ['台北市內湖區', '台北市松山區', '新北市汐止區', '新北市板橋區', '新北市三重區', '台北市中山區', '新北市新店區', '桃園市龜山區']
const relations = ['配偶', '父親', '母親', '兄弟', '姊妹']

function genPerson(gender: Gender): string {
  return pick(surnames) + pick(gender === '男' ? givenM : givenF)
}
function genId(gender: Gender): string {
  const letter = pick('ABCDEFGHJ'.split(''))
  return letter + (gender === '男' ? '1' : '2') + String(ri(10000000, 99999999))
}
const round100 = (n: number): number => Math.round(n / 100) * 100

const fixed: Array<[string, Gender, string, string, string, number, number]> = [
  ['王大明', '男', 'D00', '總經理', '2012-03-01', 150000, 30000],
  ['李佳穎', '女', 'D00', '總經理特助', '2019-07-15', 48000, 3000],
  ['陳美玲', '女', 'D11', '管理部經理', '2014-05-02', 78000, 8000],
  ['黃郁婷', '女', 'D11', '人資專員', '2021-09-01', 42000, 0],
  ['林志豪', '男', 'D12', '財務課長', '2016-02-15', 68000, 5000],
  ['周子翔', '男', 'D21', '業務部經理', '2015-01-05', 85000, 10000],
  ['蔡依珊', '女', 'D22', '海外業務課長', '2017-06-12', 70000, 5000],
  ['吳俊傑', '男', 'D31', '研發部經理', '2015-08-03', 98000, 10000],
  ['鄭宇軒', '男', 'D32', '硬體課長', '2018-03-19', 76000, 5000],
  ['謝欣妤', '女', 'D41', '營運部經理', '2016-10-03', 72000, 8000],
  ['郭建宏', '男', 'D42', '倉儲物流課長', '2017-11-20', 55000, 4000],
  ['張雅婷', '女', 'D31', '資深軟體工程師', '2020-04-06', 62000, 2000]
]
const fill: Array<[string, string, number, number, number]> = [
  ['D12', '會計專員', 2, 36000, 45000],
  ['D21', '業務專員', 7, 33000, 46000],
  ['D22', '海外業務專員', 4, 40000, 55000],
  ['D31', '軟體工程師', 8, 45000, 75000],
  ['D32', '硬體工程師', 6, 43000, 70000],
  ['D41', '客服專員', 5, 30300, 36000],
  ['D42', '倉管物流人員', 6, 30000, 36000]
]

function resolveManager(empId: string, deptId: string): string | null {
  let d = departments.find((x) => x.id === deptId)
  while (d) {
    if (d.managerId && d.managerId !== empId) return d.managerId
    d = departments.find((x) => x.id === d!.parentId)
  }
  return null
}

function buildEmployee(
  seq: number,
  name: string,
  gender: Gender,
  deptId: string,
  title: string,
  hireDate: ConfigType,
  salary: number,
  posAllow: number
): Employee {
  const id = 'E' + pad(seq, 3)
  const hire = dayjs(hireDate)
  const months = TODAY.diff(hire, 'month')
  return {
    id,
    empNo: id,
    name,
    gender,
    birthday: dayjs('1968-01-01').add(ri(0, 32 * 365), 'day').format('YYYY-MM-DD'),
    deptId,
    title,
    managerId: null,
    hireDate: hire.format('YYYY-MM-DD'),
    probationEnd: hire.add(3, 'month').subtract(1, 'day').format('YYYY-MM-DD'),
    leaveDate: null,
    leaveReason: '',
    type: '正職',
    status: months < 3 ? '試用' : '在職',
    workplace: deptId === 'D42' ? '林口倉庫' : '台北總部',
    salary,
    positionAllowance: posAllow,
    mealAllowance: 3000,
    phone: `09${ri(10, 89)}-${ri(100, 999)}-${ri(100, 999)}`,
    email: `${id.toLowerCase()}@smarthub.com.tw`,
    nationalId: genId(gender),
    bankAccount: `822-${ri(1000, 9999)}${ri(1000, 9999)}${ri(1000, 9999)}`,
    address: `${pick(cities)}${pick(['民權', '成功', '中正', '復興', '新湖', '康寧'])}路${ri(1, 300)}號${ri(2, 15)}樓`,
    emergency: { name: genPerson(pick(['男', '女'])), relation: pick(relations), phone: `09${ri(10, 89)}-${ri(100, 999)}-${ri(100, 999)}` },
    education: `${pick(schools)} ${majors[deptId] || '企業管理學系'}`,
    dependents: ri(0, 2),
    pensionSelfRate: pick([0, 0, 0, 0.03, 0.06]),
    leaveUsed: { annual: 0, personal: 0, sick: 0, menstrual: 0, family: 0 },
    compHours: 0,
    avatarColor: pick(['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#9B59B6', '#1ABC9C'])
  }
}

const empList: Employee[] = []
let seq = 1
for (const f of fixed) {
  empList.push(buildEmployee(seq++, f[0], f[1], f[2], f[3], f[4], f[5], f[6]))
}
const usedNames = new Set(empList.map((e) => e.name))
for (const [deptId, title, count, min, max] of fill) {
  for (let i = 0; i < count; i++) {
    const gender = pick<Gender>(['男', '女'])
    let name = genPerson(gender)
    while (usedNames.has(name)) name = genPerson(gender)
    usedNames.add(name)
    const hire = dayjs('2013-01-01').add(ri(0, TODAY.diff(dayjs('2013-01-01'), 'day') - 30), 'day')
    empList.push(buildEmployee(seq++, name, gender, deptId, title, hire, round100(ri(min, max)), 0))
  }
}

const setHire = (id: string, d: Dayjs): void => {
  const e = empList.find((x) => x.id === id)!
  e.hireDate = d.format('YYYY-MM-DD')
  e.probationEnd = d.add(3, 'month').subtract(1, 'day').format('YYYY-MM-DD')
  e.status = TODAY.diff(d, 'month') < 3 ? '試用' : '在職'
}
setHire('E020', nextWorkday(TODAY.subtract(1, 'month').startOf('month').add(14, 'day')))
setHire('E033', nextWorkday(TODAY.startOf('month')))
setHire('E045', nextWorkday(TODAY.subtract(2, 'month').startOf('month')))
empList.find((e) => e.id === 'E044')!.type = '約聘'
empList.find((e) => e.id === 'E050')!.type = '約聘'
empList.find((e) => e.id === 'E028')!.status = '留職停薪'

const resignReasons = ['生涯規劃', '家庭因素', '薪資福利', '轉換跑道', '進修', '健康因素']
for (let i = 0; i < 8; i++) {
  const [deptId, title, , min, max] = pick(fill)
  const gender = pick<Gender>(['男', '女'])
  let name = genPerson(gender)
  while (usedNames.has(name)) name = genPerson(gender)
  usedNames.add(name)
  const hire = dayjs('2018-01-01').add(ri(0, 1800), 'day')
  const e = buildEmployee(seq++, name, gender, deptId, title, hire, round100(ri(min, max)), 0)
  e.status = '離職'
  e.leaveDate = TODAY.subtract(ri(5, 360), 'day').format('YYYY-MM-DD')
  e.leaveReason = pick(resignReasons)
  empList.push(e)
}
for (const e of empList) {
  e.managerId = resolveManager(e.id, e.deptId)
  const entitled = annualLeaveDays(e.hireDate) * 8
  e.leaveUsed.annual = Math.min(entitled, ri(0, Math.floor(entitled / 4)) * 4)
  e.leaveUsed.personal = ri(0, 4) * 4
  e.leaveUsed.sick = ri(0, 5) * 4
  e.leaveUsed.family = ri(0, 1) * 4
  e.leaveUsed.menstrual = e.gender === '女' ? ri(0, 3) * 8 : 0
  e.compHours = ri(0, 6) * 2
}

export const employees = reactive<Employee[]>(empList)
export const activeEmployees = (): Employee[] => employees.filter((e) => e.status !== '離職')
export const getEmp = (id: string | null | undefined): Employee | undefined => employees.find((e) => e.id === id)
export const getDept = (id: string | null | undefined): Department | undefined => departments.find((d) => d.id === id)
export const deptName = (id: string | null | undefined): string => getDept(id)?.name || ''
export const empName = (id: string | null | undefined): string => getEmp(id)?.name || ''

/** 部門及所有下層部門 id */
export function deptAndChildren(id: string): string[] {
  const out = [id]
  for (const d of departments.filter((x) => x.parentId === id)) out.push(...deptAndChildren(d.id))
  return out
}
/** 主管管轄的員工（直屬及間接） */
export function subordinatesOf(managerId: string): Employee[] {
  const result: Employee[] = []
  const walk = (mid: string): void => {
    for (const e of employees.filter((x) => x.managerId === mid && x.status !== '離職')) {
      result.push(e)
      walk(e.id)
    }
  }
  walk(managerId)
  return result
}

// ---------- 假別 ----------
export const leaveTypes = reactive<LeaveType[]>([
  { code: 'annual', name: '特別休假', quotaDays: null, quotaText: '依年資', payRatio: 1, unit: 1, attachment: false, fullAttendance: false, color: '#409EFF', note: '勞基法第38條，週年制' },
  { code: 'personal', name: '事假', quotaDays: 14, quotaText: '14 日', payRatio: 0, unit: 1, attachment: false, fullAttendance: true, color: '#909399', note: '家庭照顧假併入計算' },
  { code: 'sick', name: '普通傷病假', quotaDays: 30, quotaText: '30 日（未住院）', payRatio: 0.5, unit: 1, attachment: true, fullAttendance: true, color: '#E6A23C', note: '連續 3 日以上需檢附證明' },
  { code: 'menstrual', name: '生理假', quotaDays: 12, quotaText: '每月 1 日', payRatio: 0.5, unit: 1, attachment: false, fullAttendance: false, color: '#F56C6C', note: '全年 3 日內不併入病假' },
  { code: 'marriage', name: '婚假', quotaDays: 8, quotaText: '8 日', payRatio: 1, unit: 4, attachment: true, fullAttendance: false, color: '#E91E63', note: '' },
  { code: 'funeral', name: '喪假', quotaDays: 8, quotaText: '3 / 6 / 8 日', payRatio: 1, unit: 4, attachment: true, fullAttendance: false, color: '#606266', note: '依親屬關係' },
  { code: 'official', name: '公假', quotaDays: null, quotaText: '依實際', payRatio: 1, unit: 1, attachment: true, fullAttendance: false, color: '#67C23A', note: '' },
  { code: 'injury', name: '公傷病假', quotaDays: null, quotaText: '依實際', payRatio: 1, unit: 1, attachment: true, fullAttendance: false, color: '#795548', note: '' },
  { code: 'maternity', name: '產假', quotaDays: 56, quotaText: '8 週', payRatio: 1, unit: 8, attachment: true, fullAttendance: false, color: '#FF9800', note: '依懷孕週數' },
  { code: 'prenatal', name: '產檢假', quotaDays: 7, quotaText: '7 日', payRatio: 1, unit: 1, attachment: false, fullAttendance: false, color: '#FFB74D', note: '' },
  { code: 'paternity', name: '陪產檢及陪產假', quotaDays: 7, quotaText: '7 日', payRatio: 1, unit: 1, attachment: true, fullAttendance: false, color: '#00BCD4', note: '' },
  { code: 'family', name: '家庭照顧假', quotaDays: 7, quotaText: '7 日', payRatio: 0, unit: 1, attachment: false, fullAttendance: false, color: '#8BC34A', note: '併入事假計算' },
  { code: 'comp', name: '補休', quotaDays: null, quotaText: '依加班時數', payRatio: 1, unit: 1, attachment: false, fullAttendance: false, color: '#3F51B5', note: `加班換補休，${6} 個月內使用` }
])
export const leaveTypeName = (code: string): string => leaveTypes.find((t) => t.code === code)?.name || code

/** 員工假別餘額（時數） */
export function getLeaveBalances(emp: Employee): LeaveBalance[] {
  const hire = dayjs(emp.hireDate)
  let anniv = hire.year(TODAY.year())
  if (anniv.isAfter(TODAY)) anniv = anniv.subtract(1, 'year')
  if (anniv.isBefore(hire)) anniv = hire
  const annualTotal = annualLeaveDays(emp.hireDate) * 8
  const list = [
    { code: 'annual', name: '特別休假', total: annualTotal, used: emp.leaveUsed.annual, expire: anniv.add(1, 'year').subtract(1, 'day').format('YYYY-MM-DD') },
    { code: 'comp', name: '補休', total: emp.compHours + 4, used: 4, expire: TODAY.add(systemParams.compExpireMonths, 'month').format('YYYY-MM-DD') },
    { code: 'personal', name: '事假', total: 14 * 8, used: emp.leaveUsed.personal + emp.leaveUsed.family, expire: `${TODAY.year()}-12-31` },
    { code: 'sick', name: '普通傷病假', total: 30 * 8, used: emp.leaveUsed.sick, expire: `${TODAY.year()}-12-31` },
    { code: 'family', name: '家庭照顧假', total: 7 * 8, used: emp.leaveUsed.family, expire: `${TODAY.year()}-12-31` }
  ]
  if (emp.gender === '女') list.push({ code: 'menstrual', name: '生理假', total: 12 * 8, used: emp.leaveUsed.menstrual, expire: `${TODAY.year()}-12-31` })
  return list.map((b) => ({ ...b, remain: Math.max(0, b.total - b.used) }))
}

// ---------- 簽核申請單：請假 / 加班 / 補卡 ----------
export const leaveRequests = reactive<LeaveRequest[]>([])
export const overtimeRequests = reactive<OvertimeRequest[]>([])
export const correctionRequests = reactive<CorrectionRequest[]>([])
let reqSeq = 1

function approverChain(empId: string, days: number): string[] {
  const emp = getEmp(empId)!
  const chain: string[] = []
  if (emp.managerId) chain.push(emp.managerId)
  if (days > 3 && emp.managerId) {
    const m2 = getEmp(emp.managerId)?.managerId
    if (m2) chain.push(m2)
  }
  if (!chain.length) chain.push('E003')
  return chain
}

function buildLogs(
  empId: string,
  created: Dayjs,
  chain: string[],
  status: RequestStatus,
  rejectReason?: string
): { logs: ApprovalLog[]; currentApproverId: string | null } {
  const logs: ApprovalLog[] = [{ action: '送出申請', userId: empId, time: created.format('YYYY-MM-DD HH:mm'), comment: '' }]
  let t = created
  let currentApproverId: string | null = null
  for (let i = 0; i < chain.length; i++) {
    t = t.add(ri(1, 20), 'hour')
    if (status === '已核准') {
      logs.push({ action: '核准', userId: chain[i], time: t.format('YYYY-MM-DD HH:mm'), comment: pick(['', '同意', 'OK', '請做好交接']) })
    } else if (status === '駁回') {
      logs.push({ action: '駁回', userId: chain[i], time: t.format('YYYY-MM-DD HH:mm'), comment: rejectReason || '專案時程緊迫，請改期' })
      break
    } else if (status === '待簽核') {
      currentApproverId = chain[i]
      break
    }
  }
  return { logs, currentApproverId }
}

function addLeave(
  empId: string,
  code: string,
  start: ConfigType,
  hours: number,
  status: RequestStatus,
  reason: string,
  created?: Dayjs
): void {
  const emp = getEmp(empId)
  if (!emp) return
  const s = dayjs(start)
  let end: Dayjs
  if (hours >= 8) {
    const days = Math.ceil(hours / 8)
    end = (days > 1 ? addWorkdays(s, days - 1) : s).hour(18).minute(0)
  } else {
    end = s.add(hours + (s.hour() < 12 && s.hour() + hours > 12 ? 1 : 0), 'hour')
  }
  const chain = approverChain(empId, hours / 8)
  const c = created || s.subtract(ri(2, 10), 'day').hour(ri(9, 17)).minute(ri(0, 59))
  const { logs, currentApproverId } = buildLogs(empId, c, chain, status)
  const agent = employees.find((x) => x.deptId === emp.deptId && x.id !== empId && !['離職', '留職停薪'].includes(x.status))
  leaveRequests.push({
    id: 'LV' + c.format('YYMM') + pad(reqSeq++, 4),
    formType: 'leave',
    empId,
    code,
    start: s.format('YYYY-MM-DD HH:mm'),
    end: end.format('YYYY-MM-DD HH:mm'),
    hours,
    reason,
    agentId: agent?.id || null,
    status,
    chain,
    currentApproverId,
    logs,
    createdAt: c.format('YYYY-MM-DD HH:mm')
  })
}

function addOvertime(
  empId: string,
  date: ConfigType,
  type: OvertimeType,
  hours: number,
  comp: '加班費' | '補休',
  status: RequestStatus,
  reason: string
): void {
  const d = dayjs(date)
  const startMin = type === 'weekday' ? 18 * 60 + 30 : 9 * 60
  const endMin = startMin + hours * 60 + (type !== 'weekday' && hours > 4 ? 60 : 0)
  const chain = approverChain(empId, 0)
  const c = d.subtract(ri(0, 2), 'day').hour(ri(10, 17)).minute(ri(0, 59))
  const { logs, currentApproverId } = buildLogs(empId, c, chain, status, '本週已加班過多，請調整')
  overtimeRequests.push({
    id: 'OT' + c.format('YYMM') + pad(reqSeq++, 4),
    formType: 'overtime',
    empId,
    date: d.format('YYYY-MM-DD'),
    type,
    start: hm(startMin),
    end: hm(Math.min(endMin, 23 * 60 + 59)),
    hours,
    compensation: comp,
    reason,
    status,
    chain,
    currentApproverId,
    logs,
    createdAt: c.format('YYYY-MM-DD HH:mm')
  })
}

const PREV = TODAY.subtract(1, 'month').startOf('month')
const CUR = TODAY.startOf('month')

addLeave('E012', 'annual', nextWorkday(PREV.add(8, 'day')).hour(9), 16, '已核准', '家族旅遊')
addLeave('E012', 'sick', nextWorkday(PREV.add(20, 'day')).hour(9), 8, '已核准', '感冒就醫')
addLeave('E012', 'personal', nextWorkday(CUR.add(2, 'day')).hour(14), 4, '已核准', '辦理銀行事務')
addLeave('E012', 'annual', addWorkdays(TODAY, 4).hour(9), 8, '待簽核', '個人休假')
addLeave('E012', 'comp', addWorkdays(TODAY, 9).hour(14), 4, '待簽核', '補休')

const leaveReasons: Record<string, string[]> = {
  annual: ['個人休假', '出國旅遊', '家庭旅遊', '處理私事', '休息充電'],
  personal: ['辦理私人事務', '小孩學校活動', '家中修繕', '陪同家人就醫'],
  sick: ['身體不適就醫', '感冒發燒', '腸胃炎', '牙科治療'],
  family: ['照顧生病子女', '家人住院陪伴'],
  menstrual: ['生理期不適'],
  comp: ['加班補休'],
  marriage: ['本人結婚'],
  funeral: ['祖父喪事']
}
const codeWeights = ['annual', 'annual', 'annual', 'annual', 'personal', 'personal', 'sick', 'sick', 'comp', 'family', 'menstrual']
const leaveCandidates = employees.filter((e) => !['離職', '留職停薪'].includes(e.status) && e.id !== 'E012' && e.id !== 'E001')
for (let i = 0; i < 42; i++) {
  const emp = pick(leaveCandidates)
  let code = pick(codeWeights)
  if (code === 'menstrual' && emp.gender !== '女') code = 'sick'
  const isFuture = i % 3 === 0
  const base = isFuture ? addWorkdays(TODAY, ri(1, 15)) : nextWorkday(PREV.add(ri(0, TODAY.diff(PREV, 'day') - 1), 'day'))
  const hours = code === 'menstrual' ? 8 : pick([4, 8, 8, 8, 16, 24, 40])
  if (!isFuture && base.isAfter(TODAY)) continue
  const status = isFuture
    ? pick<RequestStatus>(['待簽核', '待簽核', '待簽核', '已核准'])
    : pick<RequestStatus>(['已核准', '已核准', '已核准', '已核准', '已核准', '駁回'])
  const startHour = hours === 4 ? pick([9, 14]) : 9
  addLeave(emp.id, code, base.hour(startHour), hours, status, pick(leaveReasons[code] || ['個人事務']))
}
addLeave('E026', 'annual', addWorkdays(TODAY, 3).hour(9), 32, '待簽核', '出國旅遊')
addLeave('E029', 'sick', TODAY.hour(9), 8, '待簽核', '發燒就醫', TODAY.hour(8).minute(12))
addLeave('E009', 'annual', addWorkdays(TODAY, 6).hour(9), 8, '待簽核', '個人休假')

const otCandidates = employees.filter((e) => ['D21', 'D22', 'D31', 'D32', 'D41', 'D42'].includes(e.deptId) && e.status !== '離職')
const otReasons = ['專案上線趕工', '客戶需求緊急處理', '月底出貨', '系統維護作業', '展覽準備', '年底盤點', '客訴處理', '產品測試']
for (const emp of otCandidates) {
  const n = ri(0, 4)
  for (let i = 0; i < n; i++) {
    const day = PREV.add(ri(0, PREV.daysInMonth() - 1), 'day')
    const type: OvertimeType = isWorkday(day) ? 'weekday' : holidayName(day) ? 'holiday' : 'restday'
    const hours = type === 'weekday' ? pick([1, 2, 2, 3, 4]) : pick([4, 6, 8])
    addOvertime(emp.id, day, type, hours, pick(['加班費', '加班費', '補休']), pick<RequestStatus>(['已核准', '已核准', '已核准', '駁回']), pick(otReasons))
  }
  if (rand() < 0.45) {
    const day = CUR.add(ri(0, Math.max(0, TODAY.date() - 1)), 'day')
    const type: OvertimeType = isWorkday(day) ? 'weekday' : holidayName(day) ? 'holiday' : 'restday'
    const hours = type === 'weekday' ? pick([1, 2, 3]) : pick([4, 8])
    addOvertime(emp.id, day, type, hours, pick(['加班費', '補休']), pick<RequestStatus>(['已核准', '待簽核', '待簽核']), pick(otReasons))
  }
}
addOvertime('E012', nextWorkday(PREV.add(12, 'day')), 'weekday', 3, '加班費', '已核准', '專案上線趕工')
addOvertime('E012', nextWorkday(PREV.add(18, 'day')), 'weekday', 2, '補休', '已核准', '系統維護作業')
addOvertime('E012', TODAY.subtract(1, 'day'), isWorkday(TODAY.subtract(1, 'day')) ? 'weekday' : 'restday', 2, '加班費', '待簽核', '版本發布')

for (let i = 0; i < 6; i++) {
  const emp = pick(leaveCandidates)
  const d = nextWorkday(TODAY.subtract(ri(1, 9), 'day'))
  if (d.isAfter(TODAY)) continue
  const chain = approverChain(emp.id, 0)
  const status: RequestStatus = i < 3 ? '待簽核' : '已核准'
  const c = d.add(1, 'day').hour(9).minute(ri(0, 59))
  const { logs, currentApproverId } = buildLogs(emp.id, c, chain, status)
  correctionRequests.push({
    id: 'CR' + c.format('YYMM') + pad(reqSeq++, 4),
    formType: 'correction',
    empId: emp.id,
    date: d.format('YYYY-MM-DD'),
    punchType: pick(['上班', '下班']),
    time: pick(['08:52', '18:05', '18:30', '08:47']),
    reason: pick(['忘記打卡', '手機沒電', '外出拜訪客戶直接回家', 'GPS 定位失敗']),
    status,
    chain,
    currentApproverId,
    logs,
    createdAt: c.format('YYYY-MM-DD HH:mm')
  })
}

// ---------- 排班 / 出勤 ----------
export function getShift(emp: Employee, date: ConfigType): Shift {
  if (['D31', 'D32'].includes(emp.deptId)) return shifts[1]
  if (['D41', 'D42'].includes(emp.deptId)) {
    const week = dayjs(date).diff(dayjs('2024-01-01'), 'week')
    const n = Number(emp.id.slice(1))
    return (week + n) % 2 === 0 ? shifts[2] : shifts[3]
  }
  return shifts[0]
}

function leaveOnDate(empId: string, date: ConfigType): LeaveRequest | undefined {
  const ds = dayjs(date).format('YYYY-MM-DD')
  return leaveRequests.find(
    (l) => l.empId === empId && l.status === '已核准' && l.start.slice(0, 10) <= ds && l.end.slice(0, 10) >= ds
  )
}

/** 取得員工某日出勤（依亂數模擬打卡） */
export function getDailyAttendance(emp: Employee, date: ConfigType): DailyAttendance {
  const d = dayjs(date).startOf('day')
  const ds = d.format('YYYY-MM-DD')
  const shift = getShift(emp, d)
  const base: DailyAttendance = { date: ds, empId: emp.id, shift, in: '', out: '', status: '', note: '', workHours: 0 }
  if (d.isBefore(dayjs(emp.hireDate)) || (emp.leaveDate && d.isAfter(dayjs(emp.leaveDate)))) return { ...base, status: '非在職' }
  if (emp.status === '留職停薪') return { ...base, status: '留職停薪' }
  if (!isWorkday(d)) return { ...base, status: holidayName(d) ? '國定假日' : '休息日', note: holidayName(d) || '' }
  if (d.isAfter(TODAY)) return { ...base, status: '未到' }
  const lv = leaveOnDate(emp.id, d)
  if (lv && lv.hours >= 8) return { ...base, status: '請假', note: leaveTypeName(lv.code) }

  const r = hashRand(emp.id + ds)
  const r2 = hashRand(ds + emp.id + 'o')
  const s = toMin(shift.start)
  const e = toMin(shift.end)
  let inMin: number
  let status = '正常'
  if (r < 0.006) return { ...base, status: '曠職' }
  if (r < 0.07) {
    inMin = s + shift.flex + 1 + Math.floor(r2 * 35)
    status = '遲到'
  } else {
    inMin = s - 5 - Math.floor(r2 * 35) + Math.floor(hashRand(ds + emp.id) * shift.flex)
  }
  const offset = Math.max(0, Math.min(shift.flex, inMin - s))
  let outMin = e + offset + Math.floor(hashRand(emp.id + ds + 'x') * 90)
  let out = hm(outMin)
  if (r > 0.07 && r < 0.085) {
    outMin = e - 10 - Math.floor(r2 * 40)
    out = hm(outMin)
    status = '早退'
  }
  if (r > 0.97) {
    out = ''
    status = '未打卡'
  }
  if (d.isSame(TODAY, 'day')) {
    const now = dayjs()
    const nowMin = now.hour() * 60 + now.minute()
    if (nowMin < inMin) return { ...base, status: '尚未上班' }
    if (nowMin < outMin) {
      out = ''
      status = status === '遲到' ? '遲到' : '上班中'
    }
  }
  const note = lv ? `${leaveTypeName(lv.code)} ${lv.hours}h` : ''
  const workHours = out ? Math.max(0, (toMin(out) - inMin - 60) / 60) : 0
  return { ...base, in: hm(inMin), out, status, note, workHours: Math.round(workHours * 10) / 10 }
}

export function getMonthAttendance(emp: Employee, month: ConfigType): DailyAttendance[] {
  const m = dayjs(month).startOf('month')
  const list: DailyAttendance[] = []
  for (let i = 0; i < m.daysInMonth(); i++) list.push(getDailyAttendance(emp, m.add(i, 'day')))
  return list
}

// ---------- 薪資 ----------
export const payrollPeriods = reactive<PayrollPeriod[]>(
  Array.from({ length: 6 }, (_, i) => {
    const m = TODAY.subtract(i + 1, 'month').startOf('month')
    return {
      id: m.format('YYYY-MM'),
      name: m.format('YYYY 年 MM 月'),
      start: m.format('YYYY-MM-DD'),
      end: m.endOf('month').format('YYYY-MM-DD'),
      payDate: m.add(1, 'month').date(5).format('YYYY-MM-DD'),
      step: i === 0 ? 2 : 6,
      status: i === 0 ? '試算中' : '已發放'
    }
  })
)

const payslipCache = new Map<string, Payslip[]>()
export function clearPayrollCache(): void {
  payslipCache.clear()
}
export function getPayslips(periodId: string): Payslip[] {
  if (payslipCache.has(periodId)) return payslipCache.get(periodId)!
  const m = dayjs(periodId + '-01')
  const mEnd = m.endOf('month')
  const list: Payslip[] = []
  for (const emp of employees) {
    if (dayjs(emp.hireDate).isAfter(mEnd)) continue
    if (emp.leaveDate && dayjs(emp.leaveDate).isBefore(m)) continue
    if (emp.status === '留職停薪') continue
    const overtime = overtimeRequests
      .filter((o) => o.empId === emp.id && o.status === '已核准' && o.compensation === '加班費' && o.date.startsWith(periodId))
      .map((o) => ({ type: o.type, hours: o.hours }))
    const leaves = leaveRequests
      .filter((l) => l.empId === emp.id && l.status === '已核准' && l.start.startsWith(periodId))
      .map((l) => ({ code: l.code, hours: l.hours }))
    if (!leaves.length && hashRand(emp.id + periodId + 'lv') < 0.2) leaves.push({ code: pick(['personal', 'sick']), hours: 8 })
    const att = getMonthAttendance(emp, m)
    const lateCount = att.filter((a) => a.status === '遲到').length
    let ratio = 1
    const hire = dayjs(emp.hireDate)
    if (hire.isAfter(m)) ratio = (m.daysInMonth() - hire.date() + 1) / m.daysInMonth()
    if (emp.leaveDate && dayjs(emp.leaveDate).isBefore(mEnd)) ratio = dayjs(emp.leaveDate).date() / m.daysInMonth()
    const bonus = ['D21', 'D22'].includes(emp.deptId) ? round100(hashRand(emp.id + periodId) * 15000) : 0
    const slip = calcPayslip(emp, { overtime, leaves, lateCount, bonus, workDaysRatio: ratio }, systemParams, leaveTypes)
    list.push({ id: `${periodId}-${emp.id}`, periodId, empId: emp.id, lateCount, ...slip })
  }
  payslipCache.set(periodId, list)
  return list
}

// ---------- 公告 / 稽核 / 通知 ----------
export const announcements = reactive<Announcement[]>([
  { id: 1, title: `${TODAY.year() + 1} 年度國定假日及補班日公告`, date: TODAY.subtract(2, 'day').format('YYYY-MM-DD'), author: '人資課', top: true, readRequired: true, content: '依行政院人事行政總處公告，明年度共有 116 天休假日，詳細日期請參閱附件，請各部門提早安排工作。' },
  { id: 2, title: '年終尾牙活動報名開始', date: TODAY.subtract(4, 'day').format('YYYY-MM-DD'), author: '管理部', top: false, readRequired: false, content: '今年尾牙訂於 1 月 22 日（五）晚上 6 點於圓山大飯店舉行，請於本月 20 日前完成報名。' },
  { id: 3, title: '特別休假年度結算提醒', date: TODAY.subtract(7, 'day').format('YYYY-MM-DD'), author: '人資課', top: true, readRequired: true, content: '採週年制之同仁，請留意特休到期日；未休完之特休將依規定折算工資，或經雙方協商遞延至次一年度。' },
  { id: 4, title: '資訊安全宣導：請勿點擊不明連結', date: TODAY.subtract(12, 'day').format('YYYY-MM-DD'), author: '資訊室', top: false, readRequired: false, content: '近期出現偽冒薪資單通知之釣魚郵件，本系統薪資單一律於 HRMS 內查詢，請勿點擊來路不明之連結。' },
  { id: 5, title: '員工健康檢查通知', date: TODAY.subtract(20, 'day').format('YYYY-MM-DD'), author: '人資課', top: false, readRequired: false, content: '年度員工健檢將於下月 15～17 日於公司 B1 會議室進行，請上系統預約時段。' }
])

const auditActions: Array<[string, string, string]> = [
  ['登入系統', '', 'login'],
  ['查看薪資單', '薪資', 'view'],
  ['修改員工資料', '員工', 'update'],
  ['匯出報表', '報表', 'export'],
  ['核准請假單', '簽核', 'approve'],
  ['調整投保薪資', '勞健保', 'update'],
  ['執行薪資試算', '薪資', 'execute'],
  ['新增員工', '員工', 'create'],
  ['修改系統參數', '系統', 'update']
]
export const auditLogs = reactive<AuditLog[]>(
  Array.from({ length: 40 }, (_, i) => {
    const [action, module, type] = pick(auditActions)
    const user = pick(['E003', 'E004', 'E004', 'E008', 'E001', 'E012', 'E006'])
    const target = module === '員工' || module === '薪資' || module === '勞健保' ? pick(employees).name : ''
    return {
      id: i + 1,
      time: TODAY.subtract(ri(0, 14), 'day').hour(ri(8, 19)).minute(ri(0, 59)).second(ri(0, 59)).format('YYYY-MM-DD HH:mm:ss'),
      userId: user,
      action,
      module: module || '系統',
      type,
      target,
      ip: `210.61.12.${ri(10, 200)}`,
      detail: type === 'update' && module === '員工' ? '通訊地址：舊值 → 新值' : type === 'export' ? '員工名冊.xlsx' : ''
    }
  }).sort((a, b) => (a.time < b.time ? 1 : -1))
)

export const roles = reactive<RoleDefinition[]>([
  { code: 'admin', name: '系統管理員', desc: '系統參數、帳號、權限設定' },
  { code: 'hr', name: '人資', desc: '所有人事、出勤、薪資作業' },
  { code: 'executive', name: '高階主管', desc: '全公司報表、最終簽核' },
  { code: 'manager', name: '主管', desc: '簽核部屬申請、查看部門出勤' },
  { code: 'employee', name: '一般員工', desc: '自助服務' }
])

export function userRoleOf(emp: Employee): RoleCode[] {
  if (emp.id === 'E001') return ['executive', 'manager']
  if (emp.id === 'E003') return ['hr', 'manager']
  if (emp.id === 'E004') return ['hr', 'admin']
  if (departments.some((d) => d.managerId === emp.id)) return ['manager']
  return ['employee']
}

export const accounts = reactive<Account[]>(
  employees.map((e) => ({
    empId: e.id,
    username: e.email.split('@')[0],
    roles: userRoleOf(e),
    enabled: e.status !== '離職',
    mfa: ['E003', 'E004', 'E001'].includes(e.id),
    lastLogin: e.status === '離職' ? e.leaveDate + ' 17:30' : TODAY.subtract(ri(0, 5), 'day').hour(ri(8, 10)).minute(ri(0, 59)).format('YYYY-MM-DD HH:mm')
  }))
)

/** 人事異動紀錄 */
export function getEmploymentHistory(emp: Employee): EmploymentHistoryItem[] {
  const h: EmploymentHistoryItem[] = [{ date: emp.hireDate, type: '到職', content: `到職，${deptName(emp.deptId)} ${emp.title}` }]
  const hire = dayjs(emp.hireDate)
  if (TODAY.diff(hire, 'month') >= 3) h.push({ date: emp.probationEnd, type: '轉正', content: '試用期滿，轉為正式員工' })
  let y = hire.add(1, 'year')
  let sal = emp.salary
  const raises: Array<Dayjs & { __text?: string }> = []
  while (y.isBefore(TODAY)) {
    if (hashRand(emp.id + y.year()) < 0.6) raises.push(y)
    y = y.add(1, 'year')
  }
  for (let i = raises.length - 1; i >= 0; i--) {
    const before = round100(sal / 1.04)
    raises[i].__text = `調薪 ${before.toLocaleString()} → ${sal.toLocaleString()}`
    sal = before
  }
  raises.forEach((r) => h.push({ date: r.month(0).date(1).format('YYYY-MM-DD'), type: '調薪', content: r.__text || '' }))
  if (emp.leaveDate) h.push({ date: emp.leaveDate, type: '離職', content: `離職，原因：${emp.leaveReason}` })
  if (emp.status === '留職停薪') h.push({ date: TODAY.subtract(2, 'month').format('YYYY-MM-DD'), type: '留職停薪', content: '育嬰留職停薪' })
  return h.sort((a, b) => (a.date < b.date ? 1 : -1))
}

/** 每月人數 / 到職 / 離職 */
export function monthlyHeadcount(n = 12): Array<{ month: string; count: number; hires: number; leaves: number }> {
  const out: Array<{ month: string; count: number; hires: number; leaves: number }> = []
  for (let i = n - 1; i >= 0; i--) {
    const m = TODAY.subtract(i, 'month')
    const s = m.startOf('month')
    const e = m.endOf('month')
    const count = employees.filter((x) => !dayjs(x.hireDate).isAfter(e) && (!x.leaveDate || dayjs(x.leaveDate).isAfter(e))).length
    const hires = employees.filter((x) => !dayjs(x.hireDate).isBefore(s) && !dayjs(x.hireDate).isAfter(e)).length
    const leaves = employees.filter((x) => x.leaveDate && !dayjs(x.leaveDate).isBefore(s) && !dayjs(x.leaveDate).isAfter(e)).length
    out.push({ month: m.format('YYYY-MM'), count, hires, leaves })
  }
  return out
}

/** 加退保清單 */
export function getInsuranceChanges(): InsuranceChange[] {
  const list: InsuranceChange[] = []
  for (const e of employees) {
    if (TODAY.diff(dayjs(e.hireDate), 'day') <= 75) {
      list.push({ empId: e.id, type: '加保', date: e.hireDate, status: TODAY.diff(dayjs(e.hireDate), 'day') > 3 ? '已申報' : '待申報' })
    }
    if (e.leaveDate && TODAY.diff(dayjs(e.leaveDate), 'day') <= 75) {
      list.push({ empId: e.id, type: '退保', date: e.leaveDate, status: '已申報' })
    }
  }
  list.push({ empId: 'E016', type: '調整', date: CUR.format('YYYY-MM-DD'), status: '待申報' })
  list.push({ empId: 'E024', type: '調整', date: CUR.format('YYYY-MM-DD'), status: '待申報' })
  return list.sort((a, b) => (a.date < b.date ? 1 : -1))
}
