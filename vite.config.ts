import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(() => ({
  // Two GitHub Pages deploys (see the deploy scripts in package.json):
  //   https://www.localpos.services/        -> base '/' (default)
  //   https://linus5ery.github.io/localpos/ -> BASE_PATH=/localpos/
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    vue(),
    // Self-signed HTTPS so the camera (Staff QR scan) works on other devices.
    // Browsers only allow camera access on https:// or localhost.
    basicSsl(),
    // Makes the app installable ("Install app" instead of "Create shortcut"):
    // generates the web app manifest and a service worker that caches the app.
    VitePWA({
      registerType: 'autoUpdate',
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
