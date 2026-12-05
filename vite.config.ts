import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Caminhos relativos: o app funciona hospedado na raiz de um domínio ou numa subpasta.
  base: './',
  plugins: [
    react(),
    VitePWA({
      // Versão nova não recarrega sozinha no meio do torneio: o app avisa e o usuário escolhe.
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'logo.webp', 'chips/*.webp'],
      manifest: {
        name: 'Vittus Poker Club · Blinds',
        short_name: 'Vittus Blinds',
        description: 'Contador de mãos e estrutura de blinds dos torneios do Vittus Poker Club.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0e0e0f',
        theme_color: '#0e0e0f',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Guarda tudo o que o app usa: depois da primeira abertura, funciona sem internet.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,webmanifest}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
