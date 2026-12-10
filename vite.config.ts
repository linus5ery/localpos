import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages serves the app at https://linus5ery.github.io/localpos/
  // (`npm run dev` stays at the site root).
  base: command === 'build' || isPreview ? '/localpos/' : '/',
  plugins: [
    vue(),
    // Self-signed HTTPS so the camera (Staff QR scan) works on other devices.
    // Browsers only allow camera access on https:// or localhost.
    basicSsl(),
    // Makes the app installable ("Install app" instead of "Create shortcut"):
    // generates the web app manifest and a service worker that caches the app.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'logo.svg', 'apple-touch-icon.png'],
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
