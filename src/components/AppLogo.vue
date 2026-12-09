<script setup lang="ts">
// The logo lives in public/ so the favicon and the app share one file.
const logoUrl = `${import.meta.env.BASE_URL}logo.svg`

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
