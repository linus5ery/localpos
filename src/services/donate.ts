// Donations, paid on a hosted payment page: LocalPOS has no backend to take payments itself.
//
// Set VITE_DONATE_URL (in .env) to the payment page. Put {amount} where the US dollar
// amount goes, or {cents} for the amount in cents, for example:
//   VITE_DONATE_URL=https://donate.stripe.com/xxxx?prefilled_amount={cents}
//   VITE_DONATE_URL=https://www.paypal.com/paypalme/yourname/{amount}USD
//   VITE_DONATE_URL=https://www.paypal.com/donate?business=you@example.com&currency_code=USD&amount={amount}
// A link without {amount} (e.g. a Stripe "customer chooses what to pay" link) opens as is,
// and the donor enters the amount again there.

import { reactive } from 'vue'

const DISMISSED_KEY = 'localpos.donateDismissed'

export const DONATE_PRESETS = [1, 2, 3, 5, 10, 20] as const
export const MIN_DONATION = 1
export const MAX_DONATION = 10_000

const donateUrlTemplate = import.meta.env.VITE_DONATE_URL?.trim() ?? ''

/** Whether a payment page has been configured. */
export const isDonateConfigured = donateUrlTemplate !== ''

/** Shared, reactive: the dashboard box hides as soon as it is closed. */
export const donate = reactive({
  dismissed: localStorage.getItem(DISMISSED_KEY) === 'true',
})

export function dismissDonateBox(): void {
  donate.dismissed = true
  localStorage.setItem(DISMISSED_KEY, 'true')
}

/** Checks a typed US dollar amount. Returns an error message, or '' when it is fine. */
export function validateDonationAmount(text: string): string {
  const value = text.trim().replace(/^\$/, '')
  if (!value) return 'Please choose or enter an amount.'
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return 'Please enter a dollar amount, like 5 or 7.50.'
  const amount = Number(value)
  if (amount < MIN_DONATION) return `The smallest donation is $${MIN_DONATION}.`
  if (amount > MAX_DONATION) return `The largest donation is $${MAX_DONATION.toLocaleString('en-US')}.`
  return ''
}

/** The payment page URL for this amount, or null when no payment page is configured. */
export function donateUrl(amount: number): string | null {
  if (!isDonateConfigured) return null
  // Whole dollars as "5", cents as "7.50".
  const formatted = Number.isInteger(amount) ? String(amount) : amount.toFixed(2)
  // Stripe's prefilled_amount wants the smallest currency unit: $20 → 2000.
  const cents = String(Math.round(amount * 100))
  return donateUrlTemplate
    .replaceAll('{amount}', encodeURIComponent(formatted))
    .replaceAll('{cents}', cents)
}
