// Shop setup (staff accounts + products), stored in this browser's localStorage.
//
// localStorage rather than cookies: a product list quickly outgrows the ~4 KB a
// cookie can hold. Like auth, this is a local-only stand-in until there is a backend.

import { reactive } from 'vue'
import { checkPassword, createPasswordHash, type PasswordHash } from './auth'

const SETUP_KEY = 'localpos.setup'

export interface StaffAccount extends PasswordHash {
  id: string // goes into the staff member's login QR code
  name: string
  username: string // stored lowercase; usernames are case-insensitive
}

export interface Product {
  id: string
  name: string
  price: number
}

interface SetupData {
  /** True once the admin has finished the first-time setup. */
  isSetupBefore: boolean
  staff: StaffAccount[]
  products: Product[]
}

function load(): SetupData {
  const empty: SetupData = { isSetupBefore: false, staff: [], products: [] }
  const raw = localStorage.getItem(SETUP_KEY)
  if (!raw) return empty
  try {
    return { ...empty, ...(JSON.parse(raw) as Partial<SetupData>) }
  } catch {
    return empty
  }
}

/** Shared, reactive setup state: pages update as soon as it changes. */
export const setup = reactive<SetupData>(load())

function save(): void {
  localStorage.setItem(SETUP_KEY, JSON.stringify(setup))
}

const newId = () => crypto.randomUUID()

const normalizeUsername = (username: string) => username.trim().toLowerCase()

export function isStaffUsernameTaken(username: string): boolean {
  const wanted = normalizeUsername(username)
  return setup.staff.some((s) => s.username === wanted)
}

export async function addStaff(name: string, username: string, password: string): Promise<void> {
  const passwordHash = await createPasswordHash(password)
  // Checked after the (slow) hashing so two quick submits can't both get through.
  if (isStaffUsernameTaken(username)) throw new Error('That username is already taken.')
  setup.staff.push({
    id: newId(),
    name: name.trim(),
    username: normalizeUsername(username),
    ...passwordHash,
  })
  save()
}

/** Returns the staff account if the username and password match. */
export async function verifyStaff(username: string, password: string): Promise<StaffAccount | null> {
  const wanted = normalizeUsername(username)
  const staff = setup.staff.find((s) => s.username === wanted)
  if (!staff?.hash || !(await checkPassword(password, staff))) return null
  return staff
}

export function removeStaff(id: string): void {
  setup.staff = setup.staff.filter((s) => s.id !== id)
  save()
}

export function addProduct(name: string, price: number): void {
  setup.products.push({ id: newId(), name: name.trim(), price })
  save()
}

export function removeProduct(id: string): void {
  setup.products = setup.products.filter((p) => p.id !== id)
  save()
}

export function finishSetup(): void {
  setup.isSetupBefore = true
  save()
}
