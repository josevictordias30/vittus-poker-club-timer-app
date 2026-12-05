// Gera os ícones do app (favicon, Android, iPhone e ícone "maskable") a partir de public/icon.svg.
// Rodar com: npm run icons

import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    // O ícone já tem o fundo escuro da mesa e a ficha dentro da zona segura: sem margem extra.
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#0b100e' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#0b100e' } },
  },
  images: ['public/icon.svg'],
})
