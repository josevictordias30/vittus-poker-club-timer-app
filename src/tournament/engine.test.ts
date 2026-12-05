import { describe, expect, it } from 'vitest'
import { BREAKS, CASE_CHIPS, FORMATS, LEVELS, type FormatId } from './config'
import {
  averageMsPerHand,
  averageStackInBigBlinds,
  breakRemainingMs,
  canUndo,
  computePayouts,
  createTournament,
  currentLevel,
  eliminatePlayer,
  endBreak,
  extendBreak,
  estimates,
  handsRemainingInLevel,
  handsUntilExpectedEnd,
  handsUntilNextBreak,
  nextHand,
  nextElimination,
  nextLevel,
  pauseClock,
  positionForTotalHands,
  playElapsedMs,
  prizePool,
  resumeClock,
  setTotalHands,
  totalChips,
  undo,
  type TournamentState,
} from './engine'

const T0 = 1_000_000

function start(formatId: FormatId = 'nine', buyIn = 10) {
  return createTournament({ formatId, buyIn, now: T0 })
}

/** Joga `count` mãos, encerrando os intervalos na hora. */
function play(state: TournamentState, count: number) {
  let s = state
  for (let i = 0; i < count; i++) {
    s = nextHand(s, T0)
    if (s.phase === 'break') s = endBreak(s, T0)
  }
  return s
}

describe('estrutura do documento', () => {
  it('tem 19 níveis, ante igual ao big blind e extras do 17 ao 19', () => {
    expect(LEVELS).toHaveLength(19)
    for (const level of LEVELS) {
      expect(level.ante).toBe(level.bigBlind)
      expect(level.smallBlind * 2).toBe(level.bigBlind)
    }
    expect(LEVELS.filter((l) => l.extra).map((l) => l.number)).toEqual([17, 18, 19])
  })

  it('os dois formatos começam com 100 BB e põem 18.000 fichas em jogo', () => {
    for (const format of Object.values(FORMATS)) {
      const startBB = LEVELS[format.startLevel - 1].bigBlind
      expect(format.startingStack / startBB).toBe(100)
      expect(format.players * format.startingStack).toBe(18_000)
    }
  })

  it('depois de cada intervalo, os blinds usam só as fichas que ficaram', () => {
    for (const level of LEVELS) {
      if (level.number > 10) expect(level.smallBlind % 50).toBe(0)
      else if (level.number > 6) expect(level.smallBlind % 5 === 0 && level.smallBlind >= 10).toBe(true)
    }
  })

  it('as fichas de cada jogador somam o stack e cabem na maleta', () => {
    for (const format of Object.values(FORMATS)) {
      const total = format.startingChips.reduce((sum, c) => sum + c.value * c.count, 0)
      expect(total).toBe(format.startingStack)
      for (const { value, count } of format.startingChips) {
        const inCase = CASE_CHIPS.find((c) => c.value === value)!.count
        expect(count * format.players).toBeLessThanOrEqual(inCase)
      }
    }
    // Totais "na mesa" do documento.
    expect(FORMATS.nine.startingChips.map((c) => c.count * 9)).toEqual([36, 72, 36, 54, 45, 18])
    expect(FORMATS.six.startingChips.map((c) => c.count * 6)).toEqual([24, 48, 24, 48, 54, 18])
  })

  it('cada troca de fichas mantém o valor', () => {
    for (const brk of BREAKS) {
      for (const ex of brk.exchanges) expect(ex.count * ex.value).toBe(ex.becomes)
    }
  })
})

describe('início do torneio', () => {
  it('9 jogadores começa no nível 1 (10/20) com 9 mãos por nível', () => {
    const s = start('nine')
    expect(currentLevel(s)).toMatchObject({ number: 1, smallBlind: 10, bigBlind: 20 })
    expect(handsRemainingInLevel(s)).toBe(9)
    expect(s.playersRemaining).toBe(9)
    expect(s.phase).toBe('playing')
  })

  it('6 jogadores começa no nível 2 (15/30) com 12 mãos por nível', () => {
    const s = start('six')
    expect(currentLevel(s)).toMatchObject({ number: 2, smallBlind: 15, bigBlind: 30 })
    expect(handsRemainingInLevel(s)).toBe(12)
    expect(nextLevel(s)?.number).toBe(3)
  })

  it('recusa buy-in negativo ou inválido', () => {
    expect(() => createTournament({ formatId: 'nine', buyIn: -1, now: T0 })).toThrow()
    expect(() => createTournament({ formatId: 'nine', buyIn: Number.NaN, now: T0 })).toThrow()
  })

  it('aceita buy-in zero: sem premiação e sem confirmação nas eliminações', () => {
    let s = createTournament({ formatId: 'nine', buyIn: 0, now: T0 })
    expect(prizePool(0, 'nine')).toBe(0)
    expect(computePayouts(0, 'nine').map((p) => p.amount)).toEqual([0, 0, 0])
    for (let i = 0; i < 7; i++) {
      expect(nextElimination(s).needsConfirmation).toBe(false)
      s = eliminatePlayer(s, T0)
    }
    expect(s.playersRemaining).toBe(2)
  })
})

