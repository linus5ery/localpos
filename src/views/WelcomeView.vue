<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'

const tips = ref<HTMLElement | null>(null)

function scrollToTips() {
  tips.value?.scrollIntoView({ behavior: 'smooth' })
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <main class="welcome">
    <!-- Screen 1: logo + role buttons. -->
    <section class="center-screen hero">
      <AppLogo :size="160" animated />

      <div class="role-buttons">
        <RouterLink to="/admin" class="btn btn-primary">Admin</RouterLink>
        <RouterLink to="/staff" class="btn btn-outline">Staff</RouterLink>
      </div>

      <p class="staff-hint">Staff: scan the staff QR code from your admin to get started.</p>

      <RouterLink to="/instructions" class="btn btn-link instructions-link">Instructions</RouterLink>

      <button type="button" class="scroll-hint" @click="scrollToTips">
        <span>Scroll down for tips</span>
        <svg class="scroll-arrow" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            d="M12 4v15m0 0-6-6m6 6 6-6"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </section>

    <!-- Screen 2: install tips. -->
    <section ref="tips" class="tips" aria-labelledby="tips-title">
      <button type="button" class="scroll-hint scroll-hint-top" @click="scrollToTop">
        <svg class="scroll-arrow" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            d="M12 20V5m0 0-6 6m6-6 6 6"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>Back to top</span>
      </button>

      <figure class="phone">
        <!-- TODO: replace with an Android "Add to Home screen" screenshot (<img>). -->
        <div class="phone-screen" role="img" aria-label="Android screenshot placeholder">
          <span>Android<br />screenshot</span>
        </div>
        <figcaption>Android</figcaption>
      </figure>

      <h2 id="tips-title" class="tips-text">Add to home screen to use like an app</h2>

      <figure class="phone">
        <!-- TODO: replace with an iOS "Add to Home Screen" screenshot (<img>). -->
        <div class="phone-screen" role="img" aria-label="iOS screenshot placeholder">
          <span>iOS<br />screenshot</span>
        </div>
        <figcaption>iOS</figcaption>
      </figure>
    </section>
  </main>
</template>

<style scoped>
.staff-hint {
  max-width: 320px;
  margin-top: -8px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--color-muted);
}

/* Each screen is exactly one viewport tall (svh: excludes mobile browser bars). */
.hero,
.tips {
  height: 100vh;
  height: 100svh;
}

/* Ripples grow past the screen edge on small screens: clip them, no scrollbars. */
.hero {
  position: relative;
  overflow: hidden;
}

.role-buttons,
.instructions-link,
.scroll-hint {
  /* Keep the buttons above the ripples. */
  position: relative;
  z-index: 1;
}

.role-buttons {
  display: flex;
  gap: 12px;
}

.role-buttons .btn {
  min-width: 140px;
  min-height: 52px;
  font-size: 1.05rem;
}

.instructions-link {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ---------- Scroll hint ---------- */

.scroll-hint {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 4px 12px;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.9rem;
  color: var(--color-muted);
  cursor: pointer;
}

.scroll-hint-top {
  top: 16px;
  bottom: auto;
}

.scroll-hint:hover {
  color: var(--color-text);
}

.scroll-arrow {
  animation: bob 1.4s ease-in-out infinite;
}

/* Moves 5px up and 5px down around its resting position. */
@keyframes bob {
  0%,
  100% {
    transform: translateY(-5px);
  }
  50% {
    transform: translateY(5px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .scroll-arrow {
    animation: none;
  }
}

/* ---------- Tips screen ---------- */

.tips {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  /* Top padding leaves room for "Back to top". */
  padding: 72px 24px 24px;
  background: var(--color-surface);
}

.phone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.phone-screen {
  /* Height follows the screen height so the whole section fits one screen;
     width comes from the phone aspect ratio. */
  height: min(70svh, 560px);
  aspect-ratio: 9 / 19.5;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 6px solid var(--color-text);
  border-radius: 28px;
  background: var(--color-bg);
  color: var(--color-muted);
  font-size: 0.85rem;
  text-align: center;
}

.phone figcaption {
  font-weight: 600;
}

.tips-text {
  max-width: 220px;
  text-wrap: balance;
  font-size: 1.35rem;
  text-align: center;
}

/* Narrow screens: stack Android / text / iOS, sharing the one screen height. */
@media (max-width: 640px) {
  .tips {
    flex-direction: column;
    gap: 12px;
  }

  .phone {
    gap: 4px;
  }

  .phone-screen {
    /* Two phones + their labels + the text + "Back to top" share one screen height. */
    height: calc((100svh - 260px) / 2);
    border-width: 4px;
    border-radius: 18px;
  }

  .tips-text {
    max-width: none;
    font-size: 1.15rem;
  }
}
</style>
