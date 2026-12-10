<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { setup } from '@/services/setup'
import { webSession } from '@/services/webSession'
</script>

<template>
  <section>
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
  </section>
</template>

<style scoped>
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

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
}
</style>
