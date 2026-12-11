<script setup lang="ts">
import creatorLogo from '@/assets/about/creator-logo.png'

const year = new Date().getFullYear()
</script>

<template>
  <section class="about">
    <header>
      <h1>About</h1>
      <p class="tagline">
        One POS system. Sync across PC, tablet and mobile with just a network connection and
        without relying on a database.
      </p>
    </header>

    <div class="card about-card">
      <p class="created-by">Created by</p>
      <img :src="creatorLogo" alt="Linus Liew" class="creator-logo" width="96" height="96" />
      <p>Created on December {{ year }}</p>
      <p class="muted">&copy; {{ year }} All rights reserved.</p>
    </div>
  </section>
</template>

<style scoped>
.about header {
  margin-bottom: 20px;
}

.about h1 {
  margin-bottom: 4px;
}

.tagline {
  max-width: 420px;
  margin: 0;
  color: var(--color-muted);
}

.about-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  max-width: 420px;
  text-align: center;
}

.about-card p {
  margin: 0;
}

.created-by {
  font-weight: 500;
}

.creator-logo {
  border-radius: 12px;
  margin-bottom: 8px;
}

.muted {
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
