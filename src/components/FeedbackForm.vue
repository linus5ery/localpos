<script setup lang="ts">
// The feedback form, on the Welcome page (before login) and the Feedback page (after login).
// Its root is the card itself (the form, or the thank-you card once sent), so the page
// around it decides the margins.
import { computed, nextTick, ref } from 'vue'
import {
  FEEDBACK_TOPICS,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_TOPIC_LENGTH,
  OTHER_TOPIC,
  describeFeedbackError,
  sendFeedback,
  validateFeedback,
  type FeedbackErrors,
  type FeedbackInput,
} from '@/services/feedback'

// Sent as an email by the "Trigger Email from Firestore" extension (see services/feedback.ts).

function emptyFeedback(): FeedbackInput {
  return {
    topic: FEEDBACK_TOPICS[0],
    customTopic: '',
    firstName: '',
    lastName: '',
    email: '',
    description: '',
  }
}

const feedback = ref<FeedbackInput>(emptyFeedback())
const feedbackErrors = ref<FeedbackErrors>({})
const feedbackError = ref('')
const feedbackSending = ref(false)
const feedbackSent = ref(false)
// Hidden from people; bots that fill every field fill this too.
const feedbackHoneypot = ref('')
const customTopicInput = ref<HTMLInputElement | null>(null)

const descriptionLength = computed(() => feedback.value.description.trim().length)

async function selectTopic(topic: FeedbackInput['topic']) {
  feedback.value.topic = topic
  delete feedbackErrors.value.customTopic
  if (topic === OTHER_TOPIC) {
    await nextTick()
    customTopicInput.value?.focus()
  }
}

async function onSubmitFeedback() {
  feedbackError.value = ''
  feedbackErrors.value = validateFeedback(feedback.value)
  const firstInvalid = Object.keys(feedbackErrors.value)[0]
  if (firstInvalid) {
    document.getElementById(`feedback-${firstInvalid}`)?.focus()
    return
  }

  feedbackSending.value = true
  try {
    // A bot filled the hidden field: act as if it worked, send nothing.
    if (!feedbackHoneypot.value) await sendFeedback(feedback.value)
    feedbackSent.value = true
    feedback.value = emptyFeedback()
  } catch (e) {
    feedbackError.value = describeFeedbackError(e)
  } finally {
    feedbackSending.value = false
  }
}

function sendAnotherFeedback() {
  feedbackSent.value = false
  feedbackErrors.value = {}
}
</script>

<template>
  <div v-if="feedbackSent" class="card feedback-card feedback-done" role="status">
    <h3>Thank you!</h3>
    <p>Your feedback is on its way to us.</p>
    <button type="button" class="btn btn-outline" @click="sendAnotherFeedback">
      Send more feedback
    </button>
  </div>

  <form
    v-else
    class="card feedback-card"
    novalidate
    :aria-busy="feedbackSending"
    @submit.prevent="onSubmitFeedback"
  >
    <p v-if="feedbackError" class="form-error" role="alert">{{ feedbackError }}</p>

    <div class="feedback-columns">
      <!-- Desktop and tablet: left column. Phones: on top. -->
      <div class="feedback-col">
        <fieldset class="field topic-field">
          <legend>Topic</legend>
          <div class="topic-options">
            <label
              v-for="topic in FEEDBACK_TOPICS"
              :key="topic"
              class="topic-option"
              :class="{ active: feedback.topic === topic }"
            >
              <input
                type="radio"
                name="feedback-topic"
                :value="topic"
                :checked="feedback.topic === topic"
                @change="selectTopic(topic)"
              />
              {{ topic }}
            </label>
          </div>
        </fieldset>

        <div v-if="feedback.topic === OTHER_TOPIC" class="field">
          <label for="feedback-customTopic">Your topic</label>
          <input
            id="feedback-customTopic"
            ref="customTopicInput"
            v-model="feedback.customTopic"
            type="text"
            :maxlength="MAX_TOPIC_LENGTH"
            placeholder="What is it about?"
            :aria-invalid="!!feedbackErrors.customTopic"
            aria-describedby="feedback-customTopic-error"
          />
          <p v-if="feedbackErrors.customTopic" id="feedback-customTopic-error" class="field-error">
            {{ feedbackErrors.customTopic }}
          </p>
        </div>

        <div class="name-row">
          <div class="field">
            <label for="feedback-firstName">First name</label>
            <input
              id="feedback-firstName"
              v-model="feedback.firstName"
              type="text"
              autocomplete="given-name"
              :maxlength="MAX_NAME_LENGTH"
              :aria-invalid="!!feedbackErrors.firstName"
              aria-describedby="feedback-firstName-error"
            />
            <p v-if="feedbackErrors.firstName" id="feedback-firstName-error" class="field-error">
              {{ feedbackErrors.firstName }}
            </p>
          </div>
          <div class="field">
            <label for="feedback-lastName">Last name</label>
            <input
              id="feedback-lastName"
              v-model="feedback.lastName"
              type="text"
              autocomplete="family-name"
              :maxlength="MAX_NAME_LENGTH"
              :aria-invalid="!!feedbackErrors.lastName"
              aria-describedby="feedback-lastName-error"
            />
            <p v-if="feedbackErrors.lastName" id="feedback-lastName-error" class="field-error">
              {{ feedbackErrors.lastName }}
            </p>
          </div>
        </div>

        <div class="field">
          <label for="feedback-email">Email <span class="optional">(optional, so we can reply)</span></label>
          <input
            id="feedback-email"
            v-model="feedback.email"
            type="email"
            autocomplete="email"
            inputmode="email"
            :aria-invalid="!!feedbackErrors.email"
            aria-describedby="feedback-email-error"
          />
          <p v-if="feedbackErrors.email" id="feedback-email-error" class="field-error">
            {{ feedbackErrors.email }}
          </p>
        </div>
      </div>

      <!-- Desktop and tablet: right column. Phones: below. -->
      <div class="feedback-col feedback-col-side">
        <div class="field">
          <label for="feedback-description">Description</label>
          <textarea
            id="feedback-description"
            v-model="feedback.description"
            rows="5"
            :maxlength="MAX_DESCRIPTION_LENGTH"
            placeholder="Tell us what happened, or what you'd like to see."
            :aria-invalid="!!feedbackErrors.description"
            aria-describedby="feedback-description-error feedback-description-count"
          ></textarea>
          <div class="field-footer">
            <p v-if="feedbackErrors.description" id="feedback-description-error" class="field-error">
              {{ feedbackErrors.description }}
            </p>
            <p id="feedback-description-count" class="char-count">
              {{ descriptionLength }} / {{ MAX_DESCRIPTION_LENGTH }}
            </p>
          </div>
        </div>

        <!-- Honeypot: hidden from people and screen readers. -->
        <div class="honeypot" aria-hidden="true">
          <label for="feedback-website">Website</label>
          <input
            id="feedback-website"
            v-model="feedbackHoneypot"
            type="text"
            tabindex="-1"
            autocomplete="off"
          />
        </div>

        <button type="submit" class="btn btn-primary btn-block" :disabled="feedbackSending">
          {{ feedbackSending ? 'Sending…' : 'Send feedback' }}
        </button>
      </div>
    </div>
  </form>
