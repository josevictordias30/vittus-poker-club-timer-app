// Gera as imagens das fichas a partir da foto da maleta (design/fichas-vittus.webp).
// Rodar com: npm run chips   (depois: npm run icons, para refazer os ícones do app)
//
// Saídas:
//   public/chips/<valor>.webp  — cada ficha recortada em círculo, fundo transparente
//   public/logo.webp           — a ficha preta (100) sem o número: coroa + VITTUS POKER CLUB
//   public/icon.png            — a logo sobre o fundo escuro, base dos ícones do app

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

/** Ficha de 100 sem o número: o miolo é pintado na cor da ficha e o emblema é recentralizado. */
async function blankChip() {
  const chip = await crop(CHIPS.find((c) => c.value === 100))
  const body = 'rgb(25,25,26)' // cor medida no miolo da ficha preta
  const disc = Buffer.from(
    `<svg width="${D}" height="${D}"><defs><radialGradient id="g"><stop offset="0.93" stop-color="${body}"/>` +
      `<stop offset="1" stop-color="${body}" stop-opacity="0"/></radialGradient></defs>` +
      `<circle cx="${D / 2}" cy="${D / 2}" r="146" fill="url(#g)"/></svg>`,
  )
  const ex = { left: 103, top: 96, width: 230, height: 140 } // coroa + VITTUS + POKER CLUB
  const fade = Buffer.from(
    `<svg width="${ex.width}" height="${ex.height}"><defs><radialGradient id="f" r="60%">` +
      `<stop offset="0.75" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
      `<rect width="100%" height="100%" fill="url(#f)"/></svg>`,
  )
  const emblem = await sharp(chip).extract(ex).ensureAlpha().composite([{ input: fade, blend: 'dest-in' }]).png().toBuffer()
  return sharp(chip)
    .composite([
      { input: disc, left: 0, top: 0 },
      { input: emblem, left: Math.round(D / 2 - ex.width / 2), top: Math.round(D / 2 - ex.height / 2) },
      { input: circleMask(D, R), blend: 'dest-in' },
    ])
    .png()
    .toBuffer()
}

async function logoAndIcon() {
  const blank = await blankChip()
  await sharp(blank).resize(OUT_SIZE, OUT_SIZE).webp({ quality: 90 }).toFile('public/logo.webp')
  // Ícone: ficha com 400 px de diâmetro sobre 512 px de fundo escuro (dentro da zona segura dos ícones "maskable").
  const chip400 = await sharp(blank).resize(400, 400).png().toBuffer()
  await sharp({ create: { width: 512, height: 512, channels: 4, background: '#111112' } })
    .composite([{ input: chip400, left: 56, top: 56 }])
    .png()
    .toFile('public/icon.png')
}

await chipImages()
await logoAndIcon()
console.log('Fichas, logo e base do ícone geradas em public/.')
