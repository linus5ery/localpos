<script setup lang="ts">
// Five stars filled up to `value` (0-5); a fractional value partly fills one star, e.g. 4.5.
const props = withDefaults(defineProps<{ value: number; size?: number }>(), { size: 20 })

const STAR = 'M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55-4.76-4.64 6.58-.96L12 2.5Z'

// How much of star i (0-4) is filled, as a percentage.
function fill(i: number) {
  return `${Math.min(Math.max(props.value - i, 0), 1) * 100}%`
}
</script>

<template>
  <span class="stars" role="img" :aria-label="`${value} out of 5 stars`">
    <span v-for="i in 5" :key="i" class="star" :style="{ width: `${size}px`, height: `${size}px` }">
      <svg viewBox="0 0 24 24" class="star-empty" aria-hidden="true"><path :d="STAR" /></svg>
      <span class="star-fill" :style="{ width: fill(i - 1) }">
        <svg viewBox="0 0 24 24" :width="size" :height="size" aria-hidden="true"><path :d="STAR" /></svg>
      </span>
    </span>
  </span>
</template>

<style scoped>
.stars {
  display: inline-flex;
  gap: 2px;
}

.star {
  position: relative;
  display: inline-block;
}

.star svg {
  display: block;
}

.star-empty {
  width: 100%;
  height: 100%;
  fill: var(--color-border);
}

/* The gold star, clipped to the filled part. */
.star-fill {
  position: absolute;
  inset: 0 auto 0 0;
  overflow: hidden;
}

.star-fill svg {
  fill: #f5b301;
}
</style>
