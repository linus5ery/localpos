<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppLogo from '@/components/AppLogo.vue'
import { setup } from '@/services/setup'
import { isActiveWebSession, placeOrder, type Order } from '@/services/webSession'

// Opened from the customer QR: /session/<uuid>/customer
const props = defineProps<{ sessionId: string }>()
const sessionValid = isActiveWebSession(props.sessionId)

const quantities = reactive<Record<string, number>>({})
const qty = (id: string) => quantities[id] ?? 0
function change(id: string, delta: number) {
  quantities[id] = Math.max(0, qty(id) + delta)
}

const lines = computed(() =>
  setup.products.map((product) => ({ product, quantity: qty(product.id) })),
)
const itemCount = computed(() => lines.value.reduce((n, l) => n + l.quantity, 0))
const total = computed(() => lines.value.reduce((sum, l) => sum + l.product.price * l.quantity, 0))
const formatPrice = (price: number) => price.toFixed(2)

const error = ref('')
const placed = ref<Order | null>(null)

function onPlaceOrder() {
  error.value = ''
  try {
    placed.value = placeOrder(props.sessionId, lines.value)
    for (const id of Object.keys(quantities)) delete quantities[id]
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not place the order. Please try again.'
  }
}
</script>

<template>
  <main class="center-screen">
    <AppLogo :size="72" />

    <section v-if="!sessionValid" class="card">
      <h1>Ordering not available</h1>
      <p class="subtitle">
        This QR code has expired or belongs to another device. Please ask staff for the current
        QR code.
      </p>
    </section>

    <section v-else-if="placed" class="card">
      <h1>Order placed</h1>
      <p class="subtitle">Thank you! Please show this to staff.</p>
      <ul class="summary">
        <li v-for="item in placed.items" :key="item.productId">
          <span>{{ item.quantity }} × {{ item.name }}</span>
          <span>{{ formatPrice(item.price * item.quantity) }}</span>
        </li>
      </ul>
      <p class="total-line">
        <span>Total</span><strong>{{ formatPrice(placed.total) }}</strong>
      </p>
      <button type="button" class="btn btn-outline btn-block" @click="placed = null">
        New order
      </button>
    </section>

    <section v-else class="card menu-card">
      <h1>Menu</h1>
      <p class="subtitle">Choose your items, then place your order.</p>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <p v-if="!setup.products.length" class="muted">No products are available yet.</p>

      <ul v-else class="menu">
        <li v-for="line in lines" :key="line.product.id">
          <div class="menu-item">
            <span class="name">{{ line.product.name }}</span>
            <span class="muted">{{ formatPrice(line.product.price) }}</span>
          </div>
          <div class="stepper">
            <button
              type="button"
              class="btn btn-outline step"
              :disabled="!line.quantity"
              :aria-label="`Remove one ${line.product.name}`"
              @click="change(line.product.id, -1)"
            >
              −
            </button>
            <span class="count" aria-live="polite">{{ line.quantity }}</span>
            <button
              type="button"
              class="btn btn-outline step"
              :aria-label="`Add one ${line.product.name}`"
              @click="change(line.product.id, 1)"
            >
              +
            </button>
          </div>
        </li>
      </ul>

      <p class="total-line">
        <span>Total</span><strong>{{ formatPrice(total) }}</strong>
      </p>
      <button
        type="button"
        class="btn btn-primary btn-block"
        :disabled="!itemCount"
        @click="onPlaceOrder"
      >
        Place order{{ itemCount ? ` (${itemCount})` : '' }}
      </button>
    </section>
  </main>
</template>

<style scoped>
.muted {
  color: var(--color-muted);
}

.menu,
.summary {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--color-border);
}

.menu li,
.summary li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
}

.menu-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.name {
  overflow-wrap: anywhere;
}

.stepper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step {
  width: 40px;
  min-height: 40px;
  padding: 0;
  font-size: 1.1rem;
}

.count {
  min-width: 2ch;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.total-line {
  display: flex;
  justify-content: space-between;
  margin: 16px 0;
  font-size: 1.05rem;
}
</style>
