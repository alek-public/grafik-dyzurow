import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the build works from any static host path (e.g. GitHub Pages /repo/).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Grafik Dyżurów',
        short_name: 'Grafik',
        description: 'Zaplanuj swoje dyżury i dodaj je do kalendarza.',
        lang: 'pl',
        display: 'standalone',
        start_url: './',
        scope: './',
        theme_color: '#0f766e',
        background_color: '#f8fafc',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        // Generated .ics files are put into this cache by the app and served from a real URL,
        // so Safari on iOS sees a normal text/calendar response and offers "Add All".
        navigateFallbackDenylist: [/\/export\/[^/]+\.ics$/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/export\/[^/]+\.ics$/.test(url.pathname),
            handler: 'CacheOnly',
            options: { cacheName: 'ics-export' },
          },
        ],
      },
    }),
  ],
});
