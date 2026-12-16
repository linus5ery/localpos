import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'

// The app's version comes from package.json. Bump it with `npm version patch`
// (or minor / major), or edit "version" in package.json by hand.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}

// https://vite.dev/config/
export default defineConfig(() => ({
  // Two GitHub Pages deploys (see the deploy scripts in package.json):
  //   https://www.localpos.services/        -> base '/' (default)
  //   https://linus5ery.github.io/localpos/ -> BASE_PATH=/localpos/
  base: process.env.BASE_PATH ?? '/',
  // Available in app code as __APP_VERSION__.
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    vue(),
    // Self-signed HTTPS so the camera (Staff QR scan) works on other devices.
    // Browsers only allow camera access on https:// or localhost.
    basicSsl(),
    // Writes version.json next to index.html, so an open (older) app can show
    // which version is waiting. Not precached, so it is always fetched fresh.
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) })
      },
    },
    // Makes the app installable ("Install app" instead of "Create shortcut"):
    // generates the web app manifest and a service worker that caches the app.
    VitePWA({
      // 'prompt': a new version waits until the user taps Refresh (see
      // UpdatePrompt.vue) instead of reloading the page mid-sale.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.ico', 'favicon.png', 'favicon-96x96.png', 'logo.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'LocalPOS',
        short_name: 'LocalPOS',
        // Relative so they follow `base` ('/localpos/' in builds, '/' in dev).
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#f5f6f8',
        theme_color: '#f5f6f8',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'logo.png', sizes: '512x512', type: 'image/png' },
          { src: 'logo.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // SPA routes (e.g. /localpos/admin) fall back to the cached index.html.
        navigateFallback: 'index.html',
      },
      devOptions: { enabled: true },
    }),
  ],
  server: {
    host: true, // also listen on this machine's network IP
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
