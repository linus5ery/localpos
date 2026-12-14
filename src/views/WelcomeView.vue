<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { RouterLink } from 'vue-router'
import creatorLogo from '@/assets/about/creator-logo.png'
import dropboxLogo from '@/assets/cloud/dropbox.svg'
import googleDriveLogo from '@/assets/cloud/google-drive.svg'
import AppLogo from '@/components/AppLogo.vue'
import ScrollHint from '@/components/ScrollHint.vue'
import StarRating from '@/components/StarRating.vue'
import WaterRipple from '@/components/WaterRipple.vue'
import {
  FEEDBACK_TOPICS,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_TOPIC_LENGTH,
  OTHER_TOPIC,
  describeFeedbackError,
  sendFeedback,
  validateFeedback,
  type FeedbackErrors,
  type FeedbackInput,
} from '@/services/feedback'

const features = ref<HTMLElement | null>(null)
const demo = ref<HTMLElement | null>(null)
const stepsSection = ref<HTMLElement | null>(null)
const featureGrid = ref<HTMLElement | null>(null)
const stepList = ref<HTMLElement | null>(null)
const cloudSection = ref<HTMLElement | null>(null)
const reviewsSection = ref<HTMLElement | null>(null)
const feedbackSection = ref<HTMLElement | null>(null)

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

