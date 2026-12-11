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
  clearOtp,
  OTP_LENGTH,
  OTP_RESEND_SECONDS,
  sendOtp,
  validateEmail,
  verifyOtp,
} from '@/services/otp'
import { startWebSession } from '@/services/webSession'

// 'login' at /admin (default), 'setup' at /admin/setup ("First time user" link).
const props = defineProps<{ mode: 'login' | 'setup' }>()

const router = useRouter()
const route = useRoute()

const isSetup = computed(() => props.mode === 'setup')
const accountExists = ref(hasAdminAccount())

// Setup goes: account details → email → code from the email. Login has one step.
type SetupStep = 'details' | 'email' | 'otp'
const step = ref<SetupStep>('details')

const firstName = ref('')
const lastName = ref('')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const email = ref('')
const otp = ref('')
// Shown on screen while no email service is set up (see services/otp.ts).
const shownCode = ref('')
const error = ref('')
const notice = ref('')
const submitting = ref(false)

const otpInput = ref<HTMLInputElement | null>(null)
const emailInput = ref<HTMLInputElement | null>(null)

// Resend countdown, in seconds. 0 means "Resend code" can be pressed.
const resendIn = ref(0)
let resendTimer: ReturnType<typeof setInterval> | undefined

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
  resendIn.value = OTP_RESEND_SECONDS
  resendTimer = setInterval(() => {
    resendIn.value -= 1
    if (resendIn.value <= 0) stopResendTimer()
  }, 1000)
}

onBeforeUnmount(() => {
  stopResendTimer()
  clearOtp()
})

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
    otp.value = ''
    shownCode.value = ''
    error.value = ''
    notice.value = ''
    stopResendTimer()
    clearOtp()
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
  if (step.value === 'otp') return 'Enter the code'
  return 'Create admin account'
})

const subtitle = computed(() => {
  if (!isSetup.value) return 'Enter your admin username and password.'
  if (step.value === 'email') return 'We will send a 6-digit code to this email address.'
  if (step.value === 'otp') return `Type the ${OTP_LENGTH}-digit code sent to ${email.value.trim()}.`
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
  if (next === 'otp') otpInput.value?.focus()
}

function onNext() {
  error.value = validateDetails()
  if (!error.value) goTo('email')
}

async function requestCode(isResend: boolean) {
  error.value = validateEmail(email.value)
  if (error.value) return
  submitting.value = true
  try {
    shownCode.value = await sendOtp(email.value)
    otp.value = ''
    notice.value = isResend ? 'A new code has been sent.' : ''
    startResendTimer()
    if (!isResend) await goTo('otp')
    else otpInput.value?.focus()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not send the code. Please try again.'
  } finally {
    submitting.value = false
  }
}

function onResend() {
  if (resendIn.value > 0 || submitting.value) return
  requestCode(true)
}

function onChangeEmail() {
  stopResendTimer()
  clearOtp()
  otp.value = ''
  shownCode.value = ''
  notice.value = ''
  goTo('email')
}

// Digits only, at most 6.
function onOtpInput() {
  otp.value = otp.value.replace(/\D/g, '').slice(0, OTP_LENGTH)
  error.value = ''
}

async function onVerify() {
  notice.value = ''
  if (otp.value.length !== OTP_LENGTH) {
    error.value = `Please enter the ${OTP_LENGTH}-digit code.`
    return
  }
  error.value = verifyOtp(email.value, otp.value)
  if (error.value) return

  submitting.value = true
  try {
    await createAdminAccount(username.value, password.value, {
      firstName: firstName.value,
      lastName: lastName.value,
      email: email.value,
    })
    stopResendTimer()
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
  if (step.value === 'email') return requestCode(false)
  return onVerify()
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
      <p v-if="isSetup" class="step-count">Step {{ ['details', 'email', 'otp'].indexOf(step) + 1 }} of 3</p>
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
          {{ submitting ? 'Sending…' : 'Submit' }}
        </button>
        <button type="button" class="btn btn-link back-step" @click="goTo('details')">
          ← Back to account details
        </button>
      </template>

      <!-- Setup step 3: code. -->
      <template v-else>
        <p v-if="shownCode" class="demo-code" role="status">
          Email sending isn't set up yet. Your code is <strong>{{ shownCode }}</strong>
        </p>

        <div class="field">
          <label for="otp">Verification code</label>
          <input
            id="otp"
            ref="otpInput"
            v-model="otp"
            class="otp-input"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            :maxlength="OTP_LENGTH"
            placeholder="000000"
            @input="onOtpInput"
          />
        </div>

        <button type="submit" class="btn btn-primary btn-block" :disabled="submitting">
          {{ submitting ? 'Creating…' : 'Verify and create account' }}
        </button>

        <p class="resend">
          <span v-if="resendIn > 0" aria-live="polite">
            Resend code in {{ resendLabel }}
          </span>
          <button v-else type="button" class="link-button" :disabled="submitting" @click="onResend">
            Resend code
          </button>
          <span aria-hidden="true"> · </span>
          <button type="button" class="link-button" @click="onChangeEmail">Change email</button>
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

.otp-input {
  font-size: 1.4rem;
  letter-spacing: 0.4em;
  text-align: center;
}

.demo-code {
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fff6e0;
  color: #7a4d00;
  font-size: 0.9rem;
}

.demo-code strong {
  letter-spacing: 0.15em;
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
