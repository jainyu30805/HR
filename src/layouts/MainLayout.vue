<template>
  <el-container class="layout">
    <el-aside :width="collapsed ? '64px' : '220px'" class="aside">
      <div class="logo">
        <el-icon :size="26"><OfficeBuilding /></el-icon>
        <span v-if="!collapsed">HRMS 人資系統</span>
      </div>
      <el-scrollbar>
        <el-menu :default-active="activePath" :collapse="collapsed" router background-color="#1f2a44"
          text-color="#c0c8d8" active-text-color="#ffffff" :collapse-transition="false">
          <template v-for="g in menuGroups" :key="g.name">
            <div v-if="g.name && !collapsed" class="menu-group">{{ g.name }}</div>
            <el-menu-item v-for="r in g.items" :key="r.path" :index="'/' + r.path">
              <el-icon><component :is="r.meta.icon" /></el-icon>
              <template #title>
                <span class="menu-title">{{ r.meta.title }}</span>
                <el-badge v-if="r.meta.badge && user.pendingApprovals.length" :value="user.pendingApprovals.length" class="menu-badge" />
              </template>
            </el-menu-item>
          </template>
        </el-menu>
      </el-scrollbar>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="flex">
          <el-icon class="collapse-btn" :size="20" @click="collapsed = !collapsed">
            <Fold v-if="!collapsed" /><Expand v-else />
          </el-icon>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/dashboard' }">首頁</el-breadcrumb-item>
            <el-breadcrumb-item v-if="route.meta.parent">{{ route.meta.parent }}</el-breadcrumb-item>
            <el-breadcrumb-item v-if="route.path !== '/dashboard'">{{ route.meta.title }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="flex header-right">
          <el-tooltip content="示範用：切換角色以檢視不同權限的畫面" placement="bottom">
            <el-select :model-value="user.role" size="small" style="width: 130px" @change="onSwitch">
              <template #prefix><el-icon><Switch /></el-icon></template>
              <el-option v-for="(p, k) in PERSONAS" :key="k" :label="p.label" :value="k" />
            </el-select>
          </el-tooltip>

          <el-popover placement="bottom-end" :width="340" trigger="click">
            <template #reference>
              <el-badge :value="notifications.length" :hidden="!notifications.length" class="bell">
                <el-icon :size="20"><Bell /></el-icon>
              </el-badge>
            </template>
            <div class="notify-title">通知（{{ notifications.length }}）</div>
            <el-empty v-if="!notifications.length" description="沒有新通知" :image-size="60" />
            <div v-for="(n, i) in notifications" :key="i" class="notify-item" @click="router.push(n.link)">
              <el-icon :color="n.color"><component :is="n.icon" /></el-icon>
              <div>
                <div>{{ n.text }}</div>
                <div class="muted">{{ n.time }}</div>
              </div>
            </div>
          </el-popover>

          <el-dropdown @command="onCommand">
            <div class="flex user-box">
              <el-avatar :size="32" :style="{ background: user.emp.avatarColor }">{{ user.emp.name.slice(-2) }}</el-avatar>
              <div class="user-info">
                <div>{{ user.emp.name }}</div>
                <div class="muted">{{ deptName(user.emp.deptId) }}・{{ user.roleLabel }}</div>
              </div>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile" icon="User">個人資料</el-dropdown-item>
                <el-dropdown-item command="password" icon="Lock">變更密碼</el-dropdown-item>
                <el-dropdown-item command="logout" icon="SwitchButton" divided>登出</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" :key="route.fullPath + user.role" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { menuRoutes, type AppMenuRoute, type AppRouteMeta } from '@/router'
import { useUserStore, PERSONAS } from '@/stores/user'
import { deptName, empName, leaveTypeName, employees, TODAY } from '@/mock/data'
import type { RoleCode } from '@/types/hr'
import dayjs from 'dayjs'

interface MenuGroup {
  name: string
  items: AppMenuRoute[]
}

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const collapsed = ref(false)
 
const activePath = computed(() => (route.path.startsWith('/employees/') ? '/employees' : route.path))

const menuGroups = computed<MenuGroup[]>(() => {
  const groups: MenuGroup[] = []
  for (const r of menuRoutes) {
    if (!user.can(r.meta.roles)) continue
    const name = r.meta.group || ''
    let g = groups.find((x) => x.name === name)
    if (!g) groups.push((g = { name, items: [] }))
    g.items.push(r)
  }
  return groups
})

const notifications = computed(() => {
  const list = user.pendingApprovals.slice(0, 5).map((r) => ({
    icon: 'Stamp',
    color: '#E6A23C',
    text: `${empName(r.empId)} 送出${r.formType === 'leave' ? leaveTypeName(r.code) + '申請' : r.formType === 'overtime' ? '加班申請' : '補卡申請'}，待您簽核`,
    time: r.createdAt,
    link: '/approvals'
  }))
  if (['hr', 'admin'].includes(user.role)) {
    const probation = employees.filter((e) => e.status === '試用' && dayjs(e.probationEnd).diff(TODAY, 'day') <= 30)
    probation.forEach((e) =>
      list.push({ icon: 'AlarmClock', color: '#409EFF', text: `${e.name} 試用期將於 ${e.probationEnd} 屆滿`, time: '系統提醒', link: `/employees/${e.id}` })
    )
  }
  list.push({ icon: 'Bell', color: '#67C23A', text: '上月薪資單已發布，請至「我的薪資單」查看', time: TODAY.date(5).format('YYYY-MM-DD'), link: '/my/payslip' })
  return list
})

function onSwitch(role: RoleCode) {
  user.switchRole(role)
  ElMessage.success(`已切換為「${PERSONAS[role].label}」：${empName(PERSONAS[role].empId)}`)
  if (!user.can((route.meta as Partial<AppRouteMeta>).roles)) router.push('/dashboard')
}

function onCommand(cmd: string) {
  if (cmd === 'profile') router.push('/my/profile')
  if (cmd === 'password') ElMessage.info('示範環境：變更密碼功能（需符合至少 8 碼、英數混合）')
  if (cmd === 'logout') {
    ElMessageBox.confirm('確定要登出系統嗎？', '登出', { type: 'warning' }).then(() => {
      user.logout()
      router.push('/login')
    })
  }
}
</script>

<style scoped>
.layout { height: 100vh; }
.aside { background: var(--hr-aside); transition: width 0.2s; display: flex; flex-direction: column; overflow: hidden; }
.logo {
  height: 60px; display: flex; align-items: center; justify-content: center; gap: 10px;
  color: #fff; font-size: 17px; font-weight: 700; border-bottom: 1px solid rgba(255,255,255,0.08); flex-shrink: 0;
}
.menu-group { color: #6b7894; font-size: 12px; padding: 14px 20px 4px; }
.el-menu { border-right: none; }
.el-menu-item.is-active { background: var(--hr-primary) !important; border-radius: 6px; margin: 0 8px; }
.menu-title { flex: 1; }
.menu-badge :deep(.el-badge__content) { border: none; }
.header {
  background: #fff; display: flex; align-items: center; justify-content: space-between;
  box-shadow: 0 1px 4px rgba(0,21,41,0.08); z-index: 10;
}
.collapse-btn { cursor: pointer; margin-right: 12px; }
.header-right { gap: 18px; }
.bell { cursor: pointer; margin-top: 6px; }
.user-box { cursor: pointer; outline: none; }
.user-info { line-height: 1.3; font-size: 14px; }
.main { padding: 0; overflow-y: auto; }
.notify-title { font-weight: 600; margin-bottom: 8px; }
.notify-item { display: flex; gap: 10px; padding: 8px 4px; border-bottom: 1px solid #f0f0f0; cursor: pointer; font-size: 13px; }
.notify-item:hover { background: #f5f7fa; }
.fade-enter-active, .fade-leave-active { transition: opacity 0.15s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
