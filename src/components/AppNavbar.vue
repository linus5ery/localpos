<script setup lang="ts">
import { RouterLink } from 'vue-router'

// guest: page before login. No hamburger; Login / Create an account instead of Logout.
defineProps<{ sidebarOpen: boolean; guest?: boolean }>()
defineEmits<{ toggle: []; logout: [] }>()

const logoUrl = `${import.meta.env.BASE_URL}logo.svg`
</script>

<template>
  <header class="navbar">
    <button
      v-if="!guest"
      type="button"
      class="hamburger"
      :class="{ 'is-open': sidebarOpen }"
      :aria-expanded="sidebarOpen"
      aria-controls="app-sidebar"
      aria-label="Toggle navigation"
      @click="$emit('toggle')"
    >
      <span></span>
      <span></span>
      <span></span>
    </button>

    <RouterLink v-if="guest" to="/" class="brand brand-link">
      <img :src="logoUrl" alt="" width="32" height="32" class="brand-logo" />
      LocalPOS
    </RouterLink>
    <span v-else class="brand">
      <!-- Decorative: the text beside it already says LocalPOS. -->
      <img :src="logoUrl" alt="" width="32" height="32" class="brand-logo" />
      LocalPOS
    </span>

    <div v-if="guest" class="guest-actions">
      <!-- Same colours as the welcome page's hero: Login blue, Create an account white. -->
      <RouterLink :to="{ name: 'login' }" class="btn btn-primary nav-btn">Login</RouterLink>
      <RouterLink :to="{ name: 'admin-setup' }" class="btn btn-outline nav-btn">
        Create an account
      </RouterLink>
    </div>
    <button v-else type="button" class="btn btn-outline logout nav-btn" @click="$emit('logout')">
      Logout
    </button>
  </header>
</template>

<style scoped>
.navbar {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 30;
  height: var(--navbar-height);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.logout,
.guest-actions {
  margin-left: auto;
}

.nav-btn {
  min-height: 36px;
  padding: 0 14px;
  white-space: nowrap;
}

.guest-actions {
  display: flex;
  gap: 8px;
}

.brand-link {
  color: inherit;
  text-decoration: none;
}

/* Narrow phones: tighten the buttons so both fit beside the brand. */
@media (max-width: 400px) {
  .guest-actions {
    gap: 6px;
  }

  .guest-actions .nav-btn {
    padding: 0 10px;
    font-size: 0.85rem;
  }
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 1.1rem;
}

.brand-logo {
  flex-shrink: 0;
  border-radius: 8px;
}

.hamburger {
  width: 40px;
  height: 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 5px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
}

.hamburger:hover {
  background: var(--color-bg);
}

.hamburger span {
  display: block;
  width: 20px;
  height: 2px;
  border-radius: 2px;
  background: var(--color-text);
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

.hamburger.is-open span:nth-child(1) {
  transform: translateY(7px) rotate(45deg);
}

.hamburger.is-open span:nth-child(2) {
  opacity: 0;
}

.hamburger.is-open span:nth-child(3) {
  transform: translateY(-7px) rotate(-45deg);
}
</style>
