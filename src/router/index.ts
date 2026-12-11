import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import type { RoleCode } from '@/types/hr'

export interface AppRouteMeta {
  title: string
  icon?: string
  group?: string
  roles?: RoleCode[] | null
  badge?: boolean
  parent?: string
  public?: boolean
}

export type AppMenuRoute = RouteRecordRaw & {
  path: string
  meta: AppRouteMeta
}

const ALL: RoleCode[] | null = null
const MGR: RoleCode[] = ['manager', 'hr', 'executive']
const HR: RoleCode[] = ['hr']

export const menuRoutes: AppMenuRoute[] = [
  { path: 'dashboard', name: 'dashboard', component: () => import('@/views/Dashboard.vue'), meta: { title: '首頁', icon: 'HomeFilled', roles: ALL } },

  { path: 'my/attendance', component: () => import('@/views/my/MyAttendance.vue'), meta: { title: '我的出勤', icon: 'Calendar', group: '個人服務', roles: ALL } },
  { path: 'my/leave', component: () => import('@/views/my/MyLeave.vue'), meta: { title: '請假申請', icon: 'Suitcase', group: '個人服務', roles: ALL } },
  { path: 'my/overtime', component: () => import('@/views/my/MyOvertime.vue'), meta: { title: '加班申請', icon: 'Timer', group: '個人服務', roles: ALL } },
  { path: 'my/payslip', component: () => import('@/views/my/MyPayslip.vue'), meta: { title: '我的薪資單', icon: 'Wallet', group: '個人服務', roles: ALL } },
  { path: 'my/profile', component: () => import('@/views/my/MyProfile.vue'), meta: { title: '個人資料', icon: 'User', group: '個人服務', roles: ALL } },

  { path: 'approvals', component: () => import('@/views/manage/Approvals.vue'), meta: { title: '簽核中心', icon: 'Stamp', group: '主管作業', roles: MGR, badge: true } },
  { path: 'attendance', component: () => import('@/views/manage/AttendanceManage.vue'), meta: { title: '出勤管理', icon: 'Clock', group: '主管作業', roles: MGR } },

  { path: 'employees', component: () => import('@/views/hr/Employees.vue'), meta: { title: '員工管理', icon: 'UserFilled', group: '人事管理', roles: ['hr', 'executive', 'manager'] } },
  { path: 'organization', component: () => import('@/views/hr/Organization.vue'), meta: { title: '組織架構', icon: 'Share', group: '人事管理', roles: ['hr', 'executive', 'manager', 'admin'] } },
  { path: 'schedule', component: () => import('@/views/hr/Schedule.vue'), meta: { title: '排班與行事曆', icon: 'Grid', group: '人事管理', roles: ['hr', 'manager'] } },
  { path: 'leave-settings', component: () => import('@/views/hr/LeaveSettings.vue'), meta: { title: '假別與特休', icon: 'Tickets', group: '人事管理', roles: HR } },

  { path: 'payroll', component: () => import('@/views/hr/Payroll.vue'), meta: { title: '薪資作業', icon: 'Money', group: '薪資保險', roles: HR } },
  { path: 'insurance', component: () => import('@/views/hr/Insurance.vue'), meta: { title: '勞健保管理', icon: 'FirstAidKit', group: '薪資保險', roles: HR } },

  { path: 'analytics', component: () => import('@/views/report/Analytics.vue'), meta: { title: '人力儀表板', icon: 'DataAnalysis', group: '報表分析', roles: ['hr', 'executive'] } },
  { path: 'reports', component: () => import('@/views/report/Reports.vue'), meta: { title: '報表中心', icon: 'Document', group: '報表分析', roles: ['hr', 'executive', 'manager'] } },

  { path: 'settings', component: () => import('@/views/system/Settings.vue'), meta: { title: '系統設定', icon: 'Setting', group: '系統管理', roles: ['admin', 'hr'] } }
]

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', component: () => import('@/views/Login.vue'), meta: { title: '登入', public: true } },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      ...menuRoutes,
      { path: 'employees/:id', component: () => import('@/views/hr/EmployeeDetail.vue'), meta: { title: '員工詳細資料', parent: '員工管理', roles: ['hr', 'executive', 'manager'] } }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
]

const router = createRouter({ history: createWebHashHistory(), routes })

router.beforeEach((to) => {
  const user = useUserStore()
  if (to.meta.public) return true
  if (!user.loggedIn) return { path: '/login', query: { redirect: to.fullPath } }
  const roles = (to.meta as Partial<AppRouteMeta>).roles
  if (!user.can(roles)) {
    ElMessage.warning(`「${user.roleLabel}」角色沒有「${to.meta.title}」的權限`)
    return '/dashboard'
  }
  document.title = `${to.meta.title} - HRMS 人資管理系統`
  return true
})

export default router