describe('contador de mãos', () => {
  it('sobe de nível quando a contagem chega ao limite', () => {
    let s = play(start('nine'), 8)
    expect(currentLevel(s).number).toBe(1)
    expect(handsRemainingInLevel(s)).toBe(1)
    s = nextHand(s, T0)
    expect(currentLevel(s).number).toBe(2)
    expect(handsRemainingInLevel(s)).toBe(9)
    expect(s.totalHands).toBe(9)
  })

  it('abre o 1º intervalo depois do nível 6 e o 2º depois do nível 10', () => {
    let s = play(start('nine'), 9 * 6 - 1)
    expect(currentLevel(s).number).toBe(6)
    s = nextHand(s, T0)
    expect(s.phase).toBe('break')
    expect(s.activeBreak).toBe(0)
    expect(currentLevel(s).number).toBe(7)
    // Durante o intervalo o botão de mão não faz nada.
    expect(nextHand(s, T0)).toBe(s)

    s = endBreak(s, T0)
    s = play(s, 9 * 4 - 1)
    expect(currentLevel(s).number).toBe(10)
    s = nextHand(s, T0)
    expect(s.phase).toBe('break')
    expect(s.activeBreak).toBe(1)
  })

  it('o formato de 6 também para no intervalo depois do nível 6', () => {
    let s = start('six')
    const handsToBreak = handsUntilNextBreak(s)
    expect(handsToBreak).toBe(12 * 5) // níveis 2 a 6
    for (let i = 0; i < handsToBreak!; i++) s = nextHand(s, T0)
    expect(s.phase).toBe('break')
    expect(s.activeBreak).toBe(0)
  })

  it('no último nível continua contando mãos sem subir', () => {
    let s = play(start('nine'), 9 * 18)
    expect(currentLevel(s).number).toBe(19)
    expect(nextLevel(s)).toBeNull()
    expect(handsRemainingInLevel(s)).toBeNull()
    s = play(s, 30)
    expect(currentLevel(s).number).toBe(19)
    expect(s.handsInLevel).toBe(30)
  })
})

describe('desfazer', () => {
  it('desfaz a última mão, inclusive a que mudou o nível', () => {
    let s = play(start('nine'), 9)
    expect(currentLevel(s).number).toBe(2)
    s = undo(s, T0)
    expect(currentLevel(s).number).toBe(1)
    expect(s.handsInLevel).toBe(8)
    expect(s.totalHands).toBe(8)
  })

  it('desfaz a mão que abriu o intervalo e volta ao jogo', () => {
    let s = play(start('nine'), 9 * 6 - 1)
    s = nextHand(s, T0 + 5000)
    expect(s.phase).toBe('break')
    s = undo(s, T0 + 6000)
    expect(s.phase).toBe('playing')
    expect(s.activeBreak).toBeNull()
    expect(s.breakStartedAt).toBeNull()
    expect(currentLevel(s).number).toBe(6)
  })

  it('desfaz uma eliminação, inclusive a que encerrou o torneio', () => {
    let s = start('six')
    for (let i = 0; i < 5; i++) s = eliminatePlayer(s, T0)
    expect(s.phase).toBe('finished')
    expect(s.playersRemaining).toBe(1)
    s = undo(s, T0)
    expect(s.phase).toBe('playing')
    expect(s.playersRemaining).toBe(2)
  })

  it('sem nada para desfazer, não muda o estado', () => {
    const s = start()
    expect(canUndo(s)).toBe(false)
    expect(undo(s, T0)).toBe(s)
  })
})

