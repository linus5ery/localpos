<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { MIN_PASSWORD_LENGTH } from '@/services/auth'
import {
  addProduct,
  addStaff,
  finishSetup,
  isStaffUsernameTaken,
  removeProduct,
  removeStaff,
  setup,
} from '@/services/setup'

const router = useRouter()

// Staff form
const staffName = ref('')
const staffUsername = ref('')
const staffPassword = ref('')
const staffConfirmPassword = ref('')
const staffError = ref('')
const addingStaff = ref(false)

function validateStaff(): string {
  if (!staffName.value.trim()) return 'Please enter a staff name.'
  const username = staffUsername.value.trim()
  if (!username) return 'Please enter a username.'
  if (/\s/.test(username)) return 'Username cannot contain spaces.'
  if (isStaffUsernameTaken(username)) return 'That username is already taken.'
  if (staffPassword.value.length < MIN_PASSWORD_LENGTH)
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  if (staffPassword.value !== staffConfirmPassword.value) return 'Passwords do not match.'
  return ''
}

async function onAddStaff() {
  staffError.value = validateStaff()
  if (staffError.value) return

  addingStaff.value = true
  try {
    await addStaff(staffName.value, staffUsername.value, staffPassword.value)
    staffName.value = ''
    staffUsername.value = ''
    staffPassword.value = ''
    staffConfirmPassword.value = ''
  } catch (e) {
    staffError.value = e instanceof Error ? e.message : 'Could not add staff. Please try again.'
  } finally {
    addingStaff.value = false
  }
}

// Product form
const productName = ref('')
const productPrice = ref<number | ''>('')
const productError = ref('')

function onAddProduct() {
  productError.value = ''
  const name = productName.value.trim()
  const price = productPrice.value
  if (!name) {
    productError.value = 'Please enter a product name.'
    return
  }
  if (price === '' || !Number.isFinite(price) || price < 0) {
    productError.value = 'Please enter a price of 0 or more.'
    return
  }
  addProduct(name, Math.round(price * 100) / 100)
  productName.value = ''
  productPrice.value = ''
}

const formatPrice = (price: number) => price.toFixed(2)

// First-time setup needs at least one staff member and one product.
const canFinish = computed(() => setup.staff.length > 0 && setup.products.length > 0)

function onFinish() {
  finishSetup()
  router.push({ name: 'dashboard' })
}
</script>

<template>
  <section class="setup">
    <header class="setup-header">
      <h1>Setup</h1>
      <p class="muted">
        {{
          setup.isSetupBefore
            ? 'Manage staff accounts and products. Changes are saved straight away.'
            : 'Add your staff and products to get your shop ready.'
        }}
      </p>
    </header>

    <div class="panels">
      <!-- Staff accounts -->
      <section class="card panel">
        <h2>Staff accounts</h2>
        <form class="add-form" novalidate @submit.prevent="onAddStaff">
          <p v-if="staffError" class="form-error" role="alert">{{ staffError }}</p>
          <div class="field">
            <label for="staff-name">Name</label>
            <input id="staff-name" v-model="staffName" type="text" autocomplete="off" />
          </div>
          <div class="field">
            <label for="staff-username">Username</label>
            <input
              id="staff-username"
              v-model="staffUsername"
              type="text"
              autocomplete="off"
              autocapitalize="none"
              spellcheck="false"
            />
          </div>
          <div class="field">
            <label for="staff-password">Password</label>
            <input
              id="staff-password"
              v-model="staffPassword"
              type="password"
              autocomplete="new-password"
            />
          </div>
          <div class="field">
            <label for="staff-confirm-password">Confirm password</label>
            <input
              id="staff-confirm-password"
              v-model="staffConfirmPassword"
              type="password"
              autocomplete="new-password"
            />
          </div>
          <button type="submit" class="btn btn-outline btn-block" :disabled="addingStaff">
            {{ addingStaff ? 'Adding…' : 'Add staff' }}
          </button>
        </form>

        <ul v-if="setup.staff.length" class="item-list">
          <li v-for="staff in setup.staff" :key="staff.id">
            <span class="item-name">
              {{ staff.name }}
              <span v-if="staff.username" class="item-sub">@{{ staff.username }}</span>
              <span v-else class="item-sub warn">No login — remove and add again</span>
            </span>
            <button
              type="button"
              class="btn btn-link remove"
              :aria-label="`Remove ${staff.name}`"
              @click="removeStaff(staff.id)"
            >
              Remove
            </button>
          </li>
        </ul>
        <p v-else class="muted empty">No staff yet.</p>
      </section>

      <!-- Products -->
      <section class="card panel">
        <h2>Products</h2>
        <form class="add-form" novalidate @submit.prevent="onAddProduct">
          <p v-if="productError" class="form-error" role="alert">{{ productError }}</p>
          <div class="field">
            <label for="product-name">Name</label>
            <input id="product-name" v-model="productName" type="text" autocomplete="off" />
          </div>
          <div class="field">
            <label for="product-price">Price</label>
            <input
              id="product-price"
              v-model.number="productPrice"
              type="number"
              inputmode="decimal"
              min="0"
              step="0.01"
            />
          </div>
          <button type="submit" class="btn btn-outline btn-block">Add product</button>
        </form>

        <ul v-if="setup.products.length" class="item-list">
          <li v-for="product in setup.products" :key="product.id">
            <span class="item-name">{{ product.name }}</span>
            <span class="item-price">{{ formatPrice(product.price) }}</span>
            <button
              type="button"
              class="btn btn-link remove"
              :aria-label="`Remove ${product.name}`"
              @click="removeProduct(product.id)"
            >
              Remove
            </button>
          </li>
        </ul>
        <p v-else class="muted empty">No products yet.</p>
      </section>
    </div>

    <footer v-if="!setup.isSetupBefore" class="finish">
      <p v-if="!canFinish" class="muted">Add at least one staff member and one product to finish.</p>
      <button type="button" class="btn btn-primary" :disabled="!canFinish" @click="onFinish">
        Finish setup
      </button>
    </footer>
  </section>
</template>

<style scoped>
.setup-header {
  margin-bottom: 20px;
}

.muted {
  color: var(--color-muted);
}

.panels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
  align-items: start;
}

.panel {
  max-width: none;
}

.panel h2 {
  font-size: 1.1rem;
  margin-bottom: 16px;
}

.item-list {
  list-style: none;
  margin: 20px 0 0;
  padding: 0;
  border-top: 1px solid var(--color-border);
}

.item-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
}

.item-name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.item-sub {
  display: block;
  font-size: 0.85rem;
  color: var(--color-muted);
}

.item-sub.warn {
  color: #b42318;
}

.item-price {
  font-variant-numeric: tabular-nums;
}

.remove {
  color: #b42318;
}

.remove:hover {
  color: #8a1a12;
}

.empty {
  margin-top: 16px;
}

.finish {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}
</style>
