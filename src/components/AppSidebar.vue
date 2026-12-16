<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getSession } from '@/services/auth'

defineProps<{ open: boolean }>()
defineEmits<{ navigate: [] }>()

const route = useRoute()
const version = __APP_VERSION__

// Setup is admin-only, so staff don't see it. Re-read the session on each page change.
const links = computed(() => {
  void route.fullPath
  const isAdmin = getSession()?.role === 'admin'
  return [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/sales', label: 'Sales' },
    ...(isAdmin
      ? [
          { to: '/setup', label: 'Setup' },
          { to: '/qr', label: 'QR' },
        ]
      : []),
    { to: '/donate', label: 'Donate' },
    { to: '/feedback', label: 'Feedback' },
    { to: '/about', label: 'About' },
  ]
})
</script>

<template>
  <aside id="app-sidebar" class="sidebar" :class="{ 'is-open': open }" :aria-hidden="!open">
    <nav>
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="nav-link"
        :tabindex="open ? 0 : -1"
        @click="$emit('navigate')"
      >
        {{ link.label }}
      </RouterLink>
    </nav>
    <p class="version">v{{ version }}</p>
  </aside>
</template>

<style scoped>
.sidebar {
  position: fixed;
  top: var(--navbar-height);
  bottom: 0;
  left: 0;
  z-index: 20;
  width: var(--sidebar-width);
  padding: 12px;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  overflow-y: auto;
  transform: translateX(-100%);
  transition: transform 0.25s ease;
}

.sidebar.is-open {
  transform: translateX(0);
}

nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.version {
  margin: 16px 12px 0;
  font-size: 0.8rem;
  color: var(--color-muted);
}

.nav-link {
  padding: 10px 12px;
  border-radius: 8px;
  color: var(--color-text);
  text-decoration: none;
}

.nav-link:hover {
  background: var(--color-bg);
}

.nav-link.router-link-exact-active {
  background: #e8efff;
  color: var(--color-primary);
  font-weight: 600;
}
</style>
