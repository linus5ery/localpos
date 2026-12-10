<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import { parseSessionKey, restoreWebSession, startWebSession } from '@/services/webSession'

// Shown after each admin login except the first: paste the session key to keep
// the QR codes already shared, or start a new session.
const router = useRouter()
const route = useRoute()

const key = ref('')
const error = ref('')

function onSubmit() {
  error.value = ''
  if (!key.value.trim()) {
    error.value = 'Please paste your session key.'
    return
  }
  const id = parseSessionKey(key.value)
  if (!id) {
    error.value = "That doesn't look like a session key. It looks like 1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed."
    return
  }
  restoreWebSession(id)
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
  router.replace(redirect)
}

function onProceedWithoutKey() {
  startWebSession()
  router.replace({ name: 'welcome' })
}
</script>

<template>
  <main class="center-screen">
    <AppLogo :size="96" />

    <form class="card" novalidate @submit.prevent="onSubmit">
      <h1>Session key</h1>
      <p class="subtitle">
        Paste your session key to keep using the same staff and customer QR codes. You can also
        paste a full QR link.
      </p>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="field">
        <label for="session-key">Session key</label>
        <input
          id="session-key"
          v-model="key"
          type="text"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          autofocus
        />
      </div>

      <button type="submit" class="btn btn-primary btn-block">Continue session</button>

      <div class="divider"><span>or</span></div>

      <button type="button" class="btn btn-outline btn-block" @click="onProceedWithoutKey">
        Proceed without QR key
      </button>
      <p class="note">Starts a new session. QR codes you shared before will stop working.</p>
    </form>
  </main>
</template>

<style scoped>
.divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 16px 0;
  color: var(--color-muted);
  font-size: 0.85rem;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  border-top: 1px solid var(--color-border);
}

.note {
  margin-top: 8px;
  text-align: center;
  font-size: 0.85rem;
  color: var(--color-muted);
}
</style>