function scrollToCloud() {
  cloudSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function scrollToReviews() {
  reviewsSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function scrollToFeedback() {
  feedbackSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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

// ---------- Cloud services ----------
// Shown on the welcome page only; the connections themselves are not built yet ("Coming soon").

const cloudServices = [
  {
    name: 'Google Drive',
    logo: googleDriveLogo,
    text: 'Back up your products, staff and sales to your Google Drive, and restore them on any device.',
  },
  {
    name: 'Dropbox',
    logo: dropboxLogo,
    text: 'Keep a copy of your shop in your Dropbox, so nothing is lost if a device breaks.',
  },
]

// ---------- Reviews ----------
// Dummy reviews for now; to be replaced with real user feedback.

type ReviewerType = 'Admin' | 'Staff' | 'Customer'

// stars: the reviewer's rating, 1-5.
const reviews: { quote: string; name: string; role: string; type: ReviewerType; stars: number }[] = [
  {
    quote:
      'LocalPOS replaced the paper notebook at our café. Checkout is quick and I finally know which drinks sell best.',
    name: 'Aisha Rahman',
    role: 'Owner, Corner Brew Café',
    type: 'Admin',
    stars: 5,
  },
  {
    quote:
      'I take orders at the table on my phone and they go straight to the counter. No more running back and forth with slips.',
    name: 'Daniel Tan',
    role: 'Waiter, Corner Brew Café',
    type: 'Staff',
    stars: 4,
  },
  {
    quote:
      'I ordered my lunch from the menu on my own phone and picked it up without waiting in line. So easy.',
    name: 'Maria Lopez',
    role: 'Regular customer',
    type: 'Customer',
    stars: 5,
  },
  {
    quote:
      'The sales reports at the end of the day save me an hour of counting, and adding staff accounts took a minute.',
    name: 'Kenji Watanabe',
    role: 'Owner, Ramen Kenji',
    type: 'Admin',
    stars: 4,
  },
  {
    quote:
      'Scanning barcodes with the phone camera makes checkout fast, even on busy weekends. I learned it in one shift.',
    name: 'Priya Nair',
    role: 'Cashier, Tan Hardware',
    type: 'Staff',
    stars: 5,
  },
  {
    quote:
      'I can see the products and prices before I order, and my order was ready when I arrived. Great experience.',
    name: 'Lucas Martin',
    role: 'Customer, Petal & Stem Florist',
    type: 'Customer',
    stars: 4,
  },
]

// Overall rating: the sum of every review's stars divided by the number of reviews,
// rounded to one decimal (e.g. 27 / 6 = 4.5).
const reviewCount = reviews.length
const averageStars = Math.round((reviews.reduce((sum, r) => sum + r.stars, 0) / reviewCount) * 10) / 10

const reviewIndex = ref(0)
// +1 when moving forward, -1 when moving back: picks the slide direction of the transition.
const reviewDirection = ref(1)

function showReview(index: number) {
  if (index === reviewIndex.value) return
  reviewDirection.value = index > reviewIndex.value ? 1 : -1
  reviewIndex.value = index
}

function nextReview() {
  reviewDirection.value = 1
  reviewIndex.value = (reviewIndex.value + 1) % reviews.length
}

function prevReview() {
  reviewDirection.value = -1
  reviewIndex.value = (reviewIndex.value - 1 + reviews.length) % reviews.length
}

// Advance on its own every few seconds, paused while the pointer or focus is on the slideshow.
const REVIEW_INTERVAL_MS = 6000
const reviewsPaused = ref(false)
let reviewTimer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  reviewTimer = setInterval(() => {
    if (!reviewsPaused.value && document.visibilityState === 'visible') nextReview()
  }, REVIEW_INTERVAL_MS)
})

onBeforeUnmount(() => clearInterval(reviewTimer))

// Swipe left/right on touch screens.
let touchStartX = 0
function onReviewTouchStart(e: TouchEvent) {
  touchStartX = e.touches[0]?.clientX ?? 0
}
function onReviewTouchEnd(e: TouchEvent) {
  const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX
  if (Math.abs(dx) < 40) return
  if (dx < 0) nextReview()
  else prevReview()
}

// ---------- Feedback ----------
// Sent as an email by the "Trigger Email from Firestore" extension (see services/feedback.ts).

function emptyFeedback(): FeedbackInput {
  return {
    topic: FEEDBACK_TOPICS[0],
    customTopic: '',
    firstName: '',
    lastName: '',
    email: '',
    description: '',
  }
}

const feedback = ref<FeedbackInput>(emptyFeedback())
const feedbackErrors = ref<FeedbackErrors>({})
const feedbackError = ref('')
const feedbackSending = ref(false)
const feedbackSent = ref(false)
// Hidden from people; bots that fill every field fill this too.
const feedbackHoneypot = ref('')
const customTopicInput = ref<HTMLInputElement | null>(null)

const descriptionLength = computed(() => feedback.value.description.trim().length)

async function selectTopic(topic: FeedbackInput['topic']) {
  feedback.value.topic = topic
  delete feedbackErrors.value.customTopic
  if (topic === OTHER_TOPIC) {
    await nextTick()
    customTopicInput.value?.focus()
  }
}

async function onSubmitFeedback() {
  feedbackError.value = ''
  feedbackErrors.value = validateFeedback(feedback.value)
  const firstInvalid = Object.keys(feedbackErrors.value)[0]
  if (firstInvalid) {
    document.getElementById(`feedback-${firstInvalid}`)?.focus()
    return
  }

  feedbackSending.value = true
  try {
    // A bot filled the hidden field: act as if it worked, send nothing.
    if (!feedbackHoneypot.value) await sendFeedback(feedback.value)
    feedbackSent.value = true
    feedback.value = emptyFeedback()
  } catch (e) {
    feedbackError.value = describeFeedbackError(e)
  } finally {
    feedbackSending.value = false
  }
}

function sendAnotherFeedback() {
  feedbackSent.value = false
  feedbackErrors.value = {}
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

      <ScrollHint direction="down" label="Scroll down to connect cloud storage" @click="scrollToCloud" />
    </section>

    <!-- Cloud services -->
    <section ref="cloudSection" class="screen cloud-section" aria-labelledby="cloud-title">
      <ScrollHint direction="up" label="Back to top" @click="scrollToTop" />

      <header class="section-header">
        <h2 id="cloud-title">Connect your cloud</h2>
        <p class="cloud-intro">
          Link LocalPOS to the cloud storage you already use and keep your shop backed up.
        </p>
      </header>

      <ul class="cloud-grid">
        <li v-for="service in cloudServices" :key="service.name" class="card cloud-card">
          <img
            :src="service.logo"
            :alt="`${service.name} logo`"
            class="cloud-logo"
            width="64"
            height="64"
          />
          <h3>{{ service.name }}</h3>
          <p>{{ service.text }}</p>
          <span class="cloud-badge">Coming soon</span>
        </li>
      </ul>

      <ScrollHint direction="down" label="Scroll down to read reviews" @click="scrollToReviews" />
    </section>

    <!-- Reviews -->
    <section ref="reviewsSection" class="screen reviews-section" aria-labelledby="reviews-title">
      <ScrollHint direction="up" label="Back to top" @click="scrollToTop" />

      <header class="section-header">
        <h2 id="reviews-title">What LocalPOS users say</h2>
        <p class="reviews-intro">
          Feedback from people using LocalPOS: owners running their shops, staff taking orders,
          and customers ordering products.
        </p>
      </header>

      <div class="review-summary">
        <span class="review-average">{{ averageStars.toFixed(1) }}</span>
        <StarRating :value="averageStars" :size="28" />
        <span class="review-count">
          {{ reviewCount }} {{ reviewCount === 1 ? 'user' : 'users' }} reviewed
        </span>
      </div>

      <div
        class="reviews"
        role="region"
        aria-roledescription="carousel"
        aria-label="User reviews"
        tabindex="0"
        @mouseenter="reviewsPaused = true"
        @mouseleave="reviewsPaused = false"
        @focusin="reviewsPaused = true"
        @focusout="reviewsPaused = false"
        @keydown.left.prevent="prevReview"
        @keydown.right.prevent="nextReview"
        @touchstart.passive="onReviewTouchStart"
        @touchend="onReviewTouchEnd"
      >
        <div class="review-stage" aria-live="polite">
          <Transition :name="reviewDirection > 0 ? 'review-next' : 'review-prev'">
            <figure
              :key="reviewIndex"
              class="card review-card"
              aria-roledescription="slide"
              :aria-label="`${reviewIndex + 1} of ${reviews.length}`"
            >
              <div class="review-meta">
                <span
                  class="review-type"
                  :class="`review-type-${reviews[reviewIndex]!.type.toLowerCase()}`"
                >
                  {{ reviews[reviewIndex]!.type }}
                </span>
                <StarRating :value="reviews[reviewIndex]!.stars" :size="18" />
              </div>
              <blockquote>
                <p>&ldquo;{{ reviews[reviewIndex]!.quote }}&rdquo;</p>
              </blockquote>
              <figcaption>
                <strong>{{ reviews[reviewIndex]!.name }}</strong>
                <span>{{ reviews[reviewIndex]!.role }}</span>
              </figcaption>
            </figure>
          </Transition>
        </div>

        <div class="review-controls">
          <button type="button" class="review-arrow" aria-label="Previous review" @click="prevReview">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <div class="review-dots">
            <button
              v-for="(review, index) in reviews"
              :key="review.name"
              type="button"
              class="review-dot"
              :class="{ 'is-active': index === reviewIndex }"
              :aria-label="`Show review ${index + 1}`"
              :aria-current="index === reviewIndex ? 'true' : undefined"
              @click="showReview(index)"
            />
          </div>
          <button type="button" class="review-arrow" aria-label="Next review" @click="nextReview">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <ScrollHint direction="down" label="Scroll down to send feedback" @click="scrollToFeedback" />
    </section>

    <!-- Feedback -->
    <section
      ref="feedbackSection"
      class="screen feedback-section"
      aria-labelledby="feedback-title"
    >
      <ScrollHint direction="up" label="Back to top" @click="scrollToTop" />

      <header class="section-header">
        <h2 id="feedback-title">Tell us what you think</h2>
        <p class="feedback-intro">
          Found a bug or wish LocalPOS did something more? We read every message.
        </p>
      </header>

      <div v-if="feedbackSent" class="card feedback-card feedback-done" role="status">
        <h3>Thank you!</h3>
        <p>Your feedback is on its way to us.</p>
        <button type="button" class="btn btn-outline" @click="sendAnotherFeedback">
          Send more feedback
        </button>
      </div>

      <form
        v-else
        class="card feedback-card"
        novalidate
        :aria-busy="feedbackSending"
        @submit.prevent="onSubmitFeedback"
      >
        <p v-if="feedbackError" class="form-error" role="alert">{{ feedbackError }}</p>

        <div class="feedback-columns">
          <!-- Desktop and tablet: left column. Phones: on top. -->
          <div class="feedback-col">
            <fieldset class="field topic-field">
              <legend>Topic</legend>
              <div class="topic-options">
                <label
                  v-for="topic in FEEDBACK_TOPICS"
                  :key="topic"
                  class="topic-option"
                  :class="{ active: feedback.topic === topic }"
                >
                  <input
                    type="radio"
                    name="feedback-topic"
                    :value="topic"
                    :checked="feedback.topic === topic"
                    @change="selectTopic(topic)"
                  />
                  {{ topic }}
                </label>
              </div>
            </fieldset>

            <div v-if="feedback.topic === OTHER_TOPIC" class="field">
              <label for="feedback-customTopic">Your topic</label>
              <input
                id="feedback-customTopic"
                ref="customTopicInput"
                v-model="feedback.customTopic"
                type="text"
                :maxlength="MAX_TOPIC_LENGTH"
                placeholder="What is it about?"
                :aria-invalid="!!feedbackErrors.customTopic"
                aria-describedby="feedback-customTopic-error"
              />
              <p v-if="feedbackErrors.customTopic" id="feedback-customTopic-error" class="field-error">
                {{ feedbackErrors.customTopic }}
              </p>
            </div>

            <div class="name-row">
              <div class="field">
                <label for="feedback-firstName">First name</label>
                <input
                  id="feedback-firstName"
                  v-model="feedback.firstName"
                  type="text"
                  autocomplete="given-name"
                  :maxlength="MAX_NAME_LENGTH"
                  :aria-invalid="!!feedbackErrors.firstName"
                  aria-describedby="feedback-firstName-error"
                />
                <p v-if="feedbackErrors.firstName" id="feedback-firstName-error" class="field-error">
                  {{ feedbackErrors.firstName }}
                </p>
              </div>
              <div class="field">
                <label for="feedback-lastName">Last name</label>
                <input
                  id="feedback-lastName"
                  v-model="feedback.lastName"
                  type="text"
                  autocomplete="family-name"
                  :maxlength="MAX_NAME_LENGTH"
                  :aria-invalid="!!feedbackErrors.lastName"
                  aria-describedby="feedback-lastName-error"
                />
                <p v-if="feedbackErrors.lastName" id="feedback-lastName-error" class="field-error">
                  {{ feedbackErrors.lastName }}
                </p>
              </div>
            </div>

            <div class="field">
              <label for="feedback-email">Email <span class="optional">(optional, so we can reply)</span></label>
              <input
                id="feedback-email"
                v-model="feedback.email"
                type="email"
                autocomplete="email"
                inputmode="email"
                :aria-invalid="!!feedbackErrors.email"
                aria-describedby="feedback-email-error"
              />
              <p v-if="feedbackErrors.email" id="feedback-email-error" class="field-error">
                {{ feedbackErrors.email }}
              </p>
            </div>
          </div>

          <!-- Desktop and tablet: right column. Phones: below. -->
          <div class="feedback-col feedback-col-side">
            <div class="field">
              <label for="feedback-description">Description</label>
              <textarea
                id="feedback-description"
                v-model="feedback.description"
                rows="5"
                :maxlength="MAX_DESCRIPTION_LENGTH"
                placeholder="Tell us what happened, or what you'd like to see."
                :aria-invalid="!!feedbackErrors.description"
                aria-describedby="feedback-description-error feedback-description-count"
              ></textarea>
              <div class="field-footer">
                <p v-if="feedbackErrors.description" id="feedback-description-error" class="field-error">
                  {{ feedbackErrors.description }}
                </p>
                <p id="feedback-description-count" class="char-count">
                  {{ descriptionLength }} / {{ MAX_DESCRIPTION_LENGTH }}
                </p>
              </div>
            </div>

            <!-- Honeypot: hidden from people and screen readers. -->
            <div class="honeypot" aria-hidden="true">
              <label for="feedback-website">Website</label>
              <input
                id="feedback-website"
                v-model="feedbackHoneypot"
                type="text"
                tabindex="-1"
                autocomplete="off"
              />
            </div>

            <button type="submit" class="btn btn-primary btn-block" :disabled="feedbackSending">
              {{ feedbackSending ? 'Sending…' : 'Send feedback' }}
            </button>
          </div>
        </div>
      </form>

      <!-- Inside the last screen, so "Scroll down to send feedback" shows it too. -->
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
.screen .section-header .demo-intro,
.screen .section-header .cloud-intro,
.screen .section-header .reviews-intro,
.screen .section-header .feedback-intro {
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
}

/* ---------- Cloud services ---------- */

.cloud-grid {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 32px;
}

.cloud-card {
  position: relative;
  max-width: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
}

.cloud-logo {
  width: 64px;
  height: 64px;
  object-fit: contain;
  margin-bottom: 6px;
}

.cloud-card h3 {
  font-size: 1.35rem;
}

.cloud-card p {
  flex: 1;
  color: var(--color-muted);
}

.cloud-badge {
  position: absolute;
  top: 14px;
  right: 14px;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgb(47 111 237 / 0.1);
  color: var(--color-primary);
  font-size: 0.75rem;
  font-weight: 600;
}

/* ---------- Reviews ---------- */

.review-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 12px;
  margin-bottom: 20px;
}

.review-average {
  font-size: 2rem;
  font-weight: 700;
  line-height: 1;
}

.review-count {
  color: var(--color-muted);
}

.reviews {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  border-radius: 16px;
}

.reviews:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 8px;
}

