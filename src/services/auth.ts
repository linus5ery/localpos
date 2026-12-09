// Admin account + session handling, stored in the browser.
//
// NOTE: This is a local-only stand-in until there is a backend. The password is
// never stored in plain text (PBKDF2 hash with a random salt), but anyone with
// access to this browser profile can clear or replace the account.

const ACCOUNT_KEY = 'localpos.admin'
const SESSION_KEY = 'localpos.session'
const ITERATIONS = 210_000

interface StoredAccount {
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

function readAccount(): StoredAccount | null {
  const raw = localStorage.getItem(ACCOUNT_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredAccount
  } catch {
    return null
  }
}

export function hasAdminAccount(): boolean {
  return readAccount() !== null
}

export async function createAdminAccount(username: string, password: string): Promise<void> {
  if (hasAdminAccount()) throw new Error('An admin account already exists.')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const account: StoredAccount = {
    username: username.trim(),
    salt: toBase64(salt),
    hash: await hashPassword(password, salt),
  }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
}

export async function verifyAdmin(username: string, password: string): Promise<boolean> {
  const account = readAccount()
  if (!account || account.username !== username.trim()) return false
  return (await hashPassword(password, fromBase64(account.salt))) === account.hash
}

export function startSession(session: Session): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function getSession(): Session | null {
  const raw = sessionStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

export function endSession(): void {
  sessionStorage.removeItem(SESSION_KEY)
}
