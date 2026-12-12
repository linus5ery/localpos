<script setup lang="ts">
// Where the links in Firebase's auth emails land (Firebase console → Authentication →
// Templates → Customize action URL). Firebase adds ?mode=…&oobCode=… to the URL.
//
// Only email verification is used today. Other kinds of link (password reset, email
// change) get a plain message until the app needs them.

import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { applyActionCode } from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import AppLogo from '@/components/AppLogo.vue'
import { auth } from '@/services/emailVerification'

type State = 'working' | 'verified' | 'failed' | 'unsupported'

const route = useRoute()
const state = ref<State>('working')
const error = ref('')

const mode = computed(() => (typeof route.query.mode === 'string' ? route.query.mode : ''))
const code = computed(() => (typeof route.query.oobCode === 'string' ? route.query.oobCode : ''))

function describeLinkError(e: unknown): string {
  const errorCode = e instanceof FirebaseError ? e.code : ''
  switch (errorCode) {
    case 'auth/expired-action-code':
      return 'This link has expired. Go back to setup and press "Resend email" to get a new one.'
    case 'auth/invalid-action-code':
      return 'This link has already been used or is no longer valid. If you already verified your email, go back to setup and continue. Otherwise, press "Resend email" there.'
    case 'auth/user-not-found':
    case 'auth/user-disabled':
      return 'This link is for an email address that is no longer being set up. Use the link in the newest email we sent.'
    case 'auth/permission-denied-on-the-service.':
    case 'auth/permission-denied-on-the-service':
      return 'Email verification is not set up for this app yet. Please try again later.'
    case 'auth/network-request-failed':
      return 'No internet connection. Please check your connection and open the link again.'
    default:
      return 'Could not verify your email. Please open the link again, or press "Resend email" in setup.'
  }
}

onMounted(async () => {
  if (mode.value !== 'verifyEmail') {
    state.value = 'unsupported'
    return
  }
  if (!code.value) {
    state.value = 'failed'
    error.value = 'This link is incomplete. Please open the full link from the email.'
    return
  }
  try {
    await applyActionCode(auth, code.value)
    state.value = 'verified'
  } catch (e) {
    state.value = 'failed'
    error.value = describeLinkError(e)
  }
})
</script>

<template>
  <main class="center-screen">
    <AppLogo :size="96" />

    <section class="card" aria-live="polite">
      <template v-if="state === 'working'">
        <h1>Verifying your email…</h1>
        <p class="subtitle">This only takes a moment.</p>
      </template>

      <template v-else-if="state === 'verified'">
        <h1>Email verified</h1>
        <p class="form-success" role="status">Thanks! Your email address is confirmed.</p>
        <p class="subtitle">
          Go back to the LocalPOS tab where you were setting up your admin account. It will
          continue by itself. You can close this tab.
        </p>
      </template>

      <template v-else-if="state === 'failed'">
        <h1>Link didn't work</h1>
        <p class="form-error" role="alert">{{ error }}</p>
      </template>

      <template v-else>
        <h1>Link not supported</h1>
        <p class="subtitle">LocalPOS can't handle this kind of link yet.</p>
      </template>

      <RouterLink v-if="state !== 'working'" to="/" class="btn btn-primary btn-block">
        Go to LocalPOS
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.form-success {
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #e7f6ec;
  color: #1a7f37;
  font-size: 0.9rem;
}

.card .subtitle {
  margin-bottom: 20px;
}
</style>
