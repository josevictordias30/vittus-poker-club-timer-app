// Decide qual alerta sonoro tocar depois de uma mudança no torneio.
// Só uma mão nova dispara alerta: desfazer, recarregar o app ou encerrar o intervalo ficam em silêncio.

import { handsRemainingInLevel, type TournamentState } from './engine'

export type AlertKind = 'break' | 'levelUp' | 'lastHand' | 'breakOver'

export function alertAfterChange(prev: TournamentState | null, next: TournamentState | null): AlertKind | null {
  if (!prev || !next) return null
  if (next.totalHands <= prev.totalHands) return null
  if (next.phase === 'break') return 'break'
  if (next.levelIndex > prev.levelIndex) return 'levelUp'
  if (handsRemainingInLevel(next) === 1) return 'lastHand'
  return null
}
