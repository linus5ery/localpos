<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
</script>

<template>
  <main class="center-screen welcome">
    <AppLogo :size="160" animated />

    <div class="role-buttons">
      <RouterLink to="/admin" class="btn btn-primary">Admin</RouterLink>
      <RouterLink to="/staff" class="btn btn-outline">Staff</RouterLink>
    </div>
  </main>
</template>

<style scoped>
/* Ripples grow past the screen edge on small screens: clip them, no scrollbars. */
.welcome {
  height: 100%;
  overflow: hidden;
}

.role-buttons {
  /* Keep the buttons above the ripples. */
  position: relative;
  z-index: 1;
  display: flex;
  gap: 12px;
}

.role-buttons .btn {
  min-width: 140px;
  min-height: 52px;
  font-size: 1.05rem;
}
</style>
