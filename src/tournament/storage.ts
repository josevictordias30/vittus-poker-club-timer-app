// Guarda só o torneio em andamento, no próprio aparelho, para continuar se o app fechar.
// Não há histórico: o dado é apagado quando o torneio termina ou é encerrado.

import { BREAKS, FORMATS, LEVELS } from './config'
import type { TournamentState } from './engine'

export const STORAGE_KEY = 'vittus-poker-club:torneio'

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function saveTournament(state: TournamentState, store: KeyValueStore = localStorage): void {
  store.setItem(STORAGE_KEY, JSON.stringify(state))
}

/** Devolve o torneio salvo, ou null se não houver um válido (dado corrompido é descartado). */
export function loadTournament(store: KeyValueStore = localStorage): TournamentState | null {
  const raw = store.getItem(STORAGE_KEY)
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isTournamentState(parsed)) return parsed
  } catch {
    // JSON inválido: tratado como "sem torneio salvo" logo abaixo.
  }
  store.removeItem(STORAGE_KEY)
  return null
}

export function clearTournament(store: KeyValueStore = localStorage): void {
  store.removeItem(STORAGE_KEY)
}

function isInt(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max
}

function isTournamentState(value: unknown): value is TournamentState {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Record<string, unknown>
  if (s.version !== 1) return false
  if (s.formatId !== 'nine' && s.formatId !== 'six') return false
  const format = FORMATS[s.formatId]
  return (
    typeof s.buyIn === 'number' &&
    s.buyIn > 0 &&
    isInt(s.levelIndex, 0, LEVELS.length - 1) &&
    isInt(s.handsInLevel, 0) &&
    isInt(s.totalHands, 0) &&
    (s.phase === 'playing' || s.phase === 'break' || s.phase === 'finished') &&
    (s.activeBreak === null || isInt(s.activeBreak, 0, BREAKS.length - 1)) &&
    isInt(s.playersRemaining, 1, format.players) &&
    typeof s.startedAt === 'number' &&
    typeof s.playMs === 'number' &&
    (s.segmentStart === null || typeof s.segmentStart === 'number') &&
    (s.breakStartedAt === null || typeof s.breakStartedAt === 'number') &&
    typeof s.fallbackSecondsPerHand === 'number' &&
    s.fallbackSecondsPerHand > 0 &&
    Array.isArray(s.undoStack)
  )
}
