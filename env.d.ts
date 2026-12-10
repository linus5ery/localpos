/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Hosted payment page for donations; {amount} is replaced with the US dollar amount. */
  readonly VITE_DONATE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
