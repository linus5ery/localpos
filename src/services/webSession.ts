// Shop web session: a UUID the admin creates, which the staff and customer QR
// codes point at (/session/<uuid>/staff and /session/<uuid>/customer).
// Creating a new session changes the UUID, so QR codes from the old one stop working.
//
// Stored in this browser's localStorage. Until there is a backend, the links only
// work in the browser where the admin created the session.

import { reactive } from 'vue'
import type { Product } from './setup'

const WEB_SESSION_KEY = 'localpos.webSession'
const ORDERS_KEY = 'localpos.orders'

export interface WebSession {
  id: string
  createdAt: string // ISO date
}

interface WebSessionState {
  current: WebSession | null
  /** True once the admin has opened the QR page for the current session's codes. */
  qrSharedBefore: boolean
}

export interface OrderItem {
  productId: string
  name: string
  price: number
  quantity: number
}

export interface Order {
  id: string
  sessionId: string
  items: OrderItem[]
  total: number
  createdAt: string // ISO date
}

function load(): WebSessionState {
  const empty: WebSessionState = { current: null, qrSharedBefore: false }
  const raw = localStorage.getItem(WEB_SESSION_KEY)
  if (!raw) return empty
  try {
    return { ...empty, ...(JSON.parse(raw) as Partial<WebSessionState>) }
  } catch {
    return empty
  }
}

export const webSession = reactive<WebSessionState>(load())

function save(): void {
  localStorage.setItem(WEB_SESSION_KEY, JSON.stringify(webSession))
}

/**
 * Starts a new session with a fresh UUID; QR codes for the old one stop working.
 * The new codes haven't been shared yet, so the Dashboard reminder comes back.
 */
export function startWebSession(): WebSession {
  webSession.current = { id: crypto.randomUUID(), createdAt: new Date().toISOString() }
  webSession.qrSharedBefore = false
  save()
  return webSession.current
}

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

/**
 * Finds a session key in pasted text: the bare UUID, or a whole staff/customer
 * QR link that contains it. Returns null when there is none.
 */
export function parseSessionKey(text: string): string | null {
  return text.match(UUID_PATTERN)?.[0].toLowerCase() ?? null
}

const QR_LINK_PATTERN = new RegExp(`/session/(${UUID_PATTERN.source})/(staff|customer)\\b`, 'i')

/**
 * Reads a scanned QR link (/session/<uuid>/staff or /customer).
 * Returns null when the text is not one of this app's session links.
 */
export function parseSessionQrLink(
  text: string,
): { sessionId: string; kind: 'staff' | 'customer' } | null {
  const match = text.match(QR_LINK_PATTERN)
  if (!match) return null
  return {
    sessionId: match[1]!.toLowerCase(),
    kind: match[2]!.toLowerCase() as 'staff' | 'customer',
  }
}

/**
 * Continues an existing session from its key, so QR codes already shared keep working.
 * Those codes are already out there, so the Dashboard reminder stays hidden.
 */
export function restoreWebSession(id: string): WebSession {
  if (webSession.current?.id !== id) {
    webSession.current = { id, createdAt: new Date().toISOString() }
  }
  webSession.qrSharedBefore = true
  save()
  return webSession.current
}

/** The current session, created on first use. */
export function ensureWebSession(): WebSession {
  return webSession.current ?? startWebSession()
}

export function isActiveWebSession(id: string): boolean {
  return webSession.current?.id === id
}

export function markQrShared(): void {
  if (webSession.qrSharedBefore) return
  webSession.qrSharedBefore = true
  save()
}

function readOrders(): Order[] {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '[]') as Order[]
  } catch {
    return []
  }
}

export function placeOrder(
  sessionId: string,
  lines: { product: Product; quantity: number }[],
): Order {
  if (!isActiveWebSession(sessionId)) throw new Error('This ordering session has ended.')
  const items = lines
    .filter((l) => l.quantity > 0)
    .map((l) => ({
      productId: l.product.id,
      name: l.product.name,
      price: l.product.price,
      quantity: l.quantity,
    }))
  if (!items.length) throw new Error('Please add at least one item.')
  const total = Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100
  const order: Order = {
    id: crypto.randomUUID(),
    sessionId,
    items,
    total,
    createdAt: new Date().toISOString(),
  }
  localStorage.setItem(ORDERS_KEY, JSON.stringify([...readOrders(), order]))
  return order
}