describe('jogadores', () => {
  it('mostra o stack médio em big blinds', () => {
    let s = start('nine')
    expect(totalChips(s)).toBe(18_000)
    expect(averageStackInBigBlinds(s)).toBe(100)
    s = eliminatePlayer(s, T0)
    s = eliminatePlayer(s, T0)
    s = eliminatePlayer(s, T0)
    expect(averageStackInBigBlinds(s)).toBe(150) // 3.000 / 20
  })

  it('não elimina depois que o torneio acabou', () => {
    let s = start('six')
    for (let i = 0; i < 10; i++) s = eliminatePlayer(s, T0)
    expect(s.playersRemaining).toBe(1)
    expect(s.undoStack).toHaveLength(5)
  })
})

describe('relógio de estimativa', () => {
  it('usa o valor inicial antes da primeira mão', () => {
    const s = createTournament({ formatId: 'nine', buyIn: 10, now: T0, fallbackSecondsPerHand: 90 })
    expect(averageMsPerHand(s, T0 + 999_999)).toBe(90_000)
    expect(estimates(s, T0).levelEndMs).toBe(9 * 90_000)
  })

  it('calcula a média com as mãos da noite e não conta o tempo de intervalo', () => {
    // 54 mãos de 2 minutos até o 1º intervalo.
    let s = start('nine')
    let now = T0
    for (let i = 0; i < 54; i++) s = nextHand(s, (now += 120_000))
    expect(s.phase).toBe('break')
    expect(breakRemainingMs(s, now + 4 * 60_000)).toBe(6 * 60_000)
    expect(breakRemainingMs(s, now + 60 * 60_000)).toBe(0)
    expect(breakRemainingMs(s, now - 800)).toBe(10 * 60_000) // relógio da tela um pouco atrasado

    now += 10 * 60_000 // intervalo de 10 minutos
    s = endBreak(s, now)
    expect(playElapsedMs(s, now)).toBe(54 * 120_000)
    expect(averageMsPerHand(s, now)).toBe(120_000)

    const e = estimates(s, now)
    expect(e.levelEndMs).toBe(9 * 120_000)
    expect(e.nextBreakMs).toBe(9 * 4 * 120_000) // níveis 7 a 10
    expect(e.expectedEndMs).toBe(9 * 10 * 120_000) // níveis 7 a 16
  })

  it('depois do nível 16 e sem mais intervalos, as estimativas ficam vazias', () => {
    const s = play(start('nine'), 9 * 16)
    expect(currentLevel(s).number).toBe(17)
    expect(handsUntilNextBreak(s)).toBeNull()
    expect(handsUntilExpectedEnd(s)).toBeNull()
  })
})

describe('premiação', () => {
  it('9 jogadores a R$ 10: R$ 45 / 27 / 18', () => {
    expect(prizePool(10, 'nine')).toBe(90)
    expect(computePayouts(10, 'nine').map((p) => p.amount)).toEqual([45, 27, 18])
  })

  it('6 jogadores a R$ 10: R$ 39 / 21', () => {
    expect(computePayouts(10, 'six').map((p) => p.amount)).toEqual([39, 21])
  })

  it('se ajusta a outro buy-in e a soma sempre bate com o total', () => {
    for (const buyIn of [15, 20, 7.5, 33]) {
      for (const formatId of ['nine', 'six'] as const) {
        const total = computePayouts(buyIn, formatId).reduce((a, p) => a + p.amount, 0)
        expect(Math.round(total * 100)).toBe(Math.round(prizePool(buyIn, formatId) * 100))
      }
    }
    expect(computePayouts(15, 'nine').map((p) => p.amount)).toEqual([67.5, 40.5, 27])
  })
})

describe('pausar o relógio', () => {
  it('não conta o tempo pausado e não muda a contagem de mãos', () => {
    let s = start('nine')
    s = nextHand(s, T0 + 60_000)
    s = pauseClock(s, T0 + 60_000)
    expect(s.paused).toBe(true)
    expect(playElapsedMs(s, T0 + 10 * 60_000)).toBe(60_000)
    expect(s.totalHands).toBe(1)
    s = resumeClock(s, T0 + 10 * 60_000)
    expect(playElapsedMs(s, T0 + 11 * 60_000)).toBe(2 * 60_000)
  })

  it('jogar uma mão retoma o relógio sozinho', () => {
    let s = pauseClock(start('nine'), T0)
    s = nextHand(s, T0 + 5 * 60_000)
    expect(s.paused).toBe(false)
    expect(playElapsedMs(s, T0 + 6 * 60_000)).toBe(60_000)
  })

  it('desfazer não retoma um relógio pausado', () => {
    let s = nextHand(start('nine'), T0)
    s = pauseClock(s, T0)
    s = undo(s, T0 + 60_000)
    expect(s.paused).toBe(true)
    expect(playElapsedMs(s, T0 + 5 * 60_000)).toBe(0)
  })

  it('só pausa durante o jogo', () => {
    let s = start('nine')
    for (let i = 0; i < 54; i++) s = nextHand(s, T0)
    expect(s.phase).toBe('break')
    expect(pauseClock(s, T0)).toBe(s)
  })
})