/* Slides stack in one grid cell, so the outgoing and incoming slide overlap while they animate. */
.review-stage {
  display: grid;
  overflow: hidden;
  padding: 4px;
}

.review-card {
  grid-area: 1 / 1;
  max-width: none;
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 24px 36px;
  text-align: center;
}

/* User type and stars share one row to keep the card short. */
.review-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.review-type {
  padding: 2px 12px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.review-type-admin {
  background: rgb(47 111 237 / 0.12);
  color: var(--color-primary);
}

.review-type-staff {
  background: rgb(22 163 74 / 0.12);
  color: rgb(21 128 61);
}

.review-type-customer {
  background: rgb(234 88 12 / 0.12);
  color: rgb(194 65 12);
}

.review-card blockquote {
  margin: 0;
  font-size: 1.1rem;
  line-height: 1.5;
}

.review-card figcaption {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.review-card figcaption span {
  color: var(--color-muted);
  font-size: 0.9rem;
}

.review-next-enter-active,
.review-next-leave-active,
.review-prev-enter-active,
.review-prev-leave-active {
  transition:
    transform 0.4s ease,
    opacity 0.4s ease;
}

.review-next-enter-from,
.review-prev-leave-to {
  transform: translateX(40px);
  opacity: 0;
}

.review-next-leave-to,
.review-prev-enter-from {
  transform: translateX(-40px);
  opacity: 0;
}

.review-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-top: 16px;
}

.review-arrow {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--color-border, rgb(0 0 0 / 0.12));
  border-radius: 50%;
  background: var(--color-surface, #fff);
  color: var(--color-text, inherit);
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s,
    border-color 0.2s;
}

.review-arrow:hover {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #fff;
}

.review-arrow svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.review-dots {
  display: flex;
  gap: 10px;
}

.review-dot {
  width: 10px;
  height: 10px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: var(--color-muted);
  opacity: 0.35;
  cursor: pointer;
  transition:
    width 0.3s,
    opacity 0.3s,
    background 0.3s;
}

.review-dot.is-active {
  width: 28px;
  background: var(--color-primary);
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .review-next-enter-active,
  .review-next-leave-active,
  .review-prev-enter-active,
  .review-prev-leave-active {
    transition: none;
  }
}

/* ---------- Feedback ---------- */

.feedback-card {
  max-width: 560px;
  margin: 0 auto 32px;
}

/* The form is wider than the thank-you card: two columns side by side. */
form.feedback-card {
  max-width: 880px;
}

/* Desktop and tablet: topic, names and email on the left; description and the send
   button on the right, so the whole form fits on one screen. Phones stack them (below). */
.feedback-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 28px;
}

