// 人資計算規則（依規格書 M04 / M05 / M07 / M08）
// 注意：法規數值皆由 systemParams 參數化，實際上線前請依主管機關最新公告調整
import dayjs, { type ConfigType } from 'dayjs'
import type {
  Employee,
  InsuranceCalculation,
  LeaveType,
  OvertimeType,
  PayLineItem,
  PayslipCalculation,
  SystemParams
} from '@/types/hr'

export const fmtMoney = (n: number | string | null | undefined): string =>
  Math.round(Number(n) || 0).toLocaleString('zh-TW')

export const fmtDate = (d: ConfigType, f = 'YYYY-MM-DD'): string => (d ? dayjs(d).format(f) : '')

/** 年資（年，含小數） */
export function serviceYears(hireDate: ConfigType, ref: ConfigType = dayjs()): number {
  return +(dayjs(ref).diff(dayjs(hireDate), 'month', true) / 12).toFixed(1)
}

/** 特休天數（勞基法第 38 條，週年制） */
export function annualLeaveDays(hireDate: ConfigType, ref: ConfigType = dayjs()): number {
  const m = dayjs(ref).diff(dayjs(hireDate), 'month')
  if (m < 6) return 0
  if (m < 12) return 3
  const y = Math.floor(m / 12)
  if (y < 2) return 7
  if (y < 3) return 10
  if (y < 5) return 14
  if (y < 10) return 15
  return Math.min(30, 15 + (y - 9))
}

/** 特休規則表（顯示用） */
export const ANNUAL_LEAVE_RULES: Array<{ range: string; days: string }> = [
  { range: '6 個月以上未滿 1 年', days: '3 日' },
  { range: '1 年以上未滿 2 年', days: '7 日' },
  { range: '2 年以上未滿 3 年', days: '10 日' },
  { range: '3 年以上未滿 5 年', days: '每年 14 日' },
  { range: '5 年以上未滿 10 年', days: '每年 15 日' },
  { range: '10 年以上', days: '每 1 年加 1 日，至 30 日為止' }
]

/** 平日每小時工資 = (本薪 + 經常性津貼) / 30 / 8 */
export function hourlyWage(emp: Employee): number {
  return (emp.salary + emp.positionAllowance + emp.mealAllowance) / 30 / 8
}

export const OT_TYPES: Record<OvertimeType, string> = {
  weekday: '平日延長工時',
  restday: '休息日加班',
  holiday: '國定假日加班'
}

export interface OvertimeSegment {
  label: string
  hours: number
  rate: number
  amount: number
}

/** 加班費計算（勞基法第 24、39 條） */
export function overtimePay(
  hourly: number,
  hours: number,
  type: OvertimeType
): { amount: number; segments: OvertimeSegment[] } {
  const segs: OvertimeSegment[] = []
  const take = (segments: Array<[number, number, string]>, h: number): void => {
    let remain = h
    for (const [len, rate, label] of segments) {
      if (remain <= 0) break
      const hh = Math.min(len, remain)
      segs.push({ label, hours: hh, rate, amount: hourly * hh * rate })
      remain -= hh
    }
  }
  if (type === 'weekday') {
    take(
      [
        [2, 4 / 3, '第1~2小時 ×1⅓'],
        [2, 5 / 3, '第3~4小時 ×1⅔']
      ],
      hours
    )
  } else if (type === 'restday') {
    take(
      [
        [2, 4 / 3, '第1~2小時 ×1⅓'],
        [6, 5 / 3, '第3~8小時 ×1⅔'],
        [4, 8 / 3, '第9~12小時 ×2⅔']
      ],
      hours
    )
  } else if (type === 'holiday') {
    segs.push({ label: '8小時內加發一日工資', hours: Math.min(8, hours), rate: 1, amount: hourly * 8 })
    if (hours > 8) {
      take(
        [
          [2, 4 / 3, '超過8小時 第1~2小時 ×1⅓'],
          [2, 5 / 3, '超過8小時 第3~4小時 ×1⅔']
        ],
        hours - 8
      )
    }
  }
  const amount = Math.round(segs.reduce((s, x) => s + x.amount, 0))
  return { amount, segments: segs }
}

/** 投保級距表（示範用，請依每年公告更新） */
export const GRADES: number[] = [
  29500, 30300, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800, 48200, 50600,
  53000, 55400, 57800, 60800, 63800, 66800, 69800, 72800, 76500, 80200, 83900, 87600, 92100,
  96600, 101100, 105600, 110100, 115500, 120900, 126300, 131700, 137100, 142500, 147900, 150000,
  156400, 162800, 169200, 175600, 182000, 189500, 197000, 204500, 212000, 219500
]

export function findGrade(amount: number, max = Infinity): number {
  const g = GRADES.find((x) => x >= amount) ?? GRADES[GRADES.length - 1]
  return Math.min(g, max)
}

