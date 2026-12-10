import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  build: mode === 'e2e' ? { outDir: 'dist-e2e' } : {},
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      '@bank': path.resolve(
        import.meta.dirname,
        mode === 'e2e' ? './e2e/fixtures/data' : './data',
      ),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Simulados Nutri',
        short_name: 'Simulados',
        lang: 'pt-BR',
        theme_color: '#16a34a',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,jpg,json,woff2}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
}))
