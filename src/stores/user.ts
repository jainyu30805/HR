import { defineStore } from 'pinia'
import { getEmp, leaveRequests, overtimeRequests, correctionRequests } from '@/mock/data'
import type { ApprovalRequest, Employee, RoleCode } from '@/types/hr'

// 示範用：各角色對應的登入人員
export const PERSONAS: Record<RoleCode, { empId: string; label: string }> = {
  employee: { empId: 'E012', label: '一般員工' },
  manager: { empId: 'E008', label: '主管' },
  hr: { empId: 'E003', label: '人資' },
  executive: { empId: 'E001', label: '高階主管' },
  admin: { empId: 'E004', label: '系統管理員' }
}

interface SavedUser {
  loggedIn: boolean
  role: RoleCode
}

const saved: SavedUser | null = JSON.parse(sessionStorage.getItem('hrms-user') || 'null')

export const useUserStore = defineStore('user', {
  state: (): SavedUser => ({
    loggedIn: saved?.loggedIn || false,
    role: saved?.role || 'employee'
  }),
  getters: {
    empId: (s): string => PERSONAS[s.role].empId,
    emp(): Employee {
      return getEmp(this.empId)!
    },
    roleLabel: (s): string => PERSONAS[s.role].label,
    /** 待我簽核的單據 */
    pendingApprovals(): ApprovalRequest[] {
      const all: ApprovalRequest[] = [...leaveRequests, ...overtimeRequests, ...correctionRequests].filter(
        (r) => r.status === '待簽核'
      )
      if (this.role === 'hr') return all
      return all.filter((r) => r.currentApproverId === this.empId)
    }
  },
  actions: {
    persist(): void {
      sessionStorage.setItem('hrms-user', JSON.stringify({ loggedIn: this.loggedIn, role: this.role }))
    },
    login(role: RoleCode): void {
      this.role = role
      this.loggedIn = true
      this.persist()
    },
    switchRole(role: RoleCode): void {
      this.role = role
      this.persist()
    },
    logout(): void {
      this.loggedIn = false
      this.persist()
    },
    can(roles?: RoleCode[] | null): boolean {
      return !roles || roles.includes(this.role)
    }
  }
})