/** 勞健保、勞退計算 */
export function calcInsurance(emp: Employee, p: SystemParams): InsuranceCalculation {
  const wage = emp.salary + emp.positionAllowance + emp.mealAllowance
  const laborGrade = findGrade(wage, p.laborMaxGrade)
  const occGrade = findGrade(wage, p.occMaxGrade)
  const healthGrade = findGrade(wage, p.healthMaxGrade)
  const pensionGrade = findGrade(wage, p.pensionMaxGrade)
  const laborRate = p.laborRate + p.employmentRate
  const dep = Math.min(emp.dependents || 0, 3)
  return {
    wage,
    laborGrade,
    healthGrade,
    pensionGrade,
    laborEmp: Math.round(laborGrade * laborRate * 0.2),
    laborEr: Math.round(laborGrade * laborRate * 0.7),
    occEr: Math.round(occGrade * p.occRate),
    healthEmp: Math.round(healthGrade * p.healthRate * 0.3) * (1 + dep),
    healthEr: Math.round(healthGrade * p.healthRate * 0.6 * (1 + p.avgDependents)),
    pensionEr: Math.round(pensionGrade * p.pensionEmployerRate),
    pensionEmp: Math.round(pensionGrade * (emp.pensionSelfRate || 0))
  }
}

export interface PayslipInput {
  overtime?: Array<{ type: OvertimeType; hours: number }>
  leaves?: Array<{ code: string; hours: number }>
  lateCount?: number
  bonus?: number
  workDaysRatio?: number
}

/** 薪資單計算 */
export function calcPayslip(
  emp: Employee,
  data: PayslipInput,
  p: SystemParams,
  leaveTypes: LeaveType[]
): PayslipCalculation {
  const hourly = hourlyWage(emp)
  const ratio = data.workDaysRatio ?? 1
  const earnings: PayLineItem[] = []
  const deductions: PayLineItem[] = []

  const base = Math.round(emp.salary * ratio)
  earnings.push({ name: '本薪', amount: base, note: ratio < 1 ? `到職/離職按日比例 ${(ratio * 100).toFixed(0)}%` : '' })
  if (emp.positionAllowance) {
    earnings.push({ name: '職務加給', amount: Math.round(emp.positionAllowance * ratio), note: '' })
  }
  earnings.push({ name: '伙食津貼', amount: Math.round(emp.mealAllowance * ratio), note: '免稅額 3,000 元' })

  let otHours = 0
  let otAmount = 0
  for (const o of data.overtime || []) {
    otHours += o.hours
    otAmount += overtimePay(hourly, o.hours, o.type).amount
  }
  if (otAmount) earnings.push({ name: '加班費', amount: otAmount, note: `共 ${otHours} 小時` })

  let leaveDeduct = 0
  const leaveNotes: string[] = []
  for (const l of data.leaves || []) {
    const lt = leaveTypes.find((t) => t.code === l.code)
    if (!lt || lt.payRatio >= 1) continue
    const amt = Math.round(hourly * l.hours * (1 - lt.payRatio))
    if (amt) {
      leaveDeduct += amt
      leaveNotes.push(`${lt.name}${l.hours}h`)
    }
  }
  const hasDeductLeave = leaveDeduct > 0
  const fullAttendance = !hasDeductLeave && !data.lateCount && ratio === 1
  if (fullAttendance) earnings.push({ name: '全勤獎金', amount: p.fullAttendanceBonus, note: '' })
  if (data.bonus) earnings.push({ name: '績效獎金', amount: data.bonus, note: '' })

  const ins = calcInsurance(emp, p)
  if (leaveDeduct) deductions.push({ name: '請假扣薪', amount: leaveDeduct, note: leaveNotes.join('、') })
  deductions.push({ name: '勞保費(自付)', amount: ins.laborEmp, note: `投保 ${fmtMoney(ins.laborGrade)}` })
  deductions.push({
    name: '健保費(自付)',
    amount: ins.healthEmp,
    note: `投保 ${fmtMoney(ins.healthGrade)}，眷屬 ${Math.min(emp.dependents || 0, 3)} 口`
  })
  if (ins.pensionEmp) {
    deductions.push({ name: '勞退自提', amount: ins.pensionEmp, note: `${(emp.pensionSelfRate * 100).toFixed(0)}%` })
  }
  deductions.push({
    name: '職工福利金',
    amount: Math.round(emp.salary * p.welfareRate),
    note: `${(p.welfareRate * 100).toFixed(1)}%`
  })

  const gross = earnings.reduce((s, x) => s + x.amount, 0)
  const taxable = gross - Math.min(emp.mealAllowance, 3000) - ins.pensionEmp
  if (taxable > p.taxThreshold) {
    deductions.push({ name: '所得稅預扣', amount: Math.round(taxable * p.taxRate), note: `${(p.taxRate * 100).toFixed(0)}%` })
  }
  if (data.bonus && data.bonus > ins.healthGrade * 4) {
    deductions.push({
      name: '二代健保補充保費',
      amount: Math.round((data.bonus - ins.healthGrade * 4) * p.supplementRate),
      note: ''
    })
  }
  const totalDeduction = deductions.reduce((s, x) => s + x.amount, 0)
  return {
    hourly: Math.round(hourly * 100) / 100,
    earnings,
    deductions,
    gross,
    totalDeduction,
    net: gross - totalDeduction,
    otHours,
    fullAttendance,
    employer: {
      labor: ins.laborEr,
      occ: ins.occEr,
      health: ins.healthEr,
      pension: ins.pensionEr,
      total: ins.laborEr + ins.occEr + ins.healthEr + ins.pensionEr
    },
    insurance: ins
  }
}

/** 遮罩敏感資料 */
export function mask(str: string, head = 3, tail = 3): string {
  if (!str) return ''
  if (str.length <= head + tail) return str
  return str.slice(0, head) + '*'.repeat(str.length - head - tail) + str.slice(-tail)
}

/** CSV 下載 */
export function downloadCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const esc = (v: string | number | null | undefined): string => `"${String(v ?? '').replace(/"/g, '""')}"`
  const content = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n')
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
