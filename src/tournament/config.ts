// Regras do torneio, conforme o documento "Torneio do Clube — Especificação para o app de blinds".
// Tudo que o app precisa saber sobre a estrutura fica aqui; a lógica em engine.ts só lê estes dados.

export interface Level {
  /** Número do nível como aparece na tabela (1 a 19). */
  number: number
  smallBlind: number
  bigBlind: number
  /** Big Blind Ante: pago só pelo jogador do big blind, no mesmo valor do big blind. */
  ante: number
  /** Níveis 17 a 19 só entram se o torneio precisar. */
  extra: boolean
}

const BLINDS: ReadonlyArray<readonly [number, number]> = [
  [10, 20],
  [15, 30],
  [20, 40],
  [25, 50],
  [30, 60],
  [40, 80],
  [50, 100],
  [60, 120],
  [75, 150],
  [100, 200],
  [150, 300],
  [200, 400],
  [250, 500],
  [300, 600],
  [400, 800],
  [500, 1000],
  [600, 1200],
  [800, 1600],
  [1000, 2000],
]

const FIRST_EXTRA_LEVEL = 17

export const LEVELS: readonly Level[] = BLINDS.map(([smallBlind, bigBlind], i) => ({
  number: i + 1,
  smallBlind,
  bigBlind,
  ante: bigBlind,
  extra: i + 1 >= FIRST_EXTRA_LEVEL,
}))

/** Fichas da maleta: valor e quantidade (500 fichas de cerâmica). */
export const CASE_CHIPS: ReadonlyArray<{ value: number; count: number }> = [
  { value: 5, count: 50 },
  { value: 10, count: 100 },
  { value: 25, count: 50 },
  { value: 50, count: 75 },
  { value: 100, count: 150 },
  { value: 500, count: 75 },
]

export type FormatId = 'nine' | 'six'

export interface Format {
  id: FormatId
  label: string
  players: number
  startingStack: number
  /** Fichas que cada jogador recebe no início (somam o stack inicial). */
  startingChips: ReadonlyArray<{ value: number; count: number }>
  /** Número do nível em que o torneio começa. */
  startLevel: number
  handsPerLevel: number
  /** Percentual de cada posição premiada, do 1º em diante. Soma 100. */
  payoutPercents: readonly number[]
}

export const FORMATS: Readonly<Record<FormatId, Format>> = {
  nine: {
    id: 'nine',
    label: '9 jogadores',
    players: 9,
    startingStack: 2000,
    startingChips: [
      { value: 5, count: 4 },
      { value: 10, count: 8 },
      { value: 25, count: 4 },
      { value: 50, count: 6 },
      { value: 100, count: 5 },
      { value: 500, count: 2 },
    ],
    startLevel: 1,
    handsPerLevel: 9,
    payoutPercents: [50, 30, 20],
  },
  six: {
    id: 'six',
    label: '6 jogadores',
    players: 6,
    startingStack: 3000,
    startingChips: [
      { value: 5, count: 4 },
      { value: 10, count: 8 },
      { value: 25, count: 4 },
      { value: 50, count: 8 },
      { value: 100, count: 9 },
      { value: 500, count: 3 },
    ],
    startLevel: 2,
    handsPerLevel: 12,
    payoutPercents: [65, 35],
  },
}

export const DEFAULT_BUY_IN = 10

export interface ChipExchange {
  /** Quantas fichas do valor que sai. */
  count: number
  value: number
  /** Ficha que se recebe em troca (sempre uma). */
  becomes: number
}

export interface Break {
  /** O intervalo acontece depois deste nível. */
  afterLevel: number
  durationMinutes: number
  /** Valores de ficha que saem do jogo neste intervalo. */
  removedChips: readonly number[]
  exchanges: readonly ChipExchange[]
}

export const BREAKS: readonly Break[] = [
  {
    afterLevel: 6,
    durationMinutes: 10,
    removedChips: [5],
    exchanges: [
      { count: 2, value: 5, becomes: 10 },
      { count: 5, value: 5, becomes: 25 },
    ],
  },
  {
    afterLevel: 10,
    durationMinutes: 10,
    removedChips: [10, 25],
    exchanges: [
      { count: 5, value: 10, becomes: 50 },
      { count: 2, value: 25, becomes: 50 },
      { count: 4, value: 25, becomes: 100 },
    ],
  },
]

/** Passo a passo da corrida de fichas, para o crupiê. */
export const CHIP_RACE_STEPS: readonly string[] = [
  'Cada jogador troca as fichas que saem pela ficha seguinte que continua no jogo.',
  'Se sobrar uma quantia quebrada, cada ficha pequena que sobrou vale uma carta.',
  'As cartas mais altas levam as fichas novas que restarem.',
  'Um jogador nunca é eliminado na corrida de fichas.',
]

/** Tempo médio por mão usado antes da primeira mão da noite (ajustável). */
export const DEFAULT_SECONDS_PER_HAND = 120

/** Nível em que o documento prevê o fim do torneio (heads-up entre os níveis 14 e 16). */
export const EXPECTED_FINAL_LEVEL = 16
