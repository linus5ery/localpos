<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import ScrollHint from '@/components/ScrollHint.vue'

const features = ref<HTMLElement | null>(null)

function scrollToFeatures() {
  features.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// ---------- Introduction ----------

const featureCards = [
  {
    title: 'One POS, every device',
    text: 'Run the same shop on a PC, tablet and phone. Everything stays in sync over your network.',
  },
  {
    title: 'No database to manage',
    text: 'No server to rent and nothing to install. Open LocalPOS in a browser and start selling.',
  },
  {
    title: 'QR codes for staff and customers',
    text: 'Staff scan a QR code to log in. Customers scan theirs to see the menu and order.',
  },
]

const steps = [
  { title: 'Create your admin account', text: 'Pick a username and password on your device.' },
  { title: 'Set up your shop', text: 'Add your staff accounts and products.' },
  { title: 'Share your QR codes', text: 'Staff log in and customers order by scanning.' },
]

// ---------- Navigation demo ----------
// A small mock of the app: a navbar with a hamburger that opens the sidebar.
// Nothing here touches real data; it only shows how getting around works.

type DemoPage = { id: string; label: string; adminOnly?: boolean; title: string; text: string }

const demoPages: DemoPage[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    title: 'Dashboard',
    text: 'Your starting point. Shortcuts to finish setup and share QR codes.',
  },
  {
    id: 'sales',
    label: 'Sales',
    title: 'Sales',
    text: 'Every sale your team makes, from every device, in one list.',
  },
  {
    id: 'setup',
    label: 'Setup',
    adminOnly: true,
    title: 'Setup',
    text: 'Add staff accounts and the products you sell.',
  },
  {
    id: 'qr',
    label: 'QR',
    adminOnly: true,
    title: 'QR codes',
    text: 'Show the staff QR for logging in and the customer QR for ordering.',
  },
  {
    id: 'donate',
    label: 'Donate',
    title: 'Donate',
    text: 'LocalPOS is free. Chip in if it helps your shop.',
  },
  {
    id: 'about',
    label: 'About',
    title: 'About',
    text: 'Who made LocalPOS and what it is for.',
  },
]

const demoRole = ref<'admin' | 'staff'>('admin')
const demoMenuOpen = ref(true)
const demoPageId = ref('dashboard')

// Staff don't see the admin-only pages, just like in the real sidebar.
const visibleDemoPages = computed(() =>
  demoPages.filter((p) => demoRole.value === 'admin' || !p.adminOnly),
)

const demoPage = computed(
  () => visibleDemoPages.value.find((p) => p.id === demoPageId.value) ?? visibleDemoPages.value[0]!,
)

function setDemoRole(role: 'admin' | 'staff') {
  demoRole.value = role
  if (!visibleDemoPages.value.some((p) => p.id === demoPageId.value)) demoPageId.value = 'dashboard'
}
</script>

