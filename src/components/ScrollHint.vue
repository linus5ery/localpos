<script setup lang="ts">
// Bobbing "Scroll down for tips" / "Back to top" button. Sits at the bottom (down)
// or top (up) of its nearest positioned parent.
defineProps<{ direction: 'down' | 'up'; label: string }>()
</script>

<template>
  <button type="button" class="scroll-hint" :class="`scroll-hint-${direction}`">
    <span v-if="direction === 'down'">{{ label }}</span>
    <svg class="scroll-arrow" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        :d="direction === 'down' ? 'M12 4v15m0 0-6-6m6 6 6-6' : 'M12 20V5m0 0-6 6m6-6 6 6'"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <span v-if="direction === 'up'">{{ label }}</span>
  </button>
</template>

<style scoped>
.scroll-hint {
  position: absolute;
  z-index: 1;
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

.scroll-hint-down {
  bottom: 20px;
}

.scroll-hint-up {
  top: 16px;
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
</style>
