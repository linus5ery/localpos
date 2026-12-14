import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import WelcomeView from '../views/WelcomeView.vue'
import { getSession } from '../services/auth'

declare module 'vue-router' {
  interface RouteMeta {
    /** Full-screen page without the navbar/sidebar layout. */
    bare?: boolean
    /** Needs a logged-in session. */
    requiresAuth?: boolean
    /** Needs a logged-in admin (not staff). */
    requiresAdmin?: boolean
    /** Public page before login: navbar shows Login / Create an account, no sidebar. */
    guest?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // Every page opens at the top, Back/Forward included. Without this the browser
  // restores the previous page's scroll offset, which lands mid-way down short
  // pages such as the login screen.
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    {
      // Landing page before login: introduction and navigation demo.
      path: '/',
      name: 'welcome',
      component: WelcomeView,
      meta: { guest: true },
    },
    {
      // Role picker: Admin / Staff.
      path: '/login',
      name: 'login',
      component: LoginView,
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
      // After each admin login except the first: paste the QR session key.
      path: '/admin/session-key',
      name: 'admin-session-key',
      component: () => import('../views/SessionKeyView.vue'),
      meta: { bare: true, requiresAdmin: true },
    },
    {
      // Links in Firebase's auth emails, e.g. email verification (?mode=verifyEmail&oobCode=…).
      path: '/auth/action',
      name: 'auth-action',
      component: () => import('../views/AuthActionView.vue'),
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
    {
      path: '/donate',
      name: 'donate',
      component: () => import('../views/DonateView.vue'),
      meta: { requiresAuth: true },
    },
    {
      // Feedback form after login; the Welcome page has the same form for everyone else.
      path: '/feedback',
      name: 'feedback',
      component: () => import('../views/FeedbackView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/setup',
      name: 'setup',
      component: () => import('../views/SetupView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/qr',
      name: 'qr',
      component: () => import('../views/QrView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      // Staff QR link: /session/<uuid>/staff
      path: '/session/:sessionId/staff',
      name: 'session-staff',
      component: () => import('../views/StaffScanView.vue'),
      props: true,
      meta: { bare: true },
    },
    {
      // Customer QR link: /session/<uuid>/customer
      path: '/session/:sessionId/customer',
      name: 'session-customer',
      component: () => import('../views/CustomerOrderView.vue'),
      props: true,
      meta: { bare: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  const session = getSession()

  const allowed = to.meta.requiresAdmin
    ? session?.role === 'admin'
    : !to.meta.requiresAuth || session !== null
  if (!allowed) {
    return { name: 'admin-auth', query: { redirect: to.fullPath } }
  }
  // Already logged in: skip the login / setup screens.
  if ((to.name === 'admin-auth' || to.name === 'admin-setup') && session?.role === 'admin') {
    return { name: 'dashboard' }
  }
  if ((to.name === 'staff-scan' || to.name === 'session-staff') && session?.role === 'staff') {
    return { name: 'sales' }
  }
})

export default router
