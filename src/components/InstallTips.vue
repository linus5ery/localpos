<script setup lang="ts">
import { ref } from 'vue'
import ScrollHint from './ScrollHint.vue'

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
