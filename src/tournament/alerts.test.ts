import { describe, expect, it } from 'vitest'
import { alertAfterChange } from './alerts'
import { createTournament, eliminatePlayer, endBreak, nextHand, undo, type TournamentState } from './engine'

const start = () => createTournament({ formatId: 'nine', buyIn: 10, now: 0 })

function playHands(state: TournamentState, count: number) {
  let s = state
  for (let i = 0; i < count; i++) s = nextHand(s, 0)
  return s
}

describe('alertas sonoros', () => {
  it('avisa quando falta 1 mão para acabar o nível', () => {
    const before = playHands(start(), 7)
    expect(alertAfterChange(before, nextHand(before, 0))).toBe('lastHand')
  })

  it('não toca nas mãos comuns', () => {
    const before = playHands(start(), 3)
    expect(alertAfterChange(before, nextHand(before, 0))).toBeNull()
  })

  it('avisa quando o nível muda', () => {
    const before = playHands(start(), 8)
    expect(alertAfterChange(before, nextHand(before, 0))).toBe('levelUp')
  })

  it('avisa o intervalo (no lugar do aviso de nível)', () => {
    const before = playHands(start(), 9 * 6 - 1)
    expect(alertAfterChange(before, nextHand(before, 0))).toBe('break')
  })

  it('o formato de 6 avisa a última mão na 11ª mão do nível', () => {
    let s = createTournament({ formatId: 'six', buyIn: 10, now: 0 })
    s = playHands(s, 10)
    expect(alertAfterChange(s, nextHand(s, 0))).toBe('lastHand')
  })

  it('desfazer, eliminar, voltar do intervalo ou abrir o app não tocam', () => {
    const atLastHand = playHands(start(), 8)
    expect(alertAfterChange(atLastHand, undo(atLastHand, 0))).toBeNull()
    expect(alertAfterChange(atLastHand, eliminatePlayer(atLastHand, 0))).toBeNull()
    const inBreak = playHands(start(), 9 * 6)
    expect(alertAfterChange(inBreak, endBreak(inBreak, 0))).toBeNull()
    expect(alertAfterChange(null, inBreak)).toBeNull()
  })
})
