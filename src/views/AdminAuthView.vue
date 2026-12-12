<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import {
  createAdminAccount,
  hasAdminAccount,
  MIN_PASSWORD_LENGTH,
  startSession,
  verifyAdmin,
} from '@/services/auth'
import {
  cancelEmailVerification,
  describeAuthError,
  finishEmailVerification,
  isEmailVerified,
  resendVerificationEmail,
  RESEND_SECONDS,
  startEmailVerification,
  validateEmail,
} from '@/services/emailVerification'
import { startWebSession } from '@/services/webSession'

// 'login' at /admin (default), 'setup' at /admin/setup ("First time user" link).
const props = defineProps<{ mode: 'login' | 'setup' }>()

const router = useRouter()
const route = useRoute()

const isSetup = computed(() => props.mode === 'setup')
const accountExists = ref(hasAdminAccount())

// Setup goes: account details → email → click the link in the email. Login has one step.
type SetupStep = 'details' | 'email' | 'verify'
const step = ref<SetupStep>('details')

const firstName = ref('')
const lastName = ref('')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const email = ref('')
const error = ref('')
const notice = ref('')
const submitting = ref(false)
// True while asking Firebase whether the link was clicked.
const checking = ref(false)

const emailInput = ref<HTMLInputElement | null>(null)

// Resend countdown, in seconds. 0 means "Resend email" can be pressed.
const resendIn = ref(0)
let resendTimer: ReturnType<typeof setInterval> | undefined

// While on the verify step, check every few seconds so setup moves on by itself
// once the link is clicked (in this browser or on another device).
const POLL_MS = 4000
let pollTimer: ReturnType<typeof setInterval> | undefined

// m:ss, e.g. 1:00, 0:45.
const resendLabel = computed(
  () => `${Math.floor(resendIn.value / 60)}:${String(resendIn.value % 60).padStart(2, '0')}`,
)

function stopResendTimer() {
  clearInterval(resendTimer)
  resendTimer = undefined
  resendIn.value = 0
}

function startResendTimer() {
  stopResendTimer()
  resendIn.value = RESEND_SECONDS
  resendTimer = setInterval(() => {
    resendIn.value -= 1
    if (resendIn.value <= 0) stopResendTimer()
  }, 1000)
}

function stopPolling() {
  clearInterval(pollTimer)
  pollTimer = undefined
}

function startPolling() {
  stopPolling()
  pollTimer = setInterval(() => {
    if (!checking.value && !submitting.value) checkVerified(false)
  }, POLL_MS)
}

// Drop any half-finished verification, so its email address is free to use again.
function abandonVerification() {
  stopResendTimer()
  stopPolling()
  cancelEmailVerification().catch(() => {})
}

onBeforeUnmount(abandonVerification)

// Both routes share this component, so reset the form when switching between them.
watch(
  () => props.mode,
  () => {
    step.value = 'details'
    firstName.value = ''
    lastName.value = ''
    username.value = ''
    password.value = ''
    confirmPassword.value = ''
    email.value = ''
    error.value = ''
    notice.value = ''
    abandonVerification()
    accountExists.value = hasAdminAccount()
  },
)

// Keep ?redirect=… when moving between login and setup.
const otherModeLink = computed(() => ({
  name: isSetup.value ? 'admin-auth' : 'admin-setup',
  query: route.query,
}))

const heading = computed(() => {
  if (!isSetup.value) return 'Admin login'
  if (step.value === 'email') return 'Verify your email'
  if (step.value === 'verify') return 'Check your inbox'
  return 'Create admin account'
})

const subtitle = computed(() => {
  if (!isSetup.value) return 'Enter your admin username and password.'
  if (step.value === 'email') return 'We will email you a link to confirm this address.'
  if (step.value === 'verify')
    return `We sent a verification link to ${email.value.trim()}. Open it, then come back here.`
  return 'Set up your name and the admin username and password.'
})

function validateDetails(): string {
  if (!firstName.value.trim()) return 'Please enter your first name.'
  if (!lastName.value.trim()) return 'Please enter your last name.'
  if (!username.value.trim()) return 'Please enter a username.'
  if (password.value.length < MIN_PASSWORD_LENGTH)
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  if (password.value !== confirmPassword.value) return 'Passwords do not match.'
  return ''
}

async function goTo(next: SetupStep) {
  step.value = next
  error.value = ''
  await nextTick()
  if (next === 'email') emailInput.value?.focus()
}

function onNext() {
  error.value = validateDetails()
  if (!error.value) goTo('email')
}

async function onSendLink() {
  error.value = validateEmail(email.value)
  if (error.value) return
  submitting.value = true
  try {
    const user = await startEmailVerification(email.value, password.value)
    // Same email and password as a setup started earlier, already verified.
    if (user.emailVerified) return await completeSetup()
    notice.value = ''
    startResendTimer()
    startPolling()
    await goTo('verify')
  } catch (e) {
    error.value = describeAuthError(e)
  } finally {
    submitting.value = false
  }
}

async function onResend() {
  if (resendIn.value > 0 || submitting.value) return
  error.value = ''
  notice.value = ''
  submitting.value = true
  try {
    await resendVerificationEmail()
    notice.value = 'A new link has been sent.'
    startResendTimer()
  } catch (e) {
    error.value = describeAuthError(e)
  } finally {
    submitting.value = false
  }
}

async function onChangeEmail() {
  stopResendTimer()
  stopPolling()
  notice.value = ''
  await cancelEmailVerification().catch(() => {})
  goTo('email')
}

