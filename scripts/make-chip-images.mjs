// Gera as imagens das fichas a partir da foto da maleta (design/fichas-vittus.webp).
// Rodar com: npm run chips   (depois: npm run icons, para refazer os ícones do app)
//
// Saídas:
//   public/chips/<valor>.webp  — cada ficha recortada em círculo, fundo transparente
//   public/icon.png            — a logo da ficha de 100 sobre o preto da paleta (#252628), base dos ícones

import sharp from 'sharp'

const SOURCE = 'design/fichas-vittus.webp'

// Centro de cada ficha na foto (1536 × 1024). Fileira de cima: 500, 5, 10. De baixo: 25, 50, 100.
const CHIPS = [
  { value: 500, cx: 294, cy: 258 },
  { value: 5, cx: 763, cy: 258 },
  { value: 10, cx: 1237, cy: 258 },
  { value: 25, cx: 294, cy: 725 },
  { value: 50, cx: 763, cy: 727 },
  { value: 100, cx: 1237, cy: 722 },
]

const D = 436 // lado do recorte
const R = 213 // raio da ficha (corta a sombra e o fundo)
const OUT_SIZE = 256

const circleMask = (size, r) =>
  Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="#fff"/></svg>`)

async function crop({ cx, cy }) {
  return sharp(SOURCE)
    .extract({ left: Math.round(cx - D / 2), top: Math.round(cy - D / 2), width: D, height: D })
    .png()
    .toBuffer()
}

async function chipImages() {
  for (const chip of CHIPS) {
    // O recorte em círculo vem antes da redução (o sharp aplica a redução antes da composição).
    const round = await sharp(await crop(chip))
      .composite([{ input: circleMask(D, R), blend: 'dest-in' }])
      .png()
      .toBuffer()
    await sharp(round)
      .resize(OUT_SIZE, OUT_SIZE)
      .webp({ quality: 88 })
      .toFile(`public/chips/${chip.value}.webp`)
  }
}

/**
 * Logo da ficha de 100 (coroa + VITTUS + POKER CLUB) com fundo transparente.
 * Separa os traços em creme do corpo escuro da ficha pela luminosidade, só dentro do miolo
 * (sem o anel interno e sem o número), e recorta até onde há desenho.
 */
async function chipLogo() {
  const { data } = await sharp(await crop(CHIPS.find((c) => c.value === 100)))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const out = Buffer.alloc(D * D * 4)
  let x0 = D
  let y0 = D
  let x1 = 0
  let y1 = 0
  for (let y = 0; y < D; y++) {
    for (let x = 0; x < D; x++) {
      const i = (y * D + x) * 3
      const o = (y * D + x) * 4
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      // Miolo da ficha: dentro do anel interno (raio ~136) e acima do número (que começa em y ~250).
      const inEmblem = Math.hypot(x - D / 2, y - D / 2) < 128 && y < 244
      // Corpo da ficha (lum ~25) fica transparente; creme (lum > 155) fica opaco; bordas suaves no meio.
      const alpha = inEmblem ? Math.min(1, Math.max(0, (lum - 55) / 100)) : 0
      out.set([r, g, b, Math.round(alpha * 255)], o)
      if (alpha > 0.2) {
        x0 = Math.min(x0, x)
        y0 = Math.min(y0, y)
        x1 = Math.max(x1, x)
        y1 = Math.max(y1, y)
      }
    }
  }
  const pad = 4
  return sharp(out, { raw: { width: D, height: D, channels: 4 } })
    .extract({ left: x0 - pad, top: y0 - pad, width: x1 - x0 + 2 * pad, height: y1 - y0 + 2 * pad })
    .png()
    .toBuffer()
}

async function appIcon() {
  const logo = await chipLogo()
  const { width, height } = await sharp(logo).metadata()
  // 330 px de largura num quadro de 512: cabe no círculo seguro dos ícones "maskable" (raio 205).
  const W = 330
  const H = Math.round((W * height) / width)
  const scaled = await sharp(logo).resize(W, H, { kernel: 'lanczos3' }).png().toBuffer()
  // Fundo: a ficha de 100 da paleta oficial (#252628).
  await sharp({ create: { width: 512, height: 512, channels: 4, background: '#252628' } })
    .composite([{ input: scaled, left: Math.round((512 - W) / 2), top: Math.round((512 - H) / 2) }])
    .png()
    .toFile('public/icon.png')
}

await chipImages()
await appIcon()
console.log('Fichas e base do ícone geradas em public/.')
