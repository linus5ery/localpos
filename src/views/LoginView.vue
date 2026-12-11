<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import InstallTips from '@/components/InstallTips.vue'
import ScrollHint from '@/components/ScrollHint.vue'

const tips = ref<InstanceType<typeof InstallTips> | null>(null)
</script>

<template>
  <main class="welcome">
    <!-- Screen 1: logo + role buttons. -->
    <section class="center-screen hero">
      <AppLogo :size="160" animated :ripples="1" />

      <div class="role-buttons">
        <RouterLink to="/admin" class="btn btn-primary">Admin</RouterLink>
        <RouterLink to="/staff" class="btn btn-outline">Staff</RouterLink>
      </div>

      <p class="staff-hint">Staff: scan the staff QR code from your admin to get started.</p>

      <RouterLink to="/instructions" class="btn btn-link instructions-link">Instructions</RouterLink>
      <RouterLink :to="{ name: 'welcome' }" class="btn btn-link instructions-link welcome-link">
        Back to Welcome screen
      </RouterLink>

      <ScrollHint direction="down" label="Scroll down for tips" @click="tips?.show()" />
    </section>

    <!-- Screen 2: install tips. -->
    <InstallTips ref="tips" />
  </main>
</template>

<style scoped>
.staff-hint {
  max-width: 320px;
  margin-top: -8px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--color-muted);
}

/* The screen is exactly one viewport tall (svh: excludes mobile browser bars). */
.hero {
  height: 100vh;
  height: 100svh;
}

/* Ripples grow past the screen edge on small screens: clip them, no scrollbars. */
.hero {
  position: relative;
  overflow: hidden;
}

.role-buttons,
.instructions-link {
  /* Keep the buttons above the ripples. */
  position: relative;
  z-index: 1;
}

.role-buttons {
  display: flex;
  gap: 12px;
}

.role-buttons .btn {
  min-width: 140px;
  min-height: 52px;
  font-size: 1.05rem;
}

.instructions-link {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Sits right under Instructions instead of a full gap below it. */
.welcome-link {
  margin-top: -12px;
}
</style>