</template>

<style scoped>
.feedback-card {
  max-width: 560px;
  margin: 0 auto 32px;
}

/* The form is wider than the thank-you card: two columns side by side. */
form.feedback-card {
  max-width: 880px;
}

/* Desktop and tablet: topic, names and email on the left; description and the send
   button on the right, so the whole form fits on one screen. Phones stack them (below). */
.feedback-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 28px;
}

/* The grid gap spaces the columns, so the last field needs no margin of its own;
   this keeps the email box and the send button level at the bottom. */
.feedback-col > .field:last-child {
  margin-bottom: 0;
}

.feedback-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

/* The description grows to the left column's height, the button stays at the bottom. */
.feedback-col-side .field:has(textarea) {
  flex: 1;
}

.feedback-col-side textarea {
  flex: 1;
}

.feedback-col-side .btn {
  margin-top: auto;
}

.feedback-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.feedback-done h3 {
  font-size: 1.35rem;
}

.feedback-done p {
  margin-bottom: 8px;
  color: var(--color-muted);
}

.topic-field {
  padding: 0;
  border: 0;
  min-width: 0;
}

.topic-field legend {
  padding: 0;
  margin-bottom: 6px;
  font-size: 0.9rem;
  font-weight: 500;
}

.topic-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Pill-shaped radio buttons, in the role switch's colours when chosen. */
.topic-option {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-muted);
  cursor: pointer;
}

.topic-option:hover {
  background: var(--color-bg);
}

.topic-option.active {
  border-color: var(--color-primary);
  background: #e8efff;
  color: var(--color-primary);
  font-weight: 600;
}

.topic-option input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.topic-option:has(input:focus-visible) {
  outline: 2px solid #c7d7fb;
  outline-offset: 2px;
}

.name-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.name-row .field input {
  width: 100%;
  min-width: 0;
}

.optional {
  font-weight: 400;
  color: var(--color-muted);
}

.feedback-card textarea {
  min-height: 120px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  font: inherit;
  background: var(--color-surface);
  resize: vertical;
}

.feedback-card textarea:focus {
  outline: 2px solid #c7d7fb;
  border-color: var(--color-primary);
}

.feedback-card [aria-invalid='true'] {
  border-color: #b42318;
}

.field-footer {
  display: flex;
  gap: 12px;
}

.field-error {
  font-size: 0.85rem;
  color: #b42318;
}

.char-count {
  margin-left: auto;
  font-size: 0.85rem;
  color: var(--color-muted);
}

.honeypot {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

@media (max-width: 600px) {
  .feedback-card {
    padding: 20px;
  }

  /* Phones: one column, the description and send button move below the other fields. */
  .feedback-columns {
    grid-template-columns: 1fr;
  }
}
</style>
