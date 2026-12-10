<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import { startSession } from '@/services/auth'
import { verifyStaff } from '@/services/setup'
import { isActiveWebSession } from '@/services/webSession'

// Set when opened from the staff QR (/session/<uuid>/staff).
const props = defineProps<{ sessionId?: string }>()
const sessionValid = !props.sessionId || isActiveWebSession(props.sessionId)

const router = useRouter()

// Username + password login, as an alternative to scanning the QR code.
const username = ref('')
const password = ref('')
const loginError = ref('')
const loggingIn = ref(false)

async function onLogin() {
  loginError.value = ''
  if (!username.value.trim() || !password.value) {
    loginError.value = 'Please enter your username and password.'
    return
  }

  loggingIn.value = true
  try {
    const staff = await verifyStaff(username.value, password.value)
    if (!staff) {
      loginError.value = 'Incorrect username or password.'
      password.value = ''
      return
    }
    stopCamera()
    startSession({ role: 'staff', username: staff.username })
    router.replace({ name: 'sales' })
  } finally {
    loggingIn.value = false
  }
}

type CameraState = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'error'

const state = ref<CameraState>('idle')
const video = ref<HTMLVideoElement | null>(null)
let stream: MediaStream | null = null

// Asking for the camera triggers the browser's permission prompt.
async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    // Also happens on plain http:// to a non-localhost address (camera needs a secure context).
    state.value = 'unavailable'
    return
  }

  state.value = 'requesting'
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    })
    state.value = 'active'
    if (video.value) {
      video.value.srcObject = stream
      await video.value.play()
    }
    // TODO: decode QR codes from the video once the staff QR format is defined.
  } catch (e) {
    const name = e instanceof DOMException ? e.name : ''
    state.value =
      name === 'NotAllowedError' || name === 'SecurityError'
        ? 'denied'
        : name === 'NotFoundError' || name === 'OverconstrainedError'
          ? 'unavailable'
          : 'error'
  }
}

function stopCamera() {
  stream?.getTracks().forEach((track) => track.stop())
  stream = null
}

onBeforeUnmount(stopCamera)
</script>

<template>
  <main class="center-screen">
    <AppLogo :size="96" />

    <section v-if="!sessionValid" class="card">
      <h1>Session not available</h1>
      <p class="subtitle">
        This staff QR code has expired or belongs to another device. Ask your admin for the
        current QR code.
      </p>
    </section>

    <template v-else>
    <section class="card scan-card">
      <h1>Staff login</h1>
      <p class="subtitle">Scan your staff QR code to log in.</p>

      <div class="viewfinder" :class="{ active: state === 'active' }">
        <video ref="video" playsinline muted v-show="state === 'active'"></video>
        <div v-if="state === 'active'" class="scan-frame" aria-hidden="true"></div>

        <div v-else class="viewfinder-message">
          <template v-if="state === 'idle' || state === 'requesting'">
            <p>Allow camera access so we can scan your QR code.</p>
          </template>
          <template v-else-if="state === 'denied'">
            <p>
              Camera permission was blocked. Allow camera access in your browser's site settings,
              then try again.
            </p>
          </template>
          <template v-else-if="state === 'unavailable'">
            <p>No camera is available on this device or browser.</p>
          </template>
          <template v-else>
            <p>Couldn't start the camera. Please try again.</p>
          </template>
        </div>
      </div>

      <p v-if="state === 'active'" class="hint">Hold the QR code inside the frame.</p>

      <button
        v-else
        type="button"
        class="btn btn-primary btn-block"
        :disabled="state === 'requesting'"
        @click="openCamera"
      >
        {{
          state === 'requesting'
            ? 'Waiting for permission…'
            : state === 'idle'
              ? 'Allow camera & scan'
              : 'Try again'
        }}
      </button>
    </section>

    <form class="card" novalidate @submit.prevent="onLogin">
      <h2>Or log in with username</h2>

      <p v-if="loginError" class="form-error" role="alert">{{ loginError }}</p>

      <div class="field">
        <label for="staff-username">Username</label>
        <input
          id="staff-username"
          v-model="username"
          type="text"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
        />
      </div>

      <div class="field">
        <label for="staff-password">Password</label>
        <input id="staff-password" v-model="password" type="password" autocomplete="current-password" />
      </div>

      <button type="submit" class="btn btn-primary btn-block" :disabled="loggingIn">
        {{ loggingIn ? 'Logging in…' : 'Login' }}
      </button>
    </form>
    </template>

    <RouterLink to="/" class="btn btn-link">← Back</RouterLink>
  </main>
</template>

<style scoped>
.card h2 {
  font-size: 1.1rem;
  margin-bottom: 16px;
}

.viewfinder {
  position: relative;
  aspect-ratio: 1;
  margin-bottom: 16px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--color-bg);
  border: 1px dashed var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
}

.viewfinder.active {
  background: #000;
  border-style: solid;
}

.viewfinder video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scan-frame {
  position: absolute;
  inset: 18%;
  border: 3px solid #fff;
  border-radius: 12px;
  box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.35);
}

.viewfinder-message {
  padding: 24px;
  text-align: center;
  color: var(--color-muted);
}

.hint {
  text-align: center;
  color: var(--color-muted);
}
</style>
