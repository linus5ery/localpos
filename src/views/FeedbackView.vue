<script setup lang="ts">
import FeedbackForm from '@/components/FeedbackForm.vue'
</script>

<template>
  <section class="feedback-page">
    <header>
      <h1>Feedback</h1>
      <p class="tagline">
        Found a bug or wish LocalPOS did something more? We read every message.
      </p>
    </header>

    <FeedbackForm />
  </section>
</template>

<style scoped>
.feedback-page header {
  margin-bottom: 20px;
}

.feedback-page h1 {
  margin-bottom: 4px;
}

.tagline {
  max-width: 420px;
  margin: 0;
  color: var(--color-muted);
}

/* Left-aligned under the title, like the other app pages. */
.feedback-card {
  margin: 0 0 32px;
}
</style>
