// Lógica do torneio: funções puras que recebem o estado e devolvem um estado novo.
// O nível muda só pela contagem de mãos. O relógio (tempo de jogo) é apenas estimativa.
// Toda função que depende do horário recebe `now` (ms), para poder ser testada.

import {
  BREAKS,
  DEFAULT_SECONDS_PER_HAND,
  EXPECTED_FINAL_LEVEL,
  FORMATS,
  LEVELS,
  type Break,
  type Format,
  type FormatId,
  type Level,
} from './config'

export type Phase = 'playing' | 'break' | 'finished'

/** Parte do estado que "Desfazer" restaura. O tempo de jogo nunca volta atrás. */
interface GameSnapshot {
  levelIndex: number
  handsInLevel: number
  totalHands: number
  phase: Phase
  activeBreak: number | null
  playersRemaining: number
}

export interface TournamentState extends GameSnapshot {
  version: 1
  formatId: FormatId
  buyIn: number
  startedAt: number
  /** Tempo de jogo acumulado (ms), sem contar intervalos. */
  playMs: number
  /** Início do trecho de jogo em andamento, ou null quando o relógio está parado. */
  segmentStart: number | null
  breakStartedAt: number | null
  /** Minutos a mais dados ao intervalo em andamento (botão "+5 min"), em ms. */
  breakExtraMs: number
  /** Relógio pausado pelo crupiê (fora dos intervalos). A contagem de mãos não muda. */
  paused: boolean
  /** Tempo por mão usado enquanto nenhuma mão foi jogada. */
  fallbackSecondsPerHand: number
  undoStack: GameSnapshot[]
}

export const UNDO_LIMIT = 200

// ---------------------------------------------------------------- criação

export interface NewTournamentOptions {
  formatId: FormatId
  buyIn: number
  now: number
  fallbackSecondsPerHand?: number
}

export function createTournament({
  formatId,
  buyIn,
  now,
  fallbackSecondsPerHand = DEFAULT_SECONDS_PER_HAND,
}: NewTournamentOptions): TournamentState {
  const format = FORMATS[formatId]
  // Buy-in zero é permitido (torneio sem premiação); negativo ou inválido, não.
  if (!(Number.isFinite(buyIn) && buyIn >= 0)) throw new Error('O buy-in não pode ser negativo.')
  if (!(fallbackSecondsPerHand > 0)) throw new Error('O tempo por mão precisa ser maior que zero.')
  return {
    version: 1,
    formatId,
    buyIn,
    levelIndex: format.startLevel - 1,
    handsInLevel: 0,
    totalHands: 0,
    phase: 'playing',
    activeBreak: null,
    playersRemaining: format.players,
    startedAt: now,
    playMs: 0,
    segmentStart: now,
    breakStartedAt: null,
    breakExtraMs: 0,
    paused: false,
    fallbackSecondsPerHand,
    undoStack: [],
  }
}

// ---------------------------------------------------------------- ações

/**
 * Registra uma mão jogada. Ao completar o nível, sobe de nível e, se for o caso, abre o intervalo.
 * Com o relógio pausado, jogar uma mão retoma o relógio (o jogo voltou).
 */
export function nextHand(state: TournamentState, now: number): TournamentState {
  if (state.phase !== 'playing') return state
  const format = getFormat(state)
  const base = state.paused ? { ...startClock(state, now), paused: false } : state
  let next: TournamentState = {
    ...pushUndo(base),
    handsInLevel: state.handsInLevel + 1,
    totalHands: state.totalHands + 1,
  }
  const isLastLevel = state.levelIndex === LEVELS.length - 1
  if (next.handsInLevel >= format.handsPerLevel && !isLastLevel) {
    const completedLevel = LEVELS[state.levelIndex].number
    next = { ...next, levelIndex: state.levelIndex + 1, handsInLevel: 0 }
    const breakIndex = BREAKS.findIndex((b) => b.afterLevel === completedLevel)
    if (breakIndex >= 0) {
      next = {
        ...stopClock(next, now),
        phase: 'break',
        activeBreak: breakIndex,
        breakStartedAt: now,
        breakExtraMs: 0,
      }
    }
  }
  return next
}