describe('+5 min no intervalo', () => {
  function inBreakAt(now: number) {
    let s = start('nine')
    for (let i = 0; i < 54; i++) s = nextHand(s, now)
    return s
  }

  it('soma minutos ao cronômetro', () => {
    let s = inBreakAt(T0)
    s = extendBreak(s, 5, T0 + 60_000)
    expect(breakRemainingMs(s, T0 + 60_000)).toBe(14 * 60_000)
  })

  it('se o cronômetro já zerou, os minutos contam a partir de agora', () => {
    let s = inBreakAt(T0)
    const late = T0 + 13 * 60_000
    expect(breakRemainingMs(s, late)).toBe(0)
    s = extendBreak(s, 5, late)
    expect(breakRemainingMs(s, late)).toBe(5 * 60_000)
  })

  it('o próximo intervalo começa sem os minutos extras', () => {
    let s = extendBreak(inBreakAt(T0), 5, T0)
    s = endBreak(s, T0)
    for (let i = 0; i < 9 * 4; i++) s = nextHand(s, T0) // até o fim do nível 10, sem encerrar o intervalo
    expect(s.phase).toBe('break')
    expect(s.activeBreak).toBe(1)
    expect(s.breakExtraMs).toBe(0)
    expect(breakRemainingMs(s, T0)).toBe(10 * 60_000)
  })
})

describe('ajustar mãos', () => {
  it('a posição sai do total de mãos, nos dois formatos', () => {
    expect(positionForTotalHands('nine', 0)).toEqual({ levelIndex: 0, handsInLevel: 0 })
    expect(positionForTotalHands('nine', 20)).toEqual({ levelIndex: 2, handsInLevel: 2 })
    expect(positionForTotalHands('six', 13)).toEqual({ levelIndex: 2, handsInLevel: 1 })
    // Último nível: continua contando sem subir.
    expect(positionForTotalHands('nine', 9 * 18 + 30)).toEqual({ levelIndex: 18, handsInLevel: 30 })
  })

  it('bate com a contagem mão a mão', () => {
    const counted = play(start('six'), 77)
    expect(positionForTotalHands('six', 77)).toEqual({
      levelIndex: counted.levelIndex,
      handsInLevel: counted.handsInLevel,
    })
  })

  it('corrige para mais e para menos, e pode ser desfeito', () => {
    let s = play(start('nine'), 5)
    s = setTotalHands(s, 12, T0)
    expect(currentLevel(s).number).toBe(2)
    expect(s.handsInLevel).toBe(3)
    s = setTotalHands(s, 7, T0)
    expect(currentLevel(s).number).toBe(1)
    expect(s.handsInLevel).toBe(7)
    s = undo(s, T0)
    expect(s.totalHands).toBe(12)
  })

  it('nunca abre um intervalo e não aceita número negativo', () => {
    let s = setTotalHands(start('nine'), 60, T0)
    expect(s.phase).toBe('playing')
    expect(currentLevel(s).number).toBe(7)
    s = setTotalHands(s, -5, T0)
    expect(s.totalHands).toBe(0)
  })
})

describe('confirmar eliminações que mexem na premiação', () => {
  it('9 jogadores: pede confirmação a partir da bolha (4º lugar)', () => {
    let s = start('nine')
    for (let i = 0; i < 4; i++) {
      expect(nextElimination(s).needsConfirmation).toBe(false)
      s = eliminatePlayer(s, T0)
    }
    expect(nextElimination(s)).toEqual({ place: 5, payout: null, needsConfirmation: false })
    s = eliminatePlayer(s, T0)
    expect(nextElimination(s)).toEqual({ place: 4, payout: null, needsConfirmation: true })
    s = eliminatePlayer(s, T0)
    expect(nextElimination(s)).toMatchObject({ place: 3, payout: { amount: 18 }, needsConfirmation: true })
  })

  it('6 jogadores: bolha no 3º lugar', () => {
    let s = start('six')
    for (let i = 0; i < 3; i++) s = eliminatePlayer(s, T0)
    expect(nextElimination(s)).toEqual({ place: 3, payout: null, needsConfirmation: true })
  })
})
