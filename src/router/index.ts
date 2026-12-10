import { createRouter, createWebHistory } from 'vue-router'
import WelcomeView from '../views/WelcomeView.vue'
import { getSession } from '../services/auth'

declare module 'vue-router' {
  interface RouteMeta {
    /** Full-screen page without the navbar/sidebar layout. */
    bare?: boolean
    /** Needs a logged-in session. */
    requiresAuth?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'welcome',
      component: WelcomeView,
      meta: { bare: true },
    },
    {
      path: '/admin',
      name: 'admin-auth',
      component: () => import('../views/AdminAuthView.vue'),
      props: { mode: 'login' },
      meta: { bare: true },
    },
    {
      path: '/admin/setup',
      name: 'admin-setup',
      component: () => import('../views/AdminAuthView.vue'),
      props: { mode: 'setup' },
      meta: { bare: true },
    },
    {
      path: '/staff',
      name: 'staff-scan',
      component: () => import('../views/StaffScanView.vue'),
      meta: { bare: true },
    },
    {
      path: '/instructions',
      name: 'instructions',
      component: () => import('../views/InstructionsView.vue'),
      meta: { bare: true },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('../views/DashboardView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/sales',
      name: 'sales',
      component: () => import('../views/SalesView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  const session = getSession()

  if (to.meta.requiresAuth && !session) {
    return { name: 'admin-auth', query: { redirect: to.fullPath } }
  }
  // Already logged in: skip the login / setup screens.
  if ((to.name === 'admin-auth' || to.name === 'admin-setup') && session?.role === 'admin') {
    return { name: 'dashboard' }
  }
})

export default router