/** Encerra o intervalo e volta ao jogo. */
export function endBreak(state: TournamentState, now: number): TournamentState {
  if (state.phase !== 'break') return state
  return {
    ...startClock(state, now),
    phase: 'playing',
    activeBreak: null,
    breakStartedAt: null,
    breakExtraMs: 0,
    paused: false,
  }
}

/**
 * Dá mais tempo ao intervalo em andamento. Se o cronômetro já tinha zerado,
 * os minutos contam a partir de agora.
 */
export function extendBreak(state: TournamentState, minutes: number, now: number): TournamentState {
  const brk = activeBreak(state)
  if (!brk || state.breakStartedAt === null || !(minutes > 0)) return state
  const scheduledEnd = state.breakStartedAt + brk.durationMinutes * 60_000 + state.breakExtraMs
  const overdue = Math.max(0, now - scheduledEnd)
  return { ...state, breakExtraMs: state.breakExtraMs + overdue + minutes * 60_000 }
}

/** Pausa o relógio de estimativa (uma pausa fora dos intervalos). A contagem de mãos não muda. */
export function pauseClock(state: TournamentState, now: number): TournamentState {
  if (state.phase !== 'playing' || state.paused) return state
  return { ...stopClock(state, now), paused: true }
}

export function resumeClock(state: TournamentState, now: number): TournamentState {
  if (!state.paused) return state
  return { ...startClock(state, now), paused: false }
}

/**
 * Onde o torneio está depois de `totalHands` mãos jogadas: nível e mãos jogadas nele.
 * No último nível a contagem continua sem subir.
 */
export function positionForTotalHands(
  formatId: FormatId,
  totalHands: number,
): { levelIndex: number; handsInLevel: number } {
  const format = FORMATS[formatId]
  const start = format.startLevel - 1
  const last = LEVELS.length - 1
  const hands = Math.max(0, Math.floor(totalHands))
  const levelIndex = start + Math.floor(hands / format.handsPerLevel)
  if (levelIndex >= last) return { levelIndex: last, handsInLevel: hands - format.handsPerLevel * (last - start) }
  return { levelIndex, handsInLevel: hands % format.handsPerLevel }
}

/**
 * Corrige a contagem quando o crupiê esqueceu (ou tocou demais) em "Próxima mão".
 * Recalcula nível e mãos a partir do total. Intervalos que ficaram para trás no ajuste
 * contam como já feitos: o ajuste nunca abre um intervalo. Pode ser desfeito.
 */
export function setTotalHands(state: TournamentState, totalHands: number, now: number): TournamentState {
  if (state.phase !== 'playing') return state
  const total = Math.max(0, Math.floor(totalHands))
  if (!Number.isFinite(total) || total === state.totalHands) return state
  const base = state.paused && total > state.totalHands ? { ...startClock(state, now), paused: false } : state
  return { ...pushUndo(base), ...positionForTotalHands(state.formatId, total), totalHands: total }
}

/** Registra uma eliminação. Quando sobra um jogador, o torneio termina. */
export function eliminatePlayer(state: TournamentState, now: number): TournamentState {
  if (state.phase === 'finished' || state.playersRemaining <= 1) return state
  const next: TournamentState = { ...pushUndo(state), playersRemaining: state.playersRemaining - 1 }
  if (next.playersRemaining === 1) return { ...stopClock(next, now), phase: 'finished' }
  return next
}

/** Desfaz a última mão ou eliminação. */
export function undo(state: TournamentState, now: number): TournamentState {
  const previous = state.undoStack[state.undoStack.length - 1]
  if (!previous) return state
  let next: TournamentState = { ...state, ...previous, undoStack: state.undoStack.slice(0, -1) }
  if (previous.phase === 'playing') {
    next = { ...(state.paused ? next : startClock(next, now)), breakStartedAt: null, breakExtraMs: 0 }
  } else {
    next = stopClock(next, now)
    if (previous.phase === 'break') next = { ...next, breakStartedAt: state.breakStartedAt ?? now }
  }
  return next
}

