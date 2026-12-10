<script setup lang="ts">
// Staff tab of the Setup page. Works on the page's unsaved list: adds and removes
// go to the parent, which saves everything when Save is pressed.
import { ref } from 'vue'
import { MIN_PASSWORD_LENGTH } from '@/services/auth'
import { createStaffAccount, normalizeUsername, type StaffAccount } from '@/services/setup'

const props = defineProps<{ staff: StaffAccount[] }>()
const emit = defineEmits<{ add: [staff: StaffAccount]; remove: [id: string] }>()

const name = ref('')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const adding = ref(false)

const isUsernameTaken = (value: string) =>
  props.staff.some((s) => s.username === normalizeUsername(value))

function validate(): string {
  if (!name.value.trim()) return 'Please enter a staff name.'
  const wanted = username.value.trim()
  if (!wanted) return 'Please enter a username.'
  if (/\s/.test(wanted)) return 'Username cannot contain spaces.'
  if (isUsernameTaken(wanted)) return 'That username is already taken.'
  if (password.value.length < MIN_PASSWORD_LENGTH)
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  if (password.value !== confirmPassword.value) return 'Passwords do not match.'
  return ''
}

async function onAdd() {
  error.value = validate()
  if (error.value) return

  adding.value = true
  try {
    const account = await createStaffAccount(name.value, username.value, password.value)
    // Checked again after the (slow) hashing, in case the list changed meanwhile.
    if (isUsernameTaken(account.username)) {
      error.value = 'That username is already taken.'
      return
    }
    emit('add', account)
    name.value = ''
    username.value = ''
    password.value = ''
    confirmPassword.value = ''
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not add staff. Please try again.'
  } finally {
    adding.value = false
  }
}
</script>

<template>
  <section class="card panel">
    <h2>Staff accounts</h2>
    <form class="add-form" novalidate @submit.prevent="onAdd">
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="field">
        <label for="staff-name">Name</label>
        <input id="staff-name" v-model="name" type="text" autocomplete="off" />
      </div>
      <div class="field">
        <label for="staff-username">Username</label>
        <input
          id="staff-username"
          v-model="username"
          type="text"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
        />
      </div>
      <div class="field">
        <label for="staff-password">Password</label>
        <input id="staff-password" v-model="password" type="password" autocomplete="new-password" />
      </div>
      <div class="field">
        <label for="staff-confirm-password">Confirm password</label>
        <input
          id="staff-confirm-password"
          v-model="confirmPassword"
          type="password"
          autocomplete="new-password"
        />
      </div>
      <button type="submit" class="btn btn-outline btn-block" :disabled="adding">
        {{ adding ? 'Adding…' : 'Add staff' }}
      </button>
    </form>

    <ul v-if="staff.length" class="item-list">
      <li v-for="member in staff" :key="member.id">
        <span class="item-name">
          {{ member.name }}
          <span v-if="member.username" class="item-sub">@{{ member.username }}</span>
          <span v-else class="item-sub warn">No login — remove and add again</span>
        </span>
        <button
          type="button"
          class="btn btn-link remove"
          :aria-label="`Remove ${member.name}`"
          @click="emit('remove', member.id)"
        >
          Remove
        </button>
      </li>
    </ul>
    <p v-else class="muted empty">No staff yet.</p>
  </section>
</template>
