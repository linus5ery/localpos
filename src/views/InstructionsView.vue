<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'

type TabId = 'admin' | 'staff' | 'customer'

const tabs: { id: TabId; label: string }[] = [
  { id: 'admin', label: 'Admin' },
  { id: 'staff', label: 'Staff' },
  { id: 'customer', label: 'Customer' },
]

const route = useRoute()
const router = useRouter()

// The selected tab lives in ?tab=… so it survives a reload and can be linked to.
const activeTab = computed<TabId>(() => {
  const tab = route.query.tab
  return tabs.some((t) => t.id === tab) ? (tab as TabId) : 'admin'
})

const tabButtons = ref<HTMLButtonElement[]>([])

function selectTab(id: TabId) {
  if (id !== activeTab.value) router.replace({ query: { ...route.query, tab: id } })
}

// Arrow keys / Home / End move between tabs (WAI-ARIA tabs pattern).
function onTabKeydown(event: KeyboardEvent, index: number) {
  const last = tabs.length - 1
  const next =
    event.key === 'ArrowRight'
      ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft'
        ? (index - 1 + tabs.length) % tabs.length
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? last
            : null
  if (next === null) return
  event.preventDefault()
  selectTab(tabs[next]!.id)
  nextTick(() => tabButtons.value[next]?.focus())
}
</script>

<template>
  <main class="instructions">
    <header class="instructions-header">
      <AppLogo :size="56" />
      <h1>Instructions</h1>
    </header>

    <div class="tabs" role="tablist" aria-label="Instructions for">
      <button
        v-for="(tab, index) in tabs"
        :id="`tab-${tab.id}`"
        :key="tab.id"
        ref="tabButtons"
        type="button"
        role="tab"
        class="tab"
        :class="{ active: activeTab === tab.id }"
        :aria-selected="activeTab === tab.id"
        :aria-controls="`panel-${tab.id}`"
        :tabindex="activeTab === tab.id ? 0 : -1"
        @click="selectTab(tab.id)"
        @keydown="onTabKeydown($event, index)"
      >
        {{ tab.label }}
      </button>
    </div>

    <section
      :id="`panel-${activeTab}`"
      class="card panel"
      role="tabpanel"
      :aria-labelledby="`tab-${activeTab}`"
      tabindex="0"
    >
      <template v-if="activeTab === 'admin'">
        <h2>Getting started as an admin</h2>
        <ol>
          <li>On the welcome screen, tap <strong>Admin</strong>.</li>
          <li>
            First time on this device? Tap <strong>First time user</strong> and create your admin
            username and password (at least 6 characters).
          </li>
          <li>
            Next time, log in with the same username and password. The account is saved on this
            device only.
          </li>
          <li>
            After logging in, use the menu to open the <strong>Dashboard</strong> and
            <strong>Sales</strong> pages.
          </li>
        </ol>
        <p class="tip">
          Tip: install LocalPOS as an app from your browser's menu (<em>Install app</em>, or
          <em>Add to Home Screen</em> on iPhone) for quick, full-screen access.
        </p>
      </template>

      <template v-else-if="activeTab === 'staff'">
        <h2>Logging in as staff</h2>
        <ol>
          <li>On the welcome screen, tap <strong>Staff</strong>.</li>
          <li>Tap <strong>Allow camera &amp; scan</strong> and allow camera access when asked.</li>
          <li>Hold your staff QR code inside the frame on screen.</li>
        </ol>
        <p class="tip">
          Camera blocked? Allow camera access for this site in your browser's site settings, then
          tap <strong>Try again</strong>.
        </p>
      </template>

      <template v-else>
        <h2>For customers</h2>
        <p>
          Customer features are coming soon. In the meantime, please ask a staff member for help
          with your order.
        </p>
      </template>
    </section>

    <RouterLink to="/login" class="btn btn-link">← Back</RouterLink>
  </main>
</template>

<style scoped>
.instructions {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 32px 24px;
}

.instructions-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.instructions-header h1 {
  font-size: 1.5rem;
}

.tabs {
  display: flex;
  width: 100%;
  max-width: 560px;
  padding: 4px;
  gap: 4px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
}

.tab {
  flex: 1;
  min-height: 44px;
  border: 0;
  border-radius: 8px;
  background: none;
  font: inherit;
  font-weight: 600;
  color: var(--color-muted);
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

.tab:hover:not(.active) {
  background: var(--color-bg);
  color: var(--color-text);
}

.tab.active {
  background: var(--color-primary);
  color: #fff;
}

.tab:focus-visible,
.panel:focus-visible {
  outline: 2px solid #c7d7fb;
  outline-offset: 2px;
}

.panel {
  max-width: 560px;
}

.panel h2 {
  font-size: 1.15rem;
  margin-bottom: 12px;
}

.panel ol {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-left: 1.25rem;
}

.tip {
  margin-top: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #e8efff;
  font-size: 0.9rem;
}
</style>