export function canUndo(state: TournamentState): boolean {
  return state.undoStack.length > 0
}

export function setFallbackSecondsPerHand(state: TournamentState, seconds: number): TournamentState {
  if (!(seconds > 0)) return state
  return { ...state, fallbackSecondsPerHand: seconds }
}

// ---------------------------------------------------------------- leitura

export function getFormat(state: TournamentState): Format {
  return FORMATS[state.formatId]
}

export function currentLevel(state: TournamentState): Level {
  return LEVELS[state.levelIndex]
}

/**
 * Número do nível como aparece na tela: conta a partir do nível em que o formato começa.
 * No formato de 6, o 15/30 (nível 2 da tabela) é o nível 1 do torneio.
 */
export function shownLevelNumber(formatId: FormatId, level: Level): number {
  return level.number - FORMATS[formatId].startLevel + 1
}

/** Próximo nível, ou null se o atual é o último da tabela. */
export function nextLevel(state: TournamentState): Level | null {
  return LEVELS[state.levelIndex + 1] ?? null
}

export function isLastLevel(state: TournamentState): boolean {
  return state.levelIndex === LEVELS.length - 1
}

export function activeBreak(state: TournamentState): Break | null {
  return state.activeBreak === null ? null : BREAKS[state.activeBreak]
}

/** Mãos que faltam para o nível acabar, ou null no último nível (não há para onde subir). */
export function handsRemainingInLevel(state: TournamentState): number | null {
  if (isLastLevel(state)) return null
  return Math.max(0, getFormat(state).handsPerLevel - state.handsInLevel)
}

/** Mãos até o fim do nível indicado (inclusive), ou null se ele já passou. */
export function handsUntilEndOfLevel(state: TournamentState, levelNumber: number): number | null {
  const current = currentLevel(state).number
  if (levelNumber < current) return null
  const remaining = handsRemainingInLevel(state)
  if (remaining === null) return null
  return remaining + getFormat(state).handsPerLevel * (levelNumber - current)
}

/** O próximo intervalo que ainda vai acontecer, ou null se não há mais nenhum. */
export function upcomingBreak(state: TournamentState): Break | null {
  if (state.phase === 'break') return null
  const current = currentLevel(state).number
  return BREAKS.find((b) => b.afterLevel >= current) ?? null
}

export function handsUntilNextBreak(state: TournamentState): number | null {
  const brk = upcomingBreak(state)
  return brk ? handsUntilEndOfLevel(state, brk.afterLevel) : null
}

/** Mãos até o fim previsto do torneio (fim do nível 16), ou null se já passou dele. */
export function handsUntilExpectedEnd(state: TournamentState): number | null {
  return handsUntilEndOfLevel(state, EXPECTED_FINAL_LEVEL)
}

export function totalChips(state: TournamentState): number {
  const format = getFormat(state)
  return format.players * format.startingStack
}

export function averageStack(state: TournamentState): number {
  return totalChips(state) / state.playersRemaining
}

export function averageStackInBigBlinds(state: TournamentState): number {
  return averageStack(state) / currentLevel(state).bigBlind
}

// ---------------------------------------------------------------- relógio de estimativa

/** Tempo de jogo (ms), sem contar intervalos. */
export function playElapsedMs(state: TournamentState, now: number): number {
  return state.playMs + (state.segmentStart === null ? 0 : Math.max(0, now - state.segmentStart))
}

/** Tempo médio por mão (ms): média da noite ou, antes da primeira mão, o valor inicial ajustável. */
export function averageMsPerHand(state: TournamentState, now: number): number {
  if (state.totalHands === 0) return state.fallbackSecondsPerHand * 1000
  return playElapsedMs(state, now) / state.totalHands
}

export interface TimeEstimates {
  /** null = não se aplica (último nível, sem mais intervalos, ou já passou do fim previsto). */
  levelEndMs: number | null
  nextBreakMs: number | null
  expectedEndMs: number | null
  playElapsedMs: number
  averageMsPerHand: number
}

