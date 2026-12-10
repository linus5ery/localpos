<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import InstallTips from '@/components/InstallTips.vue'
import ScrollHint from '@/components/ScrollHint.vue'
import { setup } from '@/services/setup'
import { webSession } from '@/services/webSession'

const tips = ref<InstanceType<typeof InstallTips> | null>(null)

// Not saved anywhere: the donate box shows again each time the dashboard opens.
const donateClosed = ref(false)
</script>

<template>
  <!-- Screen 1: dashboard, with "Scroll down for tips" at the bottom. -->
  <section class="dash-screen">
    <h1>Dashboard</h1>
    <p>Welcome to LocalPOS.</p>

    <!-- First-time setup not done yet: point the admin straight at it. -->
    <div v-if="!setup.isSetupBefore" class="setup-banner">
      <div>
        <h2>Set up your shop</h2>
        <p>Add your staff accounts and products before you start selling.</p>
      </div>
      <RouterLink :to="{ name: 'setup' }" class="btn btn-primary">Setup</RouterLink>
    </div>

    <!-- QR codes for this session not shared yet (also on first login, next to Setup). -->
    <div v-if="!webSession.qrSharedBefore" class="setup-banner">
      <div>
        <h2>QR codes</h2>
        <p>
          Share your QR codes to get going: staff scan the staff QR to log in, and customers scan
          the customer QR to see the menu and order.
        </p>
      </div>
      <RouterLink :to="{ name: 'qr' }" class="btn btn-primary">QR</RouterLink>
    </div>

    <div v-if="setup.isSetupBefore" class="actions">
      <RouterLink :to="{ name: 'setup' }" class="btn btn-outline">Setup</RouterLink>
      <RouterLink :to="{ name: 'qr' }" class="btn btn-outline">QR</RouterLink>
    </div>

    <!-- Donate box; closing it hides it until the dashboard is opened again. -->
    <div v-if="!donateClosed" class="setup-banner donate-banner">
      <button
        type="button"
        class="donate-close"
        aria-label="Close donate message"
        @click="donateClosed = true"
      >
        &times;
      </button>
      <div>
        <h2>Support LocalPOS</h2>
        <p>LocalPOS is free. If it helps your shop, you can chip in to keep it going.</p>
      </div>
      <RouterLink :to="{ name: 'donate' }" class="btn btn-primary">Donate</RouterLink>
    </div>

    <ScrollHint direction="down" label="Scroll down for tips" @click="tips?.show()" />
  </section>

  <!-- Screen 2: install tips, with "Back to top". -->
  <InstallTips ref="tips" class="dash-tips" />
</template>

<style scoped>
/* Fills the screen below the navbar (.content adds 24px padding above and below),
   leaving room at the bottom for the scroll hint. */
.dash-screen {
  position: relative;
  min-height: calc(100vh - var(--navbar-height) - 48px);
  min-height: calc(100svh - var(--navbar-height) - 48px);
  padding-bottom: 80px;
}

/* Full width of the content area, one screen tall below the navbar. */
.dash-tips {
  --tips-screen-height: calc(100svh - var(--navbar-height));
  margin: 24px -24px -24px;
  /* Scroll it in under the fixed navbar, not behind it. */
  scroll-margin-top: var(--navbar-height);
}

.setup-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 20px;
  padding: 20px;
  border: 1px solid #c7d7fb;
  border-radius: 14px;
  background: #e8efff;
}

.setup-banner h2 {
  font-size: 1.1rem;
  margin-bottom: 4px;
}

.setup-banner p {
  color: var(--color-muted);
}

.donate-banner {
  position: relative;
  padding-right: 48px;
  border-color: #f5d48a;
  background: #fff7e0;
}

.donate-close {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--color-muted);
  font-size: 1.4rem;
  line-height: 1;
  cursor: pointer;
}

.donate-close:hover {
  background: rgb(0 0 0 / 0.06);
  color: var(--color-text);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
}
</style>
