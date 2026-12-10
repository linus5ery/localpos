<script setup lang="ts">
defineProps<{ sidebarOpen: boolean }>()
defineEmits<{ toggle: []; logout: [] }>()

const logoUrl = `${import.meta.env.BASE_URL}logo.svg`
</script>

<template>
  <header class="navbar">
    <button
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

    <span class="brand">
      <!-- Decorative: the text beside it already says LocalPOS. -->
      <img :src="logoUrl" alt="" width="32" height="32" class="brand-logo" />
      LocalPOS
    </span>

    <button type="button" class="btn btn-outline logout" @click="$emit('logout')">Logout</button>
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

.logout {
  margin-left: auto;
  min-height: 36px;
  padding: 0 14px;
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
