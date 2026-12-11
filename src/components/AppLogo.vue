<script setup lang="ts">
// The logo lives in public/ so the favicon and the app share one file.
const logoUrl = `${import.meta.env.BASE_URL}logo.svg`

// How much wider than the logo the outline gets at the end of each ripple.
const RIPPLE_GROW_PX = 100
// One loop of a ripple, in seconds. Keep in step with --ripple-duration below.
const RIPPLE_DURATION_S = 3

withDefaults(
  defineProps<{
    size?: number
    /** Looping outline ripple around the logo (Welcome and Login pages). */
    animated?: boolean
    /** How many ripples are on screen at once, spaced evenly through the loop. */
    ripples?: number
  }>(),
  { size: 140, animated: false, ripples: 1 },
)
</script>

<template>
  <div
    class="logo-stage"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      // The outline ends RIPPLE_GROW_PX wider than the logo, whatever its size.
      '--ripple-scale': 1 + RIPPLE_GROW_PX / size,
    }"
  >
    <template v-if="animated">
      <span
        v-for="i in ripples"
        :key="i"
        class="ripple"
        aria-hidden="true"
        :style="{ animationDelay: `${(-(i - 1) * RIPPLE_DURATION_S) / ripples}s` }"
      ></span>
    </template>

    <img :src="logoUrl" alt="LocalPOS logo" :width="size" :height="size" class="app-logo" />
  </div>
</template>

<style scoped>
.logo-stage {
  /* --ripple-scale is set in the template from RIPPLE_GROW_PX. */
  --ripple-duration: 3s;

  position: relative;
  flex-shrink: 0;
}

.app-logo {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.ripple {
  position: absolute;
  inset: 0;
  border: 2px solid #5fb2ef;
  /* Matches the logo tile's rounded corners (rx 112 of 512). */
  border-radius: 22%;
  /* Fill inside the outline: darker blue near the logo, lighter blue toward the edge. */
  background: radial-gradient(
    closest-side,
    rgb(95 178 239 / 0.7) 60%,
    rgb(140 202 247 / 0.5) 82%,
    rgb(214 236 253 / 0.4) 100%
  );
  opacity: 0;
  pointer-events: none;
  animation: ripple-expand var(--ripple-duration) ease-out infinite;
}

@keyframes ripple-expand {
  0% {
    transform: scale(1);
    opacity: 0.85;
  }
  /* Stay visible for longer before fading out at the edge. */
  55% {
    opacity: 0.55;
  }
  100% {
    transform: scale(var(--ripple-scale));
    opacity: 0;
  }
}

/* Respect the OS "reduce motion" setting. */
@media (prefers-reduced-motion: reduce) {
  .ripple {
    display: none;
  }
}
</style>
