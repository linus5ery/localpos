<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import {
  createAdminAccount,
  hasAdminAccount,
  MIN_PASSWORD_LENGTH,
  startSession,
  verifyAdmin,
} from '@/services/auth'
import { startWebSession } from '@/services/webSession'

// 'login' at /admin (default), 'setup' at /admin/setup ("First time user" link).
const props = defineProps<{ mode: 'login' | 'setup' }>()

const router = useRouter()
const route = useRoute()

const isSetup = computed(() => props.mode === 'setup')
const accountExists = ref(hasAdminAccount())

const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const submitting = ref(false)

// Both routes share this component, so reset the form when switching between them.
watch(
  () => props.mode,
  () => {
    username.value = ''
    password.value = ''
    confirmPassword.value = ''
    error.value = ''
    accountExists.value = hasAdminAccount()
  },
)

// Keep ?redirect=… when moving between login and setup.
const otherModeLink = computed(() => ({
  name: isSetup.value ? 'admin-auth' : 'admin-setup',
  query: route.query,
}))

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
  } else if (!hasAdminAccount()) {
    error.value = 'No admin account yet. Tap "First time user" below to create one.'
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

    if (isSetup.value) {
      // First time: there are no QR codes yet, so just start a new web session.
      startWebSession()
      const redirect =
        typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
      router.replace(redirect)
    } else {
      // Later logins: ask for the session key to keep the QR codes already shared.
      router.replace({ name: 'admin-session-key', query: route.query })
    }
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

    <!-- Setup page, but an admin already exists on this device. -->
    <section v-if="isSetup && accountExists" class="card">
      <h1>Admin account already set up</h1>
      <p class="subtitle">An admin account already exists on this device. Please log in instead.</p>
      <RouterLink :to="otherModeLink" class="btn btn-primary btn-block">Go to login</RouterLink>
    </section>

    <form v-else class="card" novalidate @submit.prevent="onSubmit">
      <h1>{{ isSetup ? 'Create admin account' : 'Admin login' }}</h1>
      <p class="subtitle">
        {{
          isSetup
            ? 'Set up the admin username and password.'
            : 'Enter your admin username and password.'
        }}
      </p>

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
        <template v-if="isSetup">{{ submitting ? 'Creating…' : 'Create account' }}</template>
        <template v-else>{{ submitting ? 'Logging in…' : 'Login' }}</template>
      </button>

      <p class="switch-mode">
        <RouterLink :to="otherModeLink">
          {{ isSetup ? 'Already have an account? Log in' : 'First time user' }}
        </RouterLink>
      </p>
    </form>

    <RouterLink to="/" class="btn btn-link">← Back</RouterLink>
  </main>
</template>

<style scoped>
.switch-mode {
  margin-top: 16px;
  text-align: center;
  font-size: 0.9rem;
}

.switch-mode a {
  color: var(--color-primary);
  font-weight: 500;
  text-decoration: none;
}

.switch-mode a:hover {
  text-decoration: underline;
}
</style>
