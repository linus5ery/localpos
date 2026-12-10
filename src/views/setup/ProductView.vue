<script setup lang="ts">
// Product tab of the Setup page. Works on the page's unsaved list: adds and removes
// go to the parent, which saves everything when Save is pressed.
import { ref } from 'vue'
import { createProduct, type Product } from '@/services/setup'

defineProps<{ products: Product[] }>()
const emit = defineEmits<{ add: [product: Product]; remove: [id: string] }>()

const name = ref('')
const price = ref<number | ''>('')
const error = ref('')

function onAdd() {
  error.value = ''
  const trimmed = name.value.trim()
  const value = price.value
  if (!trimmed) {
    error.value = 'Please enter a product name.'
    return
  }
  if (value === '' || !Number.isFinite(value) || value < 0) {
    error.value = 'Please enter a price of 0 or more.'
    return
  }
  emit('add', createProduct(trimmed, value))
  name.value = ''
  price.value = ''
}

const formatPrice = (value: number) => value.toFixed(2)
</script>

<template>
  <section class="card panel">
    <h2>Products</h2>
    <form class="add-form" novalidate @submit.prevent="onAdd">
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="field">
        <label for="product-name">Name</label>
        <input id="product-name" v-model="name" type="text" autocomplete="off" />
      </div>
      <div class="field">
        <label for="product-price">Price</label>
        <input
          id="product-price"
          v-model.number="price"
          type="number"
          inputmode="decimal"
          min="0"
          step="0.01"
        />
      </div>
      <button type="submit" class="btn btn-outline btn-block">Add product</button>
    </form>

    <ul v-if="products.length" class="item-list">
      <li v-for="product in products" :key="product.id">
        <span class="item-name">{{ product.name }}</span>
        <span class="item-price">{{ formatPrice(product.price) }}</span>
        <button
          type="button"
          class="btn btn-link remove"
          :aria-label="`Remove ${product.name}`"
          @click="emit('remove', product.id)"
        >
          Remove
        </button>
      </li>
    </ul>
    <p v-else class="muted empty">No products yet.</p>
  </section>
</template>