// userAction: the admin pressed the button, so say so if the link is not clicked yet.
async function checkVerified(userAction: boolean) {
  if (userAction) {
    error.value = ''
    notice.value = ''
  }
  checking.value = true
  try {
    if (await isEmailVerified()) await completeSetup()
    else if (userAction)
      error.value = 'Your email is not verified yet. Open the link in the email we sent.'
  } catch (e) {
    if (userAction) error.value = describeAuthError(e)
  } finally {
    checking.value = false
  }
}

async function completeSetup() {
  stopPolling()
  submitting.value = true
  try {
    await createAdminAccount(username.value, password.value, {
      firstName: firstName.value,
      lastName: lastName.value,
      email: email.value,
    })
    stopResendTimer()
    await finishEmailVerification().catch(() => {})
    startSession({ role: 'admin', username: username.value.trim() })
    // First time: there are no QR codes yet, so just start a new web session.
    startWebSession()
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    router.replace(redirect)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong. Please try again.'
  } finally {
    submitting.value = false
  }
}

async function onLogin() {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = 'Please enter your username and password.'
    return
  }
  if (!hasAdminAccount()) {
    error.value = 'No admin account yet. Tap "First time user" below to create one.'
    return
  }

  submitting.value = true
  try {
    if (!(await verifyAdmin(username.value, password.value))) {
      error.value = 'Incorrect username or password.'
      password.value = ''
      return
    }
    startSession({ role: 'admin', username: username.value.trim() })
    // Later logins: ask for the session key to keep the QR codes already shared.
    router.replace({ name: 'admin-session-key', query: route.query })
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong. Please try again.'
  } finally {
    submitting.value = false
  }
}

function onSubmit() {
  if (!isSetup.value) return onLogin()
  if (step.value === 'details') return onNext()
  if (step.value === 'email') return onSendLink()
  return checkVerified(true)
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
      <p v-if="isSetup" class="step-count">Step {{ ['details', 'email', 'verify'].indexOf(step) + 1 }} of 3</p>
      <h1>{{ heading }}</h1>
      <p class="subtitle">{{ subtitle }}</p>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <p v-else-if="notice" class="form-success" role="status">{{ notice }}</p>

      <!-- Login, or setup step 1: account details. -->
      <template v-if="!isSetup || step === 'details'">
        <div v-if="isSetup" class="name-row">
          <div class="field">
            <label for="first-name">First name</label>
            <input
              id="first-name"
              v-model="firstName"
              type="text"
              autocomplete="given-name"
              autofocus
            />
          </div>
          <div class="field">
            <label for="last-name">Last name</label>
            <input id="last-name" v-model="lastName" type="text" autocomplete="family-name" />
          </div>
        </div>

        <div class="field">
          <label for="username">Username</label>
          <input
            id="username"
            v-model="username"
            type="text"
            autocomplete="username"
            :autofocus="!isSetup"
          />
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
          <template v-if="isSetup">Next</template>
          <template v-else>{{ submitting ? 'Logging in…' : 'Login' }}</template>
        </button>
      </template>

      <!-- Setup step 2: email. -->
      <template v-else-if="step === 'email'">
        <div class="field">
          <label for="email">Email</label>
          <input
            id="email"
            ref="emailInput"
            v-model="email"
            type="email"
            inputmode="email"
            autocomplete="email"
            @input="error = ''"
          />
        </div>

        <button type="submit" class="btn btn-primary btn-block" :disabled="submitting">
          {{ submitting ? 'Sending…' : 'Send verification link' }}
        </button>
        <button type="button" class="btn btn-link back-step" @click="goTo('details')">
          ← Back to account details
        </button>
      </template>

      <!-- Setup step 3: click the link in the email. -->
      <template v-else>
        <p class="hint">
          Can't find it? Check your spam folder. This page moves on by itself once you've
          clicked the link.
        </p>

        <button type="submit" class="btn btn-primary btn-block" :disabled="submitting || checking">
          <template v-if="submitting">Creating account…</template>
          <template v-else-if="checking">Checking…</template>
          <template v-else>I've verified my email</template>
        </button>

        <p class="resend">
          <span v-if="resendIn > 0" aria-live="polite">
            Resend email in {{ resendLabel }}
          </span>
          <button v-else type="button" class="link-button" :disabled="submitting" @click="onResend">
            Resend email
          </button>
          <span aria-hidden="true"> · </span>
          <button type="button" class="link-button" :disabled="submitting" @click="onChangeEmail">
            Change email
          </button>
        </p>
      </template>

      <p v-if="!isSetup || step === 'details'" class="switch-mode">
        <RouterLink :to="otherModeLink">
          {{ isSetup ? 'Already have an account? Log in' : 'First time user' }}
        </RouterLink>
      </p>
    </form>

    <RouterLink to="/login" class="btn btn-link">← Back</RouterLink>
  </main>
</template>

<style scoped>
.step-count {
  margin-bottom: 4px;
  color: var(--color-muted);
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.name-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.name-row .field input {
  width: 100%;
  min-width: 0;
}

.back-step {
  display: flex;
  margin: 16px auto 0;
}

.hint {
  margin-bottom: 16px;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.form-success {
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #e7f6ec;
  color: #1a7f37;
  font-size: 0.9rem;
}

.resend {
  margin-top: 16px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--color-muted);
}

.link-button {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--color-primary);
  font-weight: 500;
  cursor: pointer;
}

.link-button:hover:not(:disabled) {
  text-decoration: underline;
}

.link-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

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
