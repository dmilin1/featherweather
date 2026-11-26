/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Served from https://dmilin1.github.io/featherweather/
const base = '/featherweather/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'geese/*.webp'],
      manifest: {
        name: 'FeatherWeather',
        short_name: 'FeatherWeather',
        description: 'What to wear for the hours you’re out.',
        theme_color: '#86a670',
        background_color: '#86a670',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,webp}'],
        // the browser only ever needs the Latin font files for English text
        globIgnores: ['**/*cyrillic*', '**/*vietnamese*', '**/*latin-ext*'],
      },
    }),
  ],
  test: {
    environment: 'node',
  },
})
