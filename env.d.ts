/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Hosted payment page for donations; {amount} becomes the US dollar amount, {cents} the amount in cents. */
  readonly VITE_DONATE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
