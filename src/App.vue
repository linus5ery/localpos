<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import AppNavbar from './components/AppNavbar.vue'
import AppSidebar from './components/AppSidebar.vue'
import UpdatePrompt from './components/UpdatePrompt.vue'
import { endSession } from './services/auth'

const route = useRoute()
const router = useRouter()
const sidebarOpen = ref(false)
const isGuest = computed(() => route.meta.guest === true)

const isSmallScreen = () => window.matchMedia('(max-width: 768px)').matches

// On small screens the sidebar overlays the page, so close it after picking a page.
function onNavigate() {
  if (isSmallScreen()) sidebarOpen.value = false
}

function logout() {
  endSession()
  sidebarOpen.value = false
  router.replace({ name: 'login' })
}
</script>

<template>
  <!-- Welcome / login / scan screens: no navbar or sidebar. -->
  <RouterView v-if="route.meta.bare" />

  <template v-else>
    <AppNavbar
      :guest="isGuest"
      :sidebar-open="sidebarOpen"
      @toggle="sidebarOpen = !sidebarOpen"
      @logout="logout"
    />
    <!-- Welcome page (before login): no sidebar, so nothing to toggle. -->
    <template v-if="!isGuest">
      <AppSidebar :open="sidebarOpen" @navigate="onNavigate" />
      <div v-if="sidebarOpen" class="backdrop" @click="sidebarOpen = false"></div>
    </template>

    <main class="content" :class="{ 'sidebar-open': sidebarOpen && !isGuest }">
      <RouterView />
    </main>
  </template>

  <!-- Shown on every page when a new version has been deployed. -->
  <UpdatePrompt />
</template>

<style scoped>
.content {
  padding: calc(var(--navbar-height) + 24px) 24px 24px;
  transition: margin-left 0.25s ease;
}

.backdrop {
  display: none;
}

/* Desktop: sidebar pushes the content over. */
@media (min-width: 769px) {
  .content.sidebar-open {
    margin-left: var(--sidebar-width);
  }
}

/* Mobile: sidebar overlays the content with a dimmed backdrop. */
@media (max-width: 768px) {
  .backdrop {
    display: block;
    position: fixed;
    inset: var(--navbar-height) 0 0 0;
    z-index: 10;
    background: rgb(0 0 0 / 0.3);
  }
}
</style>
