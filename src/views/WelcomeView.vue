<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { RouterLink } from 'vue-router'
import creatorLogo from '@/assets/about/creator-logo.png'
import AppLogo from '@/components/AppLogo.vue'
import ScrollHint from '@/components/ScrollHint.vue'
import WaterRipple from '@/components/WaterRipple.vue'

const features = ref<HTMLElement | null>(null)
const demo = ref<HTMLElement | null>(null)
const stepsSection = ref<HTMLElement | null>(null)
const featureGrid = ref<HTMLElement | null>(null)
const stepList = ref<HTMLElement | null>(null)

function scrollToFeatures() {
  features.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// ---------- Card ripples ----------
// Each time the user scrolls down to a row of three cards (the features, then the steps),
// a ripple runs across them once, card 1 -> 2 -> 3, the whole sweep taking about 3 seconds.
// It re-arms when the cards drop out of view below the screen (the user went back up),
// so scrolling back up onto the cards from the next screen doesn't replay it.
// Keep CARD_RIPPLE_STAGGER_S in step with the 1.8s animation in the CSS: 2 x 0.6 + 1.8 = 3s.
const CARD_RIPPLE_STAGGER_S = 0.6
const featuresRippling = ref(false)
const stepsRippling = ref(false)
const rippleObservers: IntersectionObserver[] = []

function rippleOnScrollDown(cards: HTMLElement | null, rippling: Ref<boolean>) {
  if (!cards) return
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return
      // Mostly on screen: play, so the user sees the whole sweep.
      if (entry.intersectionRatio >= 0.6) rippling.value = true
      // Fully gone below the screen: reset so the next scroll down plays it again.
      else if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
        rippling.value = false
      }
    },
    { threshold: [0, 0.6] },
  )
  observer.observe(cards)
  rippleObservers.push(observer)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  rippleOnScrollDown(featureGrid.value, featuresRippling)
  rippleOnScrollDown(stepList.value, stepsRippling)
})

