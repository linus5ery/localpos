<script setup lang="ts">
import { computed, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { saveSetup, setup, type Product, type StaffAccount } from '@/services/setup'
import StaffView from './setup/StaffView.vue'
import ProductView from './setup/ProductView.vue'

const router = useRouter()

type Tab = 'staff' | 'product'
const tabs: { id: Tab; label: string }[] = [
  { id: 'staff', label: 'Staff' },
  { id: 'product', label: 'Product' },
]
const activeTab = ref<Tab>('staff')

// Edits stay on this page (across both tabs) until Save is pressed.
const staff = ref<StaffAccount[]>(setup.staff.map((s) => ({ ...s })))
const products = ref<Product[]>(setup.products.map((p) => ({ ...p })))

const snapshot = () => JSON.stringify([staff.value, products.value])
const savedSnapshot = ref(snapshot())
const isDirty = computed(() => snapshot() !== savedSnapshot.value)

const savedMessage = ref('')

// First-time setup needs at least one staff member and one product.
const missing = computed(() => {
  if (setup.isSetupBefore) return ''
  if (!staff.value.length && !products.value.length) return 'Add at least one staff member and one product.'
  if (!staff.value.length) return 'Add at least one staff member.'
  if (!products.value.length) return 'Add at least one product.'
  return ''
})
const canSave = computed(() => !missing.value && (isDirty.value || !setup.isSetupBefore))

function edited() {
  savedMessage.value = ''
}

function addStaff(account: StaffAccount) {
  staff.value.push(account)
  edited()
}
function removeStaff(id: string) {
  staff.value = staff.value.filter((s) => s.id !== id)
  edited()
}
function addProduct(product: Product) {
  products.value.push(product)
  edited()
}
function removeProduct(id: string) {
  products.value = products.value.filter((p) => p.id !== id)
  edited()
}

function onSave() {
  if (!canSave.value) return
  const firstTime = !setup.isSetupBefore
  saveSetup(staff.value, products.value)
  savedSnapshot.value = snapshot()
  if (firstTime) {
    router.push({ name: 'dashboard' })
  } else {
    savedMessage.value = 'Saved.'
  }
}

onBeforeRouteLeave(() => {
  if (isDirty.value && !confirm('You have unsaved changes. Leave without saving?')) return false
})
</script>

<template>
  <section class="setup">
    <header class="setup-header">
      <h1>Setup</h1>
      <p class="muted">
        {{
          setup.isSetupBefore
            ? 'Manage staff accounts and products, then press Save.'
            : 'Add your staff and products to get your shop ready, then press Save.'
        }}
      </p>
    </header>

    <div class="tabs" role="tablist" aria-label="Setup sections">
      <button
        v-for="tab in tabs"
        :id="`setup-tab-${tab.id}`"
        :key="tab.id"
        type="button"
        role="tab"
        class="tab"
        :class="{ 'is-active': activeTab === tab.id }"
        :aria-selected="activeTab === tab.id"
        :aria-controls="`setup-panel-${tab.id}`"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
        <span class="tab-count">{{ tab.id === 'staff' ? staff.length : products.length }}</span>
      </button>
    </div>

    <!-- v-show keeps both tabs mounted, so half-typed forms survive switching tabs. -->
    <div
      v-show="activeTab === 'staff'"
      id="setup-panel-staff"
      role="tabpanel"
      aria-labelledby="setup-tab-staff"
      class="tab-panel"
    >
      <StaffView :staff="staff" @add="addStaff" @remove="removeStaff" />
    </div>
    <div
      v-show="activeTab === 'product'"
      id="setup-panel-product"
      role="tabpanel"
      aria-labelledby="setup-tab-product"
      class="tab-panel"
    >
      <ProductView :products="products" @add="addProduct" @remove="removeProduct" />
    </div>

    <footer class="save-bar">
      <p v-if="missing" class="muted">{{ missing }}</p>
      <p v-else-if="savedMessage" class="saved" role="status">{{ savedMessage }}</p>
      <p v-else-if="isDirty" class="muted">Unsaved changes</p>
      <button type="button" class="btn btn-primary" :disabled="!canSave" @click="onSave">
        Save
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

.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--color-border);
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  margin-bottom: -1px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  font: inherit;
  font-weight: 500;
  color: var(--color-muted);
  cursor: pointer;
}

.tab:hover {
  color: var(--color-text);
}

.tab.is-active {
  border-bottom-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 600;
}

.tab-count {
  min-width: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--color-border);
  color: var(--color-text);
  font-size: 0.8rem;
  text-align: center;
}

.tab.is-active .tab-count {
  background: #e8efff;
  color: var(--color-primary);
}

.tab-panel {
  max-width: 560px;
}

:deep(.panel) {
  max-width: none;
}

:deep(.panel h2) {
  font-size: 1.1rem;
  margin-bottom: 16px;
}

:deep(.item-list) {
  list-style: none;
  margin: 20px 0 0;
  padding: 0;
  border-top: 1px solid var(--color-border);
}

:deep(.item-list li) {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
}

:deep(.item-name) {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

:deep(.item-sub) {
  display: block;
  font-size: 0.85rem;
  color: var(--color-muted);
}

:deep(.item-sub.warn) {
  color: #b42318;
}

:deep(.item-price) {
  font-variant-numeric: tabular-nums;
}

:deep(.remove) {
  color: #b42318;
}

:deep(.remove:hover) {
  color: #8a1a12;
}

:deep(.muted) {
  color: var(--color-muted);
}

:deep(.empty) {
  margin-top: 16px;
}

/* Stays at the bottom right while the page scrolls. */
.save-bar {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin: 24px -24px -24px;
  padding: 12px 24px;
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

.saved {
  color: #1a7f37;
  font-weight: 500;
}
</style>