export function estimates(state: TournamentState, now: number): TimeEstimates {
  const avg = averageMsPerHand(state, now)
  const toMs = (hands: number | null) => (hands === null ? null : hands * avg)
  return {
    levelEndMs: toMs(handsRemainingInLevel(state)),
    nextBreakMs: toMs(handsUntilNextBreak(state)),
    expectedEndMs: toMs(handsUntilExpectedEnd(state)),
    playElapsedMs: playElapsedMs(state, now),
    averageMsPerHand: avg,
  }
}

/** Tempo que falta no cronômetro do intervalo (ms, nunca negativo), ou null fora do intervalo. */
export function breakRemainingMs(state: TournamentState, now: number): number | null {
  const brk = activeBreak(state)
  if (!brk || state.breakStartedAt === null) return null
  const durationMs = brk.durationMinutes * 60_000 + state.breakExtraMs
  // O relógio da tela pode estar até 1 s atrás do clique que abriu o intervalo: nunca passa da duração.
  return Math.min(durationMs, Math.max(0, durationMs - (now - state.breakStartedAt)))
}

// ---------------------------------------------------------------- premiação

export interface Payout {
  place: number
  percent: number
  /** Valor em reais. */
  amount: number
}

/**
 * Divide o total arrecadado (buy-in × jogadores, sem taxa da casa) pelos percentuais do formato.
 * Os valores são arredondados para baixo em centavos e a sobra vai para o 1º lugar,
 * para a soma bater sempre com o total.
 */
export function computePayouts(buyIn: number, formatId: FormatId): Payout[] {
  const format = FORMATS[formatId]
  const poolCents = Math.round(buyIn * 100) * format.players
  const cents = format.payoutPercents.map((pct) => Math.floor((poolCents * pct) / 100))
  cents[0] += poolCents - cents.reduce((a, b) => a + b, 0)
  return format.payoutPercents.map((percent, i) => ({ place: i + 1, percent, amount: cents[i] / 100 }))
}

export function prizePool(buyIn: number, formatId: FormatId): number {
  return (Math.round(buyIn * 100) * FORMATS[formatId].players) / 100
}

export interface EliminationOutcome {
  /** Posição em que o jogador eliminado termina. */
  place: number
  /** Prêmio dessa posição, ou null se ficou fora da premiação. */
  payout: Payout | null
  /**
   * A eliminação mexe na premiação (bolha ou dentro dos premiados): pedir confirmação.
   * Com buy-in zero não há prêmio em jogo, então nunca pede.
   */
  needsConfirmation: boolean
}

/** Há dinheiro em jogo (buy-in maior que zero). */
export function hasPrizes(state: TournamentState): boolean {
  return prizePool(state.buyIn, state.formatId) > 0
}

/** O que acontece se o próximo jogador for eliminado agora. */
export function nextElimination(state: TournamentState): EliminationOutcome {
  const place = state.playersRemaining
  if (!hasPrizes(state)) return { place, payout: null, needsConfirmation: false }
  const payouts = computePayouts(state.buyIn, state.formatId)
  return {
    place,
    payout: payouts.find((p) => p.place === place) ?? null,
    needsConfirmation: place <= payouts.length + 1,
  }
}

// ---------------------------------------------------------------- internos

function snapshot(state: TournamentState): GameSnapshot {
  const { levelIndex, handsInLevel, totalHands, phase, activeBreak, playersRemaining } = state
  return { levelIndex, handsInLevel, totalHands, phase, activeBreak, playersRemaining }
}

function pushUndo(state: TournamentState): TournamentState {
  return { ...state, undoStack: [...state.undoStack, snapshot(state)].slice(-UNDO_LIMIT) }
}

function stopClock(state: TournamentState, now: number): TournamentState {
  return { ...state, playMs: playElapsedMs(state, now), segmentStart: null }
}

function startClock(state: TournamentState, now: number): TournamentState {
  return state.segmentStart === null ? { ...state, segmentStart: now } : state
}