onBeforeUnmount(() => rippleObservers.forEach((observer) => observer.disconnect()))

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function scrollToDemo() {
  demo.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function scrollToSteps() {
  stepsSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// ---------- Introduction ----------

// Line icons for the feature cards, drawn on a 24x24 grid (stroke, no fill).
const featureIcons = {
  // Phone: body, speaker slot, home dot.
  phone: [
    'M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z',
    'M10.5 5h3',
    'M12 18.5h.01',
  ],
  // Database: stacked cylinder.
  database: [
    'M4 5.5c0-1.66 3.58-3 8-3s8 1.34 8 3-3.58 3-8 3-8-1.34-8-3Z',
    'M4 5.5v13c0 1.66 3.58 3 8 3s8-1.34 8-3v-13',
    'M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3',
  ],
  // Scan: four corner brackets and a scan line.
  scan: [
    'M3 8V5a2 2 0 0 1 2-2h3',
    'M16 3h3a2 2 0 0 1 2 2v3',
    'M21 16v3a2 2 0 0 1-2 2h-3',
    'M8 21H5a2 2 0 0 1-2-2v-3',
    'M7 12h10',
  ],
} as const

const featureCards = [
  {
    icon: featureIcons.phone,
    title: 'One POS, every device',
    text: 'Run the same shop on a PC, tablet and phone. Everything stays in sync over your network.',
  },
  {
    icon: featureIcons.database,
    title: 'No database to manage',
    text: 'No server to rent and nothing to install. Open LocalPOS in a browser and start selling.',
  },
  {
    icon: featureIcons.scan,
    title: 'QR codes for staff and customers',
    text: 'Staff scan a QR code to log in. Customers scan theirs to see the menu and order.',
  },
]

const year = new Date().getFullYear()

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
      <!-- 3D water surface across the whole screen; tap or move the pointer to disturb it. -->
      <WaterRipple />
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

    <section ref="features" class="screen features" aria-labelledby="features-title">
      <ScrollHint direction="up" label="Back to top" @click="scrollToTop" />

      <header class="section-header">
        <h2 id="features-title">What are we delivering</h2>
      </header>

      <div ref="featureGrid" class="feature-grid" :class="{ 'is-rippling': featuresRippling }">
        <article
          v-for="(feature, index) in featureCards"
          :key="feature.title"
          class="card feature ripple-card"
          :style="{ '--ripple-delay': `${index * CARD_RIPPLE_STAGGER_S}s` }"
        >
          <svg
            class="feature-icon"
            viewBox="0 0 24 24"
            width="44"
            height="44"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path v-for="d in feature.icon" :key="d" :d="d" />
          </svg>
          <h3>{{ feature.title }}</h3>
          <p>{{ feature.text }}</p>
        </article>
      </div>

      <ScrollHint direction="down" label="Scroll down to view demo" @click="scrollToDemo" />
    </section>

    <!-- Navigation demo -->
    <section id="nav-demo" ref="demo" class="screen demo-section" aria-labelledby="demo-title">
      <ScrollHint direction="up" label="Back to top" @click="scrollToTop" />

      <header class="section-header">
        <h2 id="demo-title">Getting around</h2>
        <p class="demo-intro">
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

      <ScrollHint direction="down" label="Scroll down to get started" @click="scrollToSteps" />
    </section>

    <!-- How it works -->
    <section ref="stepsSection" class="screen steps-section" aria-labelledby="steps-title">
      <ScrollHint direction="up" label="Back to top" @click="scrollToTop" />

      <header class="section-header">
        <h2 id="steps-title">Start in three steps</h2>
      </header>
      <ol ref="stepList" class="steps" :class="{ 'is-rippling': stepsRippling }">
        <li
          v-for="(step, index) in steps"
          :key="step.title"
          class="card step ripple-card"
          :style="{ '--ripple-delay': `${index * CARD_RIPPLE_STAGGER_S}s` }"
        >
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

      <!-- Inside the last screen, so "Scroll down to get started" shows it too. -->
      <footer class="site-footer">
        <p class="footer-credit">
          Created by
          <img :src="creatorLogo" alt="Linus Liew" class="footer-logo" width="36" height="36" />
        </p>
        <p class="footer-copyright">&copy; {{ year }} All rights reserved.</p>
      </footer>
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
  /* The water canvas sits at z-index -1: keep it inside the hero, above the page background. */
  isolation: isolate;
}

/* Keep the text and buttons above the ripples. */
.hero h1,
.lead,
.hero-actions {
  position: relative;
  z-index: 1;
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

/* ---------- Full-screen sections ---------- */

/* Features, demo and steps: each exactly one screen below the navbar, like the hero.
   min-height (not height) so a short landscape phone grows the section instead of clipping.
   The top and bottom padding leave room for the "Back to top" and "Scroll down" hints. */
.screen {
  position: relative;
  min-height: calc(100vh - var(--navbar-height));
  min-height: calc(100svh - var(--navbar-height));
  /* "Scroll down" lands with the section's top right under the navbar. */
  scroll-margin-top: var(--navbar-height);
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 80px 0 88px;
}

/* Big display title: 64px on wide screens, shrinking with the screen so it still fits on phones. */
.screen .section-header {
  margin-bottom: 32px;
}

.screen .section-header h2 {
  font-size: clamp(2rem, 7vw, 64px);
  line-height: 1.05;
  letter-spacing: -0.02em;
  margin-bottom: 0;
}

.screen .section-header p {
  margin-top: 12px;
}

/* Wide enough for the whole sentence on one line; it still wraps on narrow screens. */
.screen .section-header .demo-intro {
  max-width: 720px;
}

/* ---------- Features ---------- */
/* Wide screens: the cards keep a rectangle shape and sit side by side in the middle.
   Phones: the cards stack and stretch to share the rest of the height (see the media query below). */

/* Wide gaps and a narrower row than the page, so each card is slimmer
   and the ripples (which grow 18px past the edge) have room between cards. */
.feature-grid {
  width: 100%;
  max-width: 840px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 48px;
}

.feature {
  position: relative;
  max-width: none;
  min-height: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 28px;
}

/* One-time ripple (feature and step cards): an outline in the logo's blue grows out of the
   card's edge and fades. Hidden until the row gets .is-rippling; --ripple-delay staggers
   the cards (set in the template). */
.ripple-card {
  position: relative;
}

.ripple-card::after {
  content: '';
  position: absolute;
  inset: -1px;
  border: 2px solid #5fb2ef;
  border-radius: 14px;
  background: radial-gradient(
    closest-side,
    rgb(95 178 239 / 0) 70%,
    rgb(95 178 239 / 0.18) 100%
  );
  opacity: 0;
  pointer-events: none;
}

.is-rippling .ripple-card::after {
  animation: card-ripple 1.8s ease-out var(--ripple-delay, 0s) 1 forwards;
}

@keyframes card-ripple {
  0% {
    inset: -1px;
    border-radius: 14px;
    opacity: 0.9;
  }
  55% {
    opacity: 0.55;
  }
  100% {
    inset: -18px;
    border-radius: 28px;
    opacity: 0;
  }
}

.feature-icon {
  flex-shrink: 0;
  margin-bottom: 14px;
  color: var(--color-primary);
}

.feature h3 {
  font-size: 1.35rem;
  margin-bottom: 8px;
}

.feature p {
  font-size: 1.05rem;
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
  /* Shorter on short screens so the whole demo fits on one screen. */
  min-height: min(280px, 30vh);
  min-height: min(280px, 30svh);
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

/* Same row as the feature cards: wide gaps leave room for the ripples (18px past the edge). */
.steps {
  width: 100%;
  max-width: 840px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 48px;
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
  /* Keeps a gap above the footer when the screen is short. */
  margin-bottom: 32px;
}

/* ---------- Footer ---------- */

/* The last screen holds the footer at its bottom edge: no bottom padding, and a negative
   margin cancelling the page's bottom padding (.welcome 32px + content 24px) so the
   footer is the very bottom of the page. The auto margins on the header and footer keep
   the title, steps and buttons centred in the space above the footer. */
.steps-section {
  justify-content: flex-start;
  padding-bottom: 0;
  margin-bottom: -56px;
}

.steps-section .section-header {
  margin-top: auto;
}

/* Same colours as the navbar: surface background with a 1px border line on top.
   The page content is narrower than the screen, so the background is painted edge to edge
   with border-image outset (paint only: no extra width, so no sideways scrolling). */
.site-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 8px 24px;
  margin-top: auto;
  padding: 20px 0;
  border-image: linear-gradient(var(--color-border) 0 1px, var(--color-surface) 1px) fill 0 / 0 /
    1px 100vmax 0;
  font-size: 0.9rem;
  color: var(--color-muted);
}

.site-footer p {
  margin: 0;
}

.footer-credit {
  display: flex;
  align-items: center;
  gap: 10px;
}

.footer-logo {
  border-radius: 8px;
}

/* Phones: one card per row, the three sharing the screen's height. */
@media (max-width: 600px) {
  .features {
    justify-content: flex-start;
  }

  .feature-grid {
    flex: 1;
    grid-template-columns: 1fr;
    grid-auto-rows: 1fr;
    /* Stacked: more space between cards, and inset from the screen edges. */
    gap: 36px;
    padding: 0 20px;
  }

  .feature {
    min-height: 0;
  }

  .steps {
    gap: 36px;
    padding: 0 20px;
  }

  /* A little smaller so three stacked cards still fit on one screen. */
  .feature-icon {
    width: 36px;
    height: 36px;
    margin-bottom: 10px;
  }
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
