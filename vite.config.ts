/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Mise à jour automatique : au lancement, le service worker vérifie la présence d'une
      // nouvelle version, la télécharge en arrière-plan et l'active seul (voir src/pwa.ts).
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
      manifest: {
        id: 'lepasseur-deutsch-v3',
        name: 'LE PASSEUR Deutsch',
        short_name: 'Passeur DE',
        description: 'Vocabulaire allemand A1→C2 — Général, Technik, Pflege, Medizin — avec images, exercices variés et révision espacée.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F8FAFC',
        theme_color: '#022358',
        categories: ['education'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Réviser', short_name: 'Réviser', url: '/?go=learn', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Exercice rapide', short_name: 'Rapide', url: '/?go=quick', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'data/*.json'],
        globIgnores: ['data/media-licenses.json', 'data/lexical-register.json'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // Pictogrammes ARASAAC : mis en cache à la première consultation (hors ligne ensuite)
            urlPattern: /^https:\/\/static\.arasaac\.org\/pictograms\//,
            handler: 'CacheFirst',
            options: { cacheName: 'img-arasaac', expiration: { maxEntries: 4000, maxAgeSeconds: 60 * 60 * 24 * 180 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: /^https:\/\/(upload|commons)\.wikimedia\.org\//,
            handler: 'CacheFirst',
            options: { cacheName: 'img-commons', expiration: { maxEntries: 1000, maxAgeSeconds: 60 * 60 * 24 * 180 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
