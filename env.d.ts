/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/vue" />

interface ImportMetaEnv {
  /** Hosted payment page for donations; {amount} becomes the US dollar amount, {cents} the amount in cents. */
  readonly VITE_DONATE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** The app's version from package.json, injected by vite.config. */
declare const __APP_VERSION__: string
