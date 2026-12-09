<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
</script>

<template>
  <main class="center-screen">
    <AppLogo :size="160" />

    <div class="role-buttons">
      <RouterLink to="/admin" class="btn btn-primary">Admin</RouterLink>
      <RouterLink to="/staff" class="btn btn-outline">Staff</RouterLink>
    </div>
  </main>
</template>

<style scoped>
.role-buttons {
  display: flex;
  gap: 12px;
}

.role-buttons .btn {
  min-width: 140px;
  min-height: 52px;
  font-size: 1.05rem;
}
</style>
