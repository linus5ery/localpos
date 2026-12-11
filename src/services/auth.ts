// Admin account + session handling, stored in browser cookies.
//
// NOTE: This is a local-only stand-in until there is a backend. The password is
// never stored in plain text (PBKDF2 hash with a random salt), but anyone with
// access to this browser profile can clear or replace the account. Cookies set
// from JavaScript cannot be HttpOnly, so they are no more tamper-proof than
// localStorage.

const ACCOUNT_KEY = 'localpos.admin'
const SESSION_KEY = 'localpos.session'
const ITERATIONS = 210_000
export const MIN_PASSWORD_LENGTH = 6
// 1 day; the expiry is renewed on each login.
const ACCOUNT_MAX_AGE = 24 * 60 * 60

// Scope cookies to the app's base path so other sites on the same host
// (e.g. other GitHub Pages projects) don't see them.
const COOKIE_PATH = import.meta.env.BASE_URL

function setCookie(name: string, value: string, maxAge?: number): void {
  let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=${COOKIE_PATH}; SameSite=Strict`
  if (maxAge !== undefined) cookie += `; Max-Age=${maxAge}`
  if (location.protocol === 'https:') cookie += '; Secure'
  document.cookie = cookie
}

function getCookie(name: string): string | null {
  const prefix = `${encodeURIComponent(name)}=`
  for (const part of document.cookie.split('; ')) {
    if (part.startsWith(prefix)) return decodeURIComponent(part.slice(prefix.length))
  }
  return null
}

function deleteCookie(name: string): void {
  setCookie(name, '', 0)
}

/** Who the admin is, collected at setup. Accounts made before this have none. */
export interface AdminProfile {
  firstName: string
  lastName: string
  email: string
}

interface StoredAccount extends Partial<AdminProfile> {
  username: string
  salt: string // base64
  hash: string // base64
}

export interface Session {
  role: 'admin' | 'staff'
  username: string
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0))

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS },
    key,
    256,
  )
  return toBase64(new Uint8Array(bits))
}

export interface PasswordHash {
  salt: string // base64
  hash: string // base64
}

/** Hash a new password with a fresh random salt. */
export async function createPasswordHash(password: string): Promise<PasswordHash> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: toBase64(salt), hash: await hashPassword(password, salt) }
}

export async function checkPassword(password: string, stored: PasswordHash): Promise<boolean> {
  return (await hashPassword(password, fromBase64(stored.salt))) === stored.hash
}

function readAccount(): StoredAccount | null {
  let raw = getCookie(ACCOUNT_KEY)
  if (!raw) {
    // One-time move of an account created before cookies were used.
    raw = localStorage.getItem(ACCOUNT_KEY)
    if (!raw) return null
    setCookie(ACCOUNT_KEY, raw, ACCOUNT_MAX_AGE)
    localStorage.removeItem(ACCOUNT_KEY)
  }
  try {
    return JSON.parse(raw) as StoredAccount
  } catch {
    return null
  }
}

export function hasAdminAccount(): boolean {
  return readAccount() !== null
}

export async function createAdminAccount(
  username: string,
  password: string,
  profile: AdminProfile,
): Promise<void> {
  if (hasAdminAccount()) throw new Error('An admin account already exists.')
  const account: StoredAccount = {
    username: username.trim(),
    firstName: profile.firstName.trim(),
    lastName: profile.lastName.trim(),
    email: profile.email.trim(),
    ...(await createPasswordHash(password)),
  }
  setCookie(ACCOUNT_KEY, JSON.stringify(account), ACCOUNT_MAX_AGE)
}

export async function verifyAdmin(username: string, password: string): Promise<boolean> {
  const account = readAccount()
  if (!account || account.username !== username.trim()) return false
  const ok = await checkPassword(password, account)
  // Renew the expiry so an account in regular use never lapses.
  if (ok) setCookie(ACCOUNT_KEY, JSON.stringify(account), ACCOUNT_MAX_AGE)
  return ok
}

// Session cookie (no Max-Age): cleared when the browser is closed.
export function startSession(session: Session): void {
  setCookie(SESSION_KEY, JSON.stringify(session))
}

export function getSession(): Session | null {
  const raw = getCookie(SESSION_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

export function endSession(): void {
  deleteCookie(SESSION_KEY)
}
