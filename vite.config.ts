import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import basicSsl from '@vitejs/plugin-basic-ssl'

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
