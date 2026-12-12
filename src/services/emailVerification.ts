// Verifies the admin's email during account setup with Firebase Authentication.
//
// Setup creates a Firebase email/password user for the admin and Firebase emails them a
// verification link. Once they click it, emailVerified turns true and setup can finish.
// Firebase sends and checks the link itself, so nothing secret lives in the browser.
//
// Needs the Email/Password sign-in provider turned on in the Firebase console
// (Authentication → Sign-in method).

import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import { firebaseApp } from './firebase'

export const auth = getAuth(firebaseApp)

// Firebase itself limits how often verification emails can be sent; this keeps
// the resend button from running into that limit.
export const RESEND_SECONDS = 60

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Checks a typed email address. Returns an error message, or '' when it is fine. */
export function validateEmail(email: string): string {
  if (!email.trim()) return 'Please enter your email address.'
  if (!EMAIL_PATTERN.test(email.trim())) return 'Please enter a valid email address.'
  return ''
}

/** A message for the user, from an error thrown by Firebase Auth. */
export function describeAuthError(error: unknown): string {
  const code = error instanceof FirebaseError ? error.code : ''
  switch (code) {
    case 'auth/email-already-in-use':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'This email is already used by another account. Please use a different email.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/weak-password':
      return 'Firebase needs a stronger password. Go back and choose a longer one.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.'
    case 'auth/network-request-failed':
      return 'No internet connection. Please check your connection and try again.'
    case 'auth/operation-not-allowed':
      return 'Email sign-up is not turned on for this app yet.'
    // The Firebase project refuses Auth requests (Authentication not set up, or the
    // API key is not allowed to use it).
    case 'auth/permission-denied-on-the-service.':
    case 'auth/permission-denied-on-the-service':
      return 'Email verification is not set up for this app yet. Please try again later.'
    default:
      return 'Could not send the verification email. Please try again.'
  }
}

/**
 * Creates the admin's Firebase user and emails them a verification link.
 * If a user with this email and password was already made (setup started earlier
 * and was left), signs in to it instead and sends a new link.
 */
export async function startEmailVerification(email: string, password: string): Promise<User> {
  const address = email.trim()
  let user: User
  try {
    user = (await createUserWithEmailAndPassword(auth, address, password)).user
  } catch (e) {
    if (!(e instanceof FirebaseError) || e.code !== 'auth/email-already-in-use') throw e
    user = (await signInWithEmailAndPassword(auth, address, password)).user
  }
  if (!user.emailVerified) await sendEmailVerification(user)
  return user
}

/** Sends the verification link again to the signed-in user. */
export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('Please enter your email again.')
  await sendEmailVerification(auth.currentUser)
}

/** Asks Firebase whether the link has been clicked yet. */
export async function isEmailVerified(): Promise<boolean> {
  const user = auth.currentUser
  if (!user) return false
  await user.reload()
  return user.emailVerified
}

/**
 * Throws away a user whose email was never verified, e.g. when the admin wants to use a
 * different address, so the old address is free again. Verified users are only signed out.
 */
export async function cancelEmailVerification(): Promise<void> {
  const user = auth.currentUser
  if (!user) return
  if (!user.emailVerified) {
    try {
      await deleteUser(user)
      return
    } catch {
      // Fall through and just sign out.
    }
  }
  await signOut(auth)
}

/** Signs out of Firebase once setup is done; login still uses the local account for now. */
export async function finishEmailVerification(): Promise<void> {
  await signOut(auth)
}
