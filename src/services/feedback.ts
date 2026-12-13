// Feedback from the Welcome page, emailed by the "Trigger Email from Firestore" extension.
//
// The form adds a document to the `mail` collection; the extension sees it and sends it as
// an email through the SMTP server set up in the extension. LocalPOS has no backend of its
// own, so nothing here sends email directly.
//
// The recipient is not in this code: the document names the recipient by id (`toUids`) and
// the extension looks up its address in `mailRecipients/{id}.email`, which no browser can
// read. firestore.rules only lets the browser create a mail document addressed to that one
// recipient, so the form can't be used to email anyone else.
//
// Setup (Firebase console):
//   1. Blaze plan, and a Firestore database.
//   2. Install "Trigger Email from Firestore" with: email documents collection `mail`,
//      users collection `mailRecipients`, plus your SMTP connection and FROM address.
//   3. Add the document mailRecipients/feedback-inbox with the field email: <your address>.
//   4. Deploy firestore.rules.

import { firebaseApp } from './firebase'

export const FEEDBACK_TOPICS = [
  'Product experience',
  'Bug report',
  'Improvement',
  'Feature wishlist',
  'Others',
] as const

export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number]

/** The topic that lets the user type their own. */
export const OTHER_TOPIC: FeedbackTopic = 'Others'

// Keep these in step with firestore.rules.
const RECIPIENT_ID = 'feedback-inbox'
export const MAX_NAME_LENGTH = 50
export const MAX_TOPIC_LENGTH = 60
export const MAX_DESCRIPTION_LENGTH = 2000
const MIN_DESCRIPTION_LENGTH = 10
const MAX_EMAIL_LENGTH = 254

// Firestore keeps a write waiting while offline; give up waiting after this long.
const SEND_TIMEOUT_MS = 20_000

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface FeedbackInput {
  topic: FeedbackTopic
  /** The user's own topic, used when topic is Others. */
  customTopic: string
  firstName: string
  lastName: string
  /** Optional: where a reply can go. */
  email: string
  description: string
}

/** Field name → error message, for every field that needs fixing. Empty when all is fine. */
export type FeedbackErrors = Partial<Record<keyof FeedbackInput, string>>

/** Collapses runs of whitespace, including line breaks, to single spaces. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function validateFeedback(input: FeedbackInput): FeedbackErrors {
  const errors: FeedbackErrors = {}

  if (input.topic === OTHER_TOPIC) {
    const custom = oneLine(input.customTopic)
    if (!custom) errors.customTopic = 'Please type your topic.'
    else if (custom.length > MAX_TOPIC_LENGTH)
      errors.customTopic = `Please keep the topic under ${MAX_TOPIC_LENGTH} characters.`
  }

  for (const [field, label] of [
    ['firstName', 'first name'],
    ['lastName', 'last name'],
  ] as const) {
    const value = oneLine(input[field])
    if (!value) errors[field] = `Please enter your ${label}.`
    else if (value.length > MAX_NAME_LENGTH)
      errors[field] = `Please keep your ${label} under ${MAX_NAME_LENGTH} characters.`
  }

  const email = input.email.trim()
  if (email && (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)))
    errors.email = 'Please enter a valid email address, or leave it empty.'

  const description = input.description.trim()
  if (!description) errors.description = 'Please describe your feedback.'
  else if (description.length < MIN_DESCRIPTION_LENGTH)
    errors.description = 'Please tell us a little more.'
  else if (description.length > MAX_DESCRIPTION_LENGTH)
    errors.description = `Please keep it under ${MAX_DESCRIPTION_LENGTH} characters.`

  return errors
}

/** A message for the user, from an error thrown while sending. */
export function describeFeedbackError(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code
  if (error instanceof Error && error.message === 'timeout')
    return 'Sending is taking too long. Please check your connection and try again.'
  if (code === 'permission-denied')
    return 'Feedback can’t be sent right now. Please try again later.'
  if (code === 'unavailable')
    return 'No internet connection. Please check your connection and try again.'
  return 'Could not send your feedback. Please try again.'
}

/** Queues the feedback email. Validate with validateFeedback first. */
export async function sendFeedback(input: FeedbackInput): Promise<void> {
  if (!navigator.onLine) {
    throw Object.assign(new Error('offline'), { code: 'unavailable' })
  }

  const topic = input.topic === OTHER_TOPIC ? oneLine(input.customTopic) : input.topic
  const name = `${oneLine(input.firstName)} ${oneLine(input.lastName)}`
  const email = input.email.trim()

  const text = [
    `Topic: ${topic}`,
    `From: ${name}`,
    `Email: ${email || '(not given)'}`,
    '',
    input.description.trim(),
  ].join('\n')

  // Loaded only when someone sends feedback, so the Welcome page stays light.
  const { addDoc, collection, getFirestore, serverTimestamp } = await import('firebase/firestore')
  const db = getFirestore(firebaseApp)

  const write = addDoc(collection(db, 'mail'), {
    toUids: [RECIPIENT_ID],
    ...(email ? { replyTo: email } : {}),
    message: {
      subject: `LocalPOS feedback: ${topic}`,
      // Plain text only, so nothing the user types is treated as HTML.
      text,
    },
    createdAt: serverTimestamp(),
  })

  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), SEND_TIMEOUT_MS)
  })
  try {
    await Promise.race([write, timeout])
  } finally {
    clearTimeout(timer)
  }
}