<template>
  <div class="welcome">
    <!-- Introduction: fills the screen below the navbar. -->
    <section class="hero">
      <AppLogo :size="160" animated />
      <h1>LocalPOS</h1>
      <p class="lead">
        One POS system. Sync across PC, tablet and mobile with just a network connection and
        without relying on a database.
      </p>
      <div class="hero-actions">
        <RouterLink :to="{ name: 'admin-setup' }" class="btn btn-primary">
          Create an account
        </RouterLink>
        <a href="#nav-demo" class="btn btn-outline">Try the demo</a>
      </div>

      <ScrollHint direction="down" label="Scroll down to learn more" @click="scrollToFeatures" />
    </section>

    <section ref="features" class="features" aria-label="Features">
      <article v-for="feature in featureCards" :key="feature.title" class="card feature">
        <h2>{{ feature.title }}</h2>
        <p>{{ feature.text }}</p>
      </article>
    </section>

    <!-- Navigation demo -->
    <section id="nav-demo" class="demo-section">
      <header class="section-header">
        <h2>Getting around</h2>
        <p>
          After you log in, the <strong>menu button</strong> in the top left opens the sidebar.
          Try it here.
        </p>
      </header>

      <div class="role-switch" role="group" aria-label="Show the menu as">
        <button
          type="button"
          class="role-option"
          :class="{ active: demoRole === 'admin' }"
          :aria-pressed="demoRole === 'admin'"
          @click="setDemoRole('admin')"
        >
          Admin
        </button>
        <button
          type="button"
          class="role-option"
          :class="{ active: demoRole === 'staff' }"
          :aria-pressed="demoRole === 'staff'"
          @click="setDemoRole('staff')"
        >
          Staff
        </button>
      </div>

      <div class="demo-frame">
        <div class="demo-navbar">
          <button
            type="button"
            class="demo-hamburger"
            :class="{ 'is-open': demoMenuOpen }"
            :aria-expanded="demoMenuOpen"
            aria-controls="demo-sidebar"
            aria-label="Toggle demo navigation"
            @click="demoMenuOpen = !demoMenuOpen"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
          <span class="demo-brand">LocalPOS</span>
          <span class="demo-logout">Logout</span>
        </div>

        <div class="demo-body">
          <nav
            id="demo-sidebar"
            class="demo-sidebar"
            :class="{ 'is-open': demoMenuOpen }"
            aria-label="Demo sidebar"
          >
            <button
              v-for="page in visibleDemoPages"
              :key="page.id"
              type="button"
              class="demo-link"
              :class="{ active: demoPage.id === page.id }"
              :tabindex="demoMenuOpen ? 0 : -1"
              @click="demoPageId = page.id"
            >
              {{ page.label }}
            </button>
          </nav>

          <div class="demo-content" aria-live="polite">
            <h3>{{ demoPage.title }}</h3>
            <p>{{ demoPage.text }}</p>
            <p v-if="!demoMenuOpen" class="demo-hint">Tap the menu button to open the sidebar.</p>
          </div>
        </div>
      </div>

      <p class="demo-note">
        <template v-if="demoRole === 'admin'">
          Admins see every page, including <strong>Setup</strong> and <strong>QR</strong>.
        </template>
        <template v-else>Staff see only the pages they need to sell.</template>
      </p>
    </section>

    <!-- How it works -->
    <section class="steps-section">
      <header class="section-header">
        <h2>Start in three steps</h2>
      </header>
      <ol class="steps">
        <li v-for="(step, index) in steps" :key="step.title" class="card step">
          <span class="step-number" aria-hidden="true">{{ index + 1 }}</span>
          <div>
            <h3>{{ step.title }}</h3>
            <p>{{ step.text }}</p>
          </div>
        </li>
      </ol>
      <div class="cta">
        <RouterLink :to="{ name: 'admin-setup' }" class="btn btn-primary">
          Create an account
        </RouterLink>
        <RouterLink :to="{ name: 'instructions' }" class="btn btn-link">Read the instructions</RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.welcome {
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 56px;
  padding-bottom: 32px;
}

h2,
h3 {
  line-height: 1.3;
}

/* ---------- Hero ---------- */

/* Exactly one screen below the navbar (svh: excludes mobile browser bars).
   The negative margin cancels the page's top padding so the hero starts right under the navbar. */
.hero {
  position: relative;
  height: calc(100vh - var(--navbar-height));
  height: calc(100svh - var(--navbar-height));
  margin-top: -24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 24px 0 72px;
  text-align: center;
  /* Ripples grow past the edge on small screens: clip them, no scrollbars. */
  overflow: hidden;
}

/* Keep the text and buttons above the ripples. */
.hero h1,
.lead,
.hero-actions {
  position: relative;
  z-index: 1;
}

.features {
  scroll-margin-top: calc(var(--navbar-height) + 16px);
}

.hero h1 {
  font-size: 2.25rem;
}

.lead {
  max-width: 520px;
  font-size: 1.1rem;
  color: var(--color-muted);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
}

