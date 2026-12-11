// One-time codes for verifying the admin's email during account setup.
//
// NOTE: There is no email service yet, so sendOtp() does not send anything: it returns the
// code and the setup screen shows it. To send real emails later, call the email service
// (EmailJS, a Firebase function, …) from sendOtp() and stop returning the code.

export const OTP_LENGTH = 6
export const OTP_RESEND_SECONDS = 60
// A code stops working after 10 minutes.
const OTP_TTL_MS = 10 * 60 * 1000

interface PendingOtp {
  email: string
  code: string
  expiresAt: number
}

let pending: PendingOtp | null = null

/** A random 6-digit code, from the browser's secure random generator. */
function generateOtp(): string {
  const [value] = crypto.getRandomValues(new Uint32Array(1))
  return String(value! % 10 ** OTP_LENGTH).padStart(OTP_LENGTH, '0')
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Checks a typed email address. Returns an error message, or '' when it is fine. */
export function validateEmail(email: string): string {
  if (!email.trim()) return 'Please enter your email address.'
  if (!EMAIL_PATTERN.test(email.trim())) return 'Please enter a valid email address.'
  return ''
}

/**
 * Makes a new code for this email; any earlier code stops working.
 * Returns the code so the screen can show it, as nothing is emailed yet.
 */
export async function sendOtp(email: string): Promise<string> {
  const code = generateOtp()
  pending = { email: email.trim().toLowerCase(), code, expiresAt: Date.now() + OTP_TTL_MS }
  return code
}

/** Checks a typed code. Returns an error message, or '' when it matches. */
export function verifyOtp(email: string, code: string): string {
  if (!pending || pending.email !== email.trim().toLowerCase())
    return 'Please request a new code.'
  if (Date.now() > pending.expiresAt) return 'This code has expired. Please request a new one.'
  if (code.trim() !== pending.code) return 'Incorrect code. Please try again.'
  pending = null
  return ''
}

/** Forget any code that was sent, e.g. when leaving the setup screen. */
export function clearOtp(): void {
  pending = null
}
