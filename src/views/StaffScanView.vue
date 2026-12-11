<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import { startSession } from '@/services/auth'
import { verifyStaff } from '@/services/setup'
import { isActiveWebSession, parseSessionQrLink } from '@/services/webSession'

// Set when opened from the staff QR (/session/<uuid>/staff), or after scanning it here.
// Computed, because scanning moves from /staff to /session/<uuid>/staff in the same view.
const props = defineProps<{ sessionId?: string }>()
const sessionValid = computed(() => !props.sessionId || isActiveWebSession(props.sessionId))
// The login form only appears once the staff QR's session UUID is known.
const sessionDetected = computed(() => !!props.sessionId && sessionValid.value)

const router = useRouter()

// Username + password login, shown after the staff QR was scanned.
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
// Shown under the viewfinder when a QR code was read but isn't a staff QR.
const scanMessage = ref('')
let stream: MediaStream | null = null

// QR decoding: frames are copied to a small canvas a few times a second and read with jsQR.
type JsQr = typeof import('jsqr').default
let decode: JsQr | null = null
let frameRequest = 0
let lastScanAt = 0
const SCAN_INTERVAL_MS = 150
const SCAN_MAX_SIZE = 640
const canvas = document.createElement('canvas')
const context = canvas.getContext('2d', { willReadFrequently: true })

function scanFrame(now: number) {
  frameRequest = requestAnimationFrame(scanFrame)
  if (now - lastScanAt < SCAN_INTERVAL_MS) return
  lastScanAt = now

  const v = video.value
  if (!decode || !context || !v || v.readyState < v.HAVE_ENOUGH_DATA || !v.videoWidth) return

  const scale = Math.min(1, SCAN_MAX_SIZE / Math.max(v.videoWidth, v.videoHeight))
  canvas.width = Math.round(v.videoWidth * scale)
  canvas.height = Math.round(v.videoHeight * scale)
  context.drawImage(v, 0, 0, canvas.width, canvas.height)
  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  const code = decode(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })
  if (code?.data) onCodeRead(code.data)
}

function onCodeRead(text: string) {
  const link = parseSessionQrLink(text)
  if (!link) {
    scanMessage.value = "That isn't a LocalPOS QR code. Scan your staff QR code."
    return
  }
  if (link.kind !== 'staff') {
    scanMessage.value = 'That is the customer QR code. Scan the staff QR code instead.'
    return
  }
  // An old or unknown session lands on the "Session not available" card.
  stopCamera()
  state.value = 'idle'
  scanMessage.value = ''
  router.replace({ name: 'session-staff', params: { sessionId: link.sessionId } })
}

// Asking for the camera triggers the browser's permission prompt.
async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    // Also happens on plain http:// to a non-localhost address (camera needs a secure context).
    state.value = 'unavailable'
    return
  }

  state.value = 'requesting'
  scanMessage.value = ''
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    })
    // Loaded on demand so the decoder isn't in the bundle for every page.
    decode ??= (await import('jsqr')).default
    state.value = 'active'
    if (video.value) {
      video.value.srcObject = stream
      await video.value.play()
    }
    cancelAnimationFrame(frameRequest)
    frameRequest = requestAnimationFrame(scanFrame)
  } catch (e) {
    stopCamera()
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
  cancelAnimationFrame(frameRequest)
  frameRequest = 0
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

    <section v-else-if="!sessionDetected" class="card scan-card">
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

      <template v-if="state === 'active'">
        <p v-if="scanMessage" class="form-error" role="alert">{{ scanMessage }}</p>
        <p v-else class="hint">Hold the QR code inside the frame.</p>
      </template>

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

    <form v-else class="card" novalidate @submit.prevent="onLogin">
      <h1>Staff login</h1>
      <p class="subtitle">QR code scanned. Log in with your username and password.</p>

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

    <RouterLink to="/login" class="btn btn-link">← Back</RouterLink>
  </main>
</template>

<style scoped>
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
