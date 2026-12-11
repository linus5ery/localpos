<script setup lang="ts">
import { ref } from 'vue'
import {
  DONATE_PRESETS,
  donateUrl,
  isDonateConfigured,
  MAX_DONATION,
  MIN_DONATION,
  validateDonationAmount,
} from '@/services/donate'

// One amount, set either by a preset button or by typing.
const amountText = ref('')
const error = ref('')
const opened = ref(false)

const isSelected = (preset: number) => amountText.value.trim().replace(/^\$/, '') === String(preset)

function choosePreset(preset: number) {
  amountText.value = String(preset)
  error.value = ''
}

function onDonate() {
  opened.value = false
  error.value = validateDonationAmount(amountText.value)
  if (error.value) return

  const url = donateUrl(Number(amountText.value.trim().replace(/^\$/, '')))
  if (!url) {
    error.value = 'Donations are not set up yet. Please try again later.'
    return
  }
  // New tab, so the POS stays open in this one.
  window.open(url, '_blank', 'noopener,noreferrer')
  opened.value = true
}
</script>

<template>
  <section class="donate">
    <header>
      <h1>Donate</h1>
      <p class="muted">
        LocalPOS is free. If it helps your shop, a small donation keeps it going. Thank you!
      </p>
    </header>

    <form class="card donate-card" novalidate @submit.prevent="onDonate">
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <p v-else-if="opened" class="form-success" role="status">
        The payment page opened in a new tab. Thank you for your support!
      </p>

      <fieldset class="presets">
        <legend>Choose an amount</legend>
        <button
          v-for="preset in DONATE_PRESETS"
          :key="preset"
          type="button"
          class="btn preset"
          :class="isSelected(preset) ? 'btn-primary' : 'btn-outline'"
          :aria-pressed="isSelected(preset)"
          @click="choosePreset(preset)"
        >
          ${{ preset }}
        </button>
      </fieldset>

      <div class="field">
        <label for="donate-amount">Or enter an amount (USD)</label>
        <div class="amount-input">
          <span class="currency" aria-hidden="true">$</span>
          <input
            id="donate-amount"
            v-model="amountText"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="0.00"
            :aria-invalid="error !== ''"
            aria-describedby="donate-amount-hint"
            @input="error = ''"
          />
        </div>
        <p id="donate-amount-hint" class="muted hint">
          Between ${{ MIN_DONATION }} and ${{ MAX_DONATION.toLocaleString('en-US') }}.
        </p>
      </div>

      <button type="submit" class="btn btn-primary btn-block">Donate</button>
      <p v-if="!isDonateConfigured" class="muted note">Donations are not set up yet.</p>
    </form>
  </section>
</template>

<style scoped>
.donate header {
  margin-bottom: 20px;
}

.donate h1 {
  margin-bottom: 4px;
}

.muted {
  color: var(--color-muted);
}

.donate-card {
  max-width: 420px;
}

.presets {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 0 0 20px;
  padding: 0;
  border: 0;
}

.presets legend {
  margin-bottom: 8px;
  font-size: 0.9rem;
  font-weight: 500;
}

.preset {
  padding: 0;
}

.amount-input {
  position: relative;
}

.amount-input .currency {
  position: absolute;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: var(--color-muted);
}

.amount-input input {
  width: 100%;
  padding-left: 26px;
}

.hint {
  margin: 6px 0 0;
  font-size: 0.85rem;
}

.form-success {
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #e7f6ec;
  color: #1a7f37;
  font-size: 0.9rem;
}

.note {
  margin-top: 10px;
  font-size: 0.85rem;
  text-align: center;
}
</style>
