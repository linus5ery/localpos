<script setup lang="ts">
import { ref } from 'vue'
import ScrollHint from './ScrollHint.vue'
import androidShot from '@/assets/install/android.png'
import iosShot from '@/assets/install/ios.png'

// "Add to home screen" tips screen with a "Back to top" button.
// The screen is one viewport tall; pages under the navbar shrink it with
// --tips-screen-height (e.g. calc(100svh - var(--navbar-height))).
const section = ref<HTMLElement | null>(null)

function show() {
  section.value?.scrollIntoView({ behavior: 'smooth' })
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

defineExpose({ show })
</script>

<template>
  <section ref="section" class="tips" aria-labelledby="tips-title">
    <ScrollHint direction="up" label="Back to top" @click="scrollToTop" />

    <figure class="phone">
      <div class="phone-screen">
        <img :src="androidShot" alt="Chrome menu on Android with &quot;Install and create shortcut&quot;" />
        <!-- Points right at "Install and create shortcut". -->
        <svg class="arrow arrow--android" viewBox="0 0 100 40" aria-hidden="true">
          <path d="M4 20 H72 M60 6 L90 20 L60 34" />
        </svg>
      </div>
      <figcaption>Android</figcaption>
    </figure>

    <h2 id="tips-title" class="tips-text">Add to home screen to use like an app</h2>

    <figure class="phone">
      <div class="phone-screen">
        <img :src="iosShot" alt="Safari share sheet on iOS with &quot;Add to Home Screen&quot;" />
        <!-- Points left at "Add to Home Screen". -->
        <svg class="arrow arrow--ios" viewBox="0 0 100 40" aria-hidden="true">
          <path d="M96 20 H28 M40 6 L10 20 L40 34" />
        </svg>
      </div>
      <figcaption>iOS</figcaption>
    </figure>
  </section>
</template>

<style scoped>
.tips {
  --screen: var(--tips-screen-height, 100svh);

  position: relative;
  height: 100vh;
  height: var(--screen);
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
  height: min(calc(var(--screen) * 0.7), 560px);
  aspect-ratio: 9 / 19.5;
  /* Size comes only from height + aspect ratio: never from the screenshot's
     pixel width (Safari otherwise widens the frame and shifts the layout). */
  min-width: 0;
  flex-shrink: 0;
  position: relative;
  /* Clips the screenshot to the rounded corners inside the stroke. */
  overflow: hidden;
  border: 6px solid var(--color-text);
  border-radius: 28px;
  background: var(--color-bg);
}

.phone-screen img {
  /* Out of flow so neither the image nor the arrows affect the layout. */
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Arrows are sized and placed in % of the screenshot, so they hit the same
   menu item at every phone size (desktop, tablet, mobile). */
.arrow {
  position: absolute;
  width: 34%;
  height: auto;
  transform: translateY(-50%);
  overflow: visible;
  filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.45));
}

.arrow path {
  fill: none;
  stroke: #ef4444;
  stroke-width: 9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* "Install and create shortcut" row: ~72.7% down, icon starts at ~32% across. */
.arrow--android {
  top: 72.7%;
  left: 1%;
}

/* "Add to Home Screen" row: ~79.4% down, text ends at ~60% across. */
.arrow--ios {
  top: 79.4%;
  right: 3%;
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
    height: calc((var(--screen) - 260px) / 2);
    border-width: 4px;
    border-radius: 18px;
  }

  .tips-text {
    max-width: none;
    font-size: 1.15rem;
  }
}
</style>