/* ---------- Features ---------- */

.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.feature {
  max-width: none;
  padding: 22px;
}

.feature h2 {
  font-size: 1.05rem;
  margin-bottom: 6px;
}

.feature p {
  color: var(--color-muted);
}

/* ---------- Section headers ---------- */

.section-header {
  margin-bottom: 20px;
  text-align: center;
}

.section-header h2 {
  font-size: 1.5rem;
  margin-bottom: 6px;
}

.section-header p {
  max-width: 520px;
  margin: 0 auto;
  color: var(--color-muted);
}

/* ---------- Navigation demo ---------- */

.demo-section {
  scroll-margin-top: calc(var(--navbar-height) + 16px);
}

.role-switch {
  display: flex;
  width: fit-content;
  margin: 0 auto 16px;
  padding: 4px;
  gap: 4px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-surface);
}

.role-option {
  min-height: 36px;
  padding: 0 18px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  font: inherit;
  font-weight: 600;
  color: var(--color-muted);
  cursor: pointer;
}

.role-option.active {
  background: #e8efff;
  color: var(--color-primary);
}

.demo-frame {
  max-width: 720px;
  margin: 0 auto;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  overflow: hidden;
  background: var(--color-bg);
  box-shadow: 0 8px 30px rgb(0 0 0 / 0.08);
}

.demo-navbar {
  height: 48px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.demo-brand {
  font-weight: 600;
}

.demo-logout {
  margin-left: auto;
  padding: 4px 12px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-muted);
}

.demo-hamburger {
  width: 36px;
  height: 36px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 4px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  /* Draw the eye to the button the demo is about. */
  box-shadow: 0 0 0 2px #c7d7fb;
}

.demo-hamburger:hover {
  background: var(--color-bg);
}

.demo-hamburger span {
  display: block;
  width: 18px;
  height: 2px;
  border-radius: 2px;
  background: var(--color-text);
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

.demo-hamburger.is-open span:nth-child(1) {
  transform: translateY(6px) rotate(45deg);
}

.demo-hamburger.is-open span:nth-child(2) {
  opacity: 0;
}

.demo-hamburger.is-open span:nth-child(3) {
  transform: translateY(-6px) rotate(-45deg);
}

.demo-body {
  display: flex;
  min-height: 280px;
}

.demo-sidebar {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 0;
  padding: 10px 0;
  overflow: hidden;
  background: var(--color-surface);
  border-right: 0 solid var(--color-border);
  transition:
    width 0.25s ease,
    padding 0.25s ease;
}

.demo-sidebar.is-open {
  width: 160px;
  padding: 10px;
  border-right-width: 1px;
}

.demo-link {
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  font: inherit;
  text-align: left;
  white-space: nowrap;
  color: var(--color-text);
  cursor: pointer;
}

.demo-link:hover {
  background: var(--color-bg);
}

.demo-link.active {
  background: #e8efff;
  color: var(--color-primary);
  font-weight: 600;
}

.demo-content {
  flex: 1;
  min-width: 0;
  padding: 20px;
}

.demo-content h3 {
  font-size: 1.2rem;
  margin-bottom: 6px;
}

.demo-content p {
  color: var(--color-muted);
}

.demo-hint {
  margin-top: 12px;
  font-size: 0.9rem;
}

.demo-note {
  margin-top: 14px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--color-muted);
}

/* ---------- Steps ---------- */

.steps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
  padding: 0;
  list-style: none;
}

.step {
  display: flex;
  gap: 14px;
  max-width: none;
  padding: 20px;
}

.step h3 {
  font-size: 1rem;
  margin-bottom: 4px;
}

.step p {
  color: var(--color-muted);
}

.step-number {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  font-weight: 700;
}

.cta {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
}

@media (max-width: 480px) {
  .hero h1 {
    font-size: 1.8rem;
  }

  .demo-sidebar.is-open {
    width: 128px;
  }
}
</style>
