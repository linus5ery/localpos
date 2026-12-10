<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import QRCode from 'qrcode'
import { createQrPoster, downloadBlob } from '@/services/qrImage'
import { ensureWebSession, markQrShared, startWebSession, webSession } from '@/services/webSession'

const router = useRouter()

ensureWebSession()
markQrShared()

const sessionId = computed(() => webSession.current!.id)

// Full links (including the GitHub Pages base path) for the QR codes.
const linkFor = (name: 'session-staff' | 'session-customer') =>
  new URL(router.resolve({ name, params: { sessionId: sessionId.value } }).href, location.origin)
    .href

const codes = computed(() => [
  {
    key: 'staff',
    title: 'Staff QR',
    posterTitle: 'Staff',
    posterCaption: 'Scan to log in as staff',
    hint: 'Staff scan this to open the staff login.',
    url: linkFor('session-staff'),
  },
  {
    key: 'customer',
    title: 'Customer QR',
    posterTitle: 'Customer',
    posterCaption: 'Scan to see the menu and order',
    hint: 'Customers scan this to see the menu and order.',
    url: linkFor('session-customer'),
  },
])

const images = ref<Record<string, string>>({})
watchEffect(async () => {
  const entries = await Promise.all(
    codes.value.map(
      async (c) => [c.key, await QRCode.toDataURL(c.url, { width: 480, margin: 1 })] as const,
    ),
  )
  images.value = Object.fromEntries(entries)
})

// Phones can't reach "localhost": the QR only works if the app is opened by network address.
const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

const copied = ref('')
async function copy(key: string, url: string) {
  await navigator.clipboard.writeText(url)
  copied.value = key
  setTimeout(() => {
    if (copied.value === key) copied.value = ''
  }, 2000)
}

const downloading = ref('')
const downloadError = ref('')
async function download(code: (typeof codes.value)[number]) {
  downloadError.value = ''
  downloading.value = code.key
  try {
    const png = await createQrPoster(code.url, code.posterTitle, code.posterCaption)
    downloadBlob(png, `localpos-${code.key}-qr.png`)
  } catch (e) {
    downloadError.value = e instanceof Error ? e.message : 'Could not create the QR image.'
  } finally {
    downloading.value = ''
  }
}

function onNewSession() {
  if (
    confirm('Start a new session? The current staff and customer QR codes will stop working.')
  ) {
    startWebSession()
    markQrShared() // already looking at the new codes
  }
}

const createdAt = computed(() => new Date(webSession.current!.createdAt).toLocaleString())
</script>

<template>
  <section>
    <header class="qr-header">
      <div>
        <h1>QR codes</h1>
        <p class="muted">Active on this device since {{ createdAt }}</p>
      </div>
      <button type="button" class="btn btn-outline" @click="onNewSession">New session</button>
    </header>

    <div class="card key-card">
      <div class="key-text">
        <h2>Session key</h2>
        <p class="muted">
          Keep this key. After you log in again, paste it to keep using these QR codes.
        </p>
        <code class="key">{{ sessionId }}</code>
      </div>
      <button type="button" class="btn btn-outline" @click="copy('key', sessionId)">
        {{ copied === 'key' ? 'Copied!' : 'Copy key' }}
      </button>
    </div>

    <p v-if="isLocalhost" class="notice">
      You opened LocalPOS at <strong>localhost</strong>, so phones scanning these codes can't
      reach it. Open the app using this computer's network address instead (shown as
      "Network" when the dev server starts).
    </p>

    <p v-if="downloadError" class="form-error" role="alert">{{ downloadError }}</p>

    <div class="codes">
      <article v-for="code in codes" :key="code.key" class="card code-card">
        <h2>{{ code.title }}</h2>
        <p class="muted">{{ code.hint }}</p>
        <img
          v-if="images[code.key]"
          :src="images[code.key]"
          :alt="`${code.title} for session ${sessionId}`"
          class="qr-img"
        />
        <div class="code-actions">
          <button
            type="button"
            class="btn btn-primary"
            :disabled="downloading === code.key"
            @click="download(code)"
          >
            {{ downloading === code.key ? 'Preparing…' : 'Download QR' }}
          </button>
          <button type="button" class="btn btn-outline" @click="copy(code.key, code.url)">
            {{ copied === code.key ? 'Copied!' : 'Copy link' }}
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.qr-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.muted {
  color: var(--color-muted);
}

code {
  font-size: 0.85em;
  overflow-wrap: anywhere;
}

.key-card {
  max-width: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.key-text {
  min-width: 0;
}

.key-card h2 {
  font-size: 1.1rem;
  margin-bottom: 4px;
}

.key {
  display: block;
  margin-top: 8px;
  font-size: 1rem;
}

.notice {
  margin-bottom: 20px;
  padding: 12px 14px;
  border-radius: 10px;
  background: #fff7e6;
  border: 1px solid #f5d9a8;
  color: #7a4b00;
}

.codes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 20px;
  align-items: start;
}

.code-card {
  max-width: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: center;
}

.code-card h2 {
  font-size: 1.1rem;
}

.qr-img {
  width: 100%;
  max-width: 260px;
  margin: 0 auto;
  aspect-ratio: 1;
  image-rendering: pixelated;
}

.code-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
</style>
