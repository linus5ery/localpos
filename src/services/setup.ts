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

export const normalizeUsername = (username: string) => username.trim().toLowerCase()

/** Builds a staff account (password hashed). Not saved until saveSetup(). */
export async function createStaffAccount(
  name: string,
  username: string,
  password: string,
): Promise<StaffAccount> {
  return {
    id: newId(),
    name: name.trim(),
    username: normalizeUsername(username),
    ...(await createPasswordHash(password)),
  }
}

/** Builds a product, price rounded to cents. Not saved until saveSetup(). */
export function createProduct(name: string, price: number): Product {
  return { id: newId(), name: name.trim(), price: Math.round(price * 100) / 100 }
}

/** Returns the staff account if the username and password match. */
export async function verifyStaff(username: string, password: string): Promise<StaffAccount | null> {
  const wanted = normalizeUsername(username)
  const staff = setup.staff.find((s) => s.username === wanted)
  if (!staff?.hash || !(await checkPassword(password, staff))) return null
  return staff
}

/** Saves the staff and products edited on the Setup page, and marks setup as done. */
export function saveSetup(staff: StaffAccount[], products: Product[]): void {
  setup.staff = staff.map((s) => ({ ...s }))
  setup.products = products.map((p) => ({ ...p }))
  setup.isSetupBefore = true
  save()
}