/* The grid gap spaces the columns, so the last field needs no margin of its own;
   this keeps the email box and the send button level at the bottom. */
.feedback-col > .field:last-child {
  margin-bottom: 0;
}

.feedback-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

/* The description grows to the left column's height, the button stays at the bottom. */
.feedback-col-side .field:has(textarea) {
  flex: 1;
}

.feedback-col-side textarea {
  flex: 1;
}

.feedback-col-side .btn {
  margin-top: auto;
}

.feedback-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.feedback-done h3 {
  font-size: 1.35rem;
}

.feedback-done p {
  margin-bottom: 8px;
  color: var(--color-muted);
}

.topic-field {
  padding: 0;
  border: 0;
  min-width: 0;
}

.topic-field legend {
  padding: 0;
  margin-bottom: 6px;
  font-size: 0.9rem;
  font-weight: 500;
}

.topic-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Pill-shaped radio buttons, in the role switch's colours when chosen. */
.topic-option {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-muted);
  cursor: pointer;
}

.topic-option:hover {
  background: var(--color-bg);
}

.topic-option.active {
  border-color: var(--color-primary);
  background: #e8efff;
  color: var(--color-primary);
  font-weight: 600;
}

.topic-option input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.topic-option:has(input:focus-visible) {
  outline: 2px solid #c7d7fb;
  outline-offset: 2px;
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

.optional {
  font-weight: 400;
  color: var(--color-muted);
}

.feedback-card textarea {
  min-height: 120px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  font: inherit;
  background: var(--color-surface);
  resize: vertical;
}

.feedback-card textarea:focus {
  outline: 2px solid #c7d7fb;
  border-color: var(--color-primary);
}

.feedback-card [aria-invalid='true'] {
  border-color: #b42318;
}

.field-footer {
  display: flex;
  gap: 12px;
}

.field-error {
  font-size: 0.85rem;
  color: #b42318;
}

.char-count {
  margin-left: auto;
  font-size: 0.85rem;
  color: var(--color-muted);
}

.honeypot {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

/* ---------- Footer ---------- */

/* The last screen (feedback) holds the footer at its bottom edge: no bottom padding, and a
   negative margin cancelling the page's bottom padding (.welcome 32px + content 24px) so the
   footer is the very bottom of the page. The auto margins on the header and footer keep
   the title and form centred in the space above the footer. */
.feedback-section {
  justify-content: flex-start;
  padding-bottom: 0;
  margin-bottom: -56px;
}

.feedback-section .section-header {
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

  .cloud-grid {
    gap: 24px;
    padding: 0 20px;
  }

  .reviews {
    padding: 0 20px;
  }

  .review-card {
    padding: 28px 22px;
  }

  .review-card blockquote {
    font-size: 1.05rem;
  }

  .feedback-card {
    width: auto;
    margin-inline: 20px;
    padding: 20px;
  }

  /* Phones: one column, the description and send button move below the other fields. */
  .feedback-columns {
    grid-template-columns: 1fr;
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
