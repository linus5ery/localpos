<script setup lang="ts">
// Placeholder logo: replace src/assets/logo-placeholder.svg with the real logo later.
import logoUrl from '@/assets/logo-placeholder.svg'

withDefaults(defineProps<{ size?: number }>(), { size: 140 })
</script>

<template>
  <img :src="logoUrl" alt="LocalPOS logo" :width="size" :height="size" class="app-logo" />
</template>

<style scoped>
.app-logo {
  display: block;
  object-fit: contain;
}
</style>
