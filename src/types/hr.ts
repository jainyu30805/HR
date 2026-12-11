export type RoleCode = 'employee' | 'manager' | 'hr' | 'executive' | 'admin'
export type Gender = '男' | '女'
export type EmpStatus = '在職' | '試用' | '留職停薪' | '離職'
export type EmploymentType = '正職' | '約聘' | '兼職' | '工讀'
export type OvertimeType = 'weekday' | 'restday' | 'holiday'
export type RequestStatus = '待簽核' | '已核准' | '駁回' | '已抽單'
export type FormType = 'leave' | 'overtime' | 'correction'

export interface CompanyInfo {
  name: string
  taxId: string
  owner: string
  address: string
  phone: string
  laborInsNo: string
  healthInsNo: string
  bank: string
}

export interface SystemParams {
  minMonthlyWage: number
  minHourlyWage: number
  laborRate: number
  employmentRate: number
  occRate: number
  healthRate: number
  avgDependents: number
  supplementRate: number
  pensionEmployerRate: number
  laborMaxGrade: number
  occMaxGrade: number
  healthMaxGrade: number
  pensionMaxGrade: number
  taxThreshold: number
  taxRate: number
  welfareRate: number
  fullAttendanceBonus: number
  otMonthlyLimit: number
  otMonthlyLimitExt: number
  otQuarterLimit: number
  annualLeaveSystem: string
  annualLeaveUnused: string
  compExpireMonths: number
  gpsRadius: number
  officeLat: number
  officeLng: number
  allowedIps: string
  sessionTimeout: number
  passwordExpireDays: number
  loginLockCount: number
  payDay: number
}

export interface Department {
  id: string
  name: string
  parentId: string | null
  managerId: string
}

export interface Shift {
  id: string
  code: string
  name: string
  start: string
  end: string
  breakTime: string
  flex: number
  color: string
}

export interface Holiday {
  date: string
  name: string
}

export interface EmergencyContact {
  name: string
  relation: string
  phone: string
}

export interface LeaveUsed {
  annual: number
  personal: number
  sick: number
  menstrual: number
  family: number
}

export interface Employee {
  id: string
  empNo: string
  name: string
  gender: Gender
  birthday: string
  deptId: string
  title: string
  managerId: string | null
  hireDate: string
  probationEnd: string
  leaveDate: string | null
  leaveReason: string
  type: EmploymentType
  status: EmpStatus
  workplace: string
  salary: number
  positionAllowance: number
  mealAllowance: number
  phone: string
  email: string
  nationalId: string
  bankAccount: string
  address: string
  emergency: EmergencyContact
  education: string
  dependents: number
  pensionSelfRate: number
  leaveUsed: LeaveUsed
  compHours: number
  avatarColor: string
}

export interface LeaveType {
  code: string
  name: string
  quotaDays: number | null
  quotaText: string
  payRatio: number
  unit: number
  attachment: boolean
  fullAttendance: boolean
  color: string
  note: string
}

export interface LeaveBalance {
  code: string
  name: string
  total: number
  used: number
  remain: number
  expire: string
}

export interface ApprovalLog {
  action: string
  userId: string
  time: string
  comment: string
}

export interface BaseRequest {
  id: string
  formType: FormType
  empId: string
  reason: string
  status: RequestStatus
  chain: string[]
  currentApproverId: string | null
  logs: ApprovalLog[]
  createdAt: string
}

export interface LeaveRequest extends BaseRequest {
  formType: 'leave'
  code: string
  start: string
  end: string
  hours: number
  agentId: string | null
}

export interface OvertimeRequest extends BaseRequest {
  formType: 'overtime'
  date: string
  type: OvertimeType
  start: string
  end: string
  hours: number
  compensation: '加班費' | '補休'
}

export interface CorrectionRequest extends BaseRequest {
  formType: 'correction'
  date: string
  punchType: '上班' | '下班'
  time: string
}

export type ApprovalRequest = LeaveRequest | OvertimeRequest | CorrectionRequest

export interface DailyAttendance {
  date: string
  empId: string
  shift: Shift
  in: string
  out: string
  status: string
  note: string
  workHours: number
}

export interface PayrollPeriod {
  id: string
  name: string
  start: string
  end: string
  payDate: string
  step: number
  status: '試算中' | '已發放'
}

export interface PayLineItem {
  name: string
  amount: number
  note: string
}

export interface InsuranceCalculation {
  wage: number
  laborGrade: number
  healthGrade: number
  pensionGrade: number
  laborEmp: number
  laborEr: number
  occEr: number
  healthEmp: number
  healthEr: number
  pensionEr: number
  pensionEmp: number
}

export interface PayslipCalculation {
  hourly: number
  earnings: PayLineItem[]
  deductions: PayLineItem[]
  gross: number
  totalDeduction: number
  net: number
  otHours: number
  fullAttendance: boolean
  employer: {
    labor: number
    occ: number
    health: number
    pension: number
    total: number
  }
  insurance: InsuranceCalculation
}

export interface Payslip extends PayslipCalculation {
  id: string
  periodId: string
  empId: string
  lateCount: number
}

export interface Announcement {
  id: number
  title: string
  date: string
  author: string
  top: boolean
  readRequired: boolean
  content: string
}

export interface AuditLog {
  id: number
  time: string
  userId: string
  action: string
  module: string
  type: string
  target: string
  ip: string
  detail: string
}

export interface RoleDefinition {
  code: RoleCode
  name: string
  desc: string
}

export interface Account {
  empId: string
  username: string
  roles: RoleCode[]
  enabled: boolean
  mfa: boolean
  lastLogin: string
}

export interface EmploymentHistoryItem {
  date: string
  type: string
  content: string
}

export interface InsuranceChange {
  empId: string
  type: '加保' | '退保' | '調整'
  date: string
  status: '已申報' | '待申報'
}
