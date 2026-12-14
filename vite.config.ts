import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the build works at https://<user>.github.io/<repo>/ and anywhere else.
export default defineConfig({
  base: './',
  // Older iPhones (iOS 14+) need down-levelled JS; Vite's default targets Safari 16+.
  build: { target: ['es2020', 'safari14', 'chrome87', 'firefox78'] },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'NEURAL ARCADE',
        short_name: 'Neural Arcade',
        description: 'Learn AI concepts and terminology, one neon level at a time.',
        theme_color: '#0b0820',
        background_color: '#0b0820',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
});
