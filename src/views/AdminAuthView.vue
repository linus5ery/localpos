<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import { createAdminAccount, hasAdminAccount, startSession, verifyAdmin } from '@/services/auth'

const MIN_PASSWORD_LENGTH = 6

const router = useRouter()
const route = useRoute()

// First visit (no admin yet) → setup form; afterwards → login form.
const isSetup = ref(!hasAdminAccount())

const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const submitting = ref(false)

const title = computed(() => (isSetup.value ? 'Create admin account' : 'Admin login'))
const subtitle = computed(() =>
  isSetup.value
    ? 'First time here. Set up the admin username and password.'
    : 'Enter your admin username and password.',
)

function validateSetup(): string {
  if (!username.value.trim()) return 'Please enter a username.'
  if (password.value.length < MIN_PASSWORD_LENGTH)
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  if (password.value !== confirmPassword.value) return 'Passwords do not match.'
  return ''
}

async function onSubmit() {
  error.value = ''

  if (isSetup.value) {
    error.value = validateSetup()
    if (error.value) return
  } else if (!username.value.trim() || !password.value) {
    error.value = 'Please enter your username and password.'
    return
  }

  submitting.value = true
  try {
    if (isSetup.value) {
      await createAdminAccount(username.value, password.value)
    } else if (!(await verifyAdmin(username.value, password.value))) {
      error.value = 'Incorrect username or password.'
      password.value = ''
      return
    }

    startSession({ role: 'admin', username: username.value.trim() })
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    router.replace(redirect)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong. Please try again.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="center-screen">
    <AppLogo :size="96" />

    <form class="card" novalidate @submit.prevent="onSubmit">
      <h1>{{ title }}</h1>
      <p class="subtitle">{{ subtitle }}</p>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="field">
        <label for="username">Username</label>
        <input id="username" v-model="username" type="text" autocomplete="username" autofocus />
      </div>

      <div class="field">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          :autocomplete="isSetup ? 'new-password' : 'current-password'"
        />
      </div>

      <div v-if="isSetup" class="field">
        <label for="confirm-password">Confirm password</label>
        <input
          id="confirm-password"
          v-model="confirmPassword"
          type="password"
          autocomplete="new-password"
        />
      </div>

      <button type="submit" class="btn btn-primary btn-block" :disabled="submitting">
        {{ isSetup ? (submitting ? 'Creating…' : 'Create account') : submitting ? 'Logging in…' : 'Login' }}
      </button>
    </form>

    <RouterLink to="/" class="btn btn-link">← Back</RouterLink>
  </main>
</template>
