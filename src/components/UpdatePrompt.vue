<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const CHECK_EVERY_MS = 60 * 60 * 1000 // look for a new deploy every hour

const currentVersion = __APP_VERSION__
const newVersion = ref<string | null>(null)

const { needRefresh, updateServiceWorker } = useRegisterSW({
  // Without a periodic check, a new version is only noticed when the app is
  // opened, and a till can stay open for days.
  onRegisteredSW(swUrl, registration) {
    if (!registration) return
    setInterval(async () => {
      if (registration.installing || !navigator.onLine) return
      const resp = await fetch(swUrl, { cache: 'no-store' }).catch(() => null)
      if (resp?.status === 200) await registration.update()
    }, CHECK_EVERY_MS)
  },
})

// When an update is waiting, read its version number (written by the build).
watch(needRefresh, async (waiting) => {
  if (!waiting) return
  try {
    const resp = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })
    const data = (await resp.json()) as { version?: string }
    if (data.version && data.version !== currentVersion) newVersion.value = data.version
  } catch {
    // No version.json (e.g. in dev): show the prompt without the new number.
  }
})

function refresh() {
  updateServiceWorker(true) // activates the new version and reloads the page
}
</script>

<template>
  <div v-if="needRefresh" class="update-toast" role="status">
    <span>
      A new version of LocalPOS is available
      <template v-if="newVersion">(v{{ currentVersion }} → v{{ newVersion }})</template>.
    </span>
    <div class="actions">
      <button class="later" @click="needRefresh = false">Later</button>
      <button class="refresh" @click="refresh">Refresh</button>
    </div>
  </div>
</template>

<style scoped>
.update-toast {
  position: fixed;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  width: max-content;
  max-width: calc(100vw - 32px);
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.15);
}

.actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

button {
  padding: 8px 14px;
  border-radius: 8px;
  font: inherit;
  cursor: pointer;
}

.later {
  border: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-text);
}

.refresh {
  border: 1px solid var(--color-primary);
  background: var(--color-primary);
  color: #fff;
}
</style>
