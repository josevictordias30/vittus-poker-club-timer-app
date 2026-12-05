import { describe, expect, it } from 'vitest'
import { createTournament, nextHand } from './engine'
import { STORAGE_KEY, clearTournament, loadTournament, saveTournament } from './storage'

function memoryStore() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('estado salvo', () => {
  it('salva e recupera o torneio em andamento', () => {
    const store = memoryStore()
    const state = nextHand(createTournament({ formatId: 'six', buyIn: 10, now: 0 }), 1000)
    saveTournament(state, store)
    expect(loadTournament(store)).toEqual(state)
  })

  it('sem torneio salvo, devolve null', () => {
    expect(loadTournament(memoryStore())).toBeNull()
  })

  it('descarta dado corrompido', () => {
    const store = memoryStore()
    store.setItem(STORAGE_KEY, '{nao é json')
    expect(loadTournament(store)).toBeNull()
    expect(store.data.has(STORAGE_KEY)).toBe(false)

    store.setItem(STORAGE_KEY, JSON.stringify({ version: 1, formatId: 'nine', levelIndex: 99 }))
    expect(loadTournament(store)).toBeNull()
  })

  it('apaga o torneio', () => {
    const store = memoryStore()
    saveTournament(createTournament({ formatId: 'nine', buyIn: 10, now: 0 }), store)
    clearTournament(store)
    expect(loadTournament(store)).toBeNull()
  })
})

describe('torneio salvo por uma versão anterior do app', () => {
  it('abre normalmente, com o relógio rodando e sem minutos extras no intervalo', () => {
    const store = memoryStore()
    const { paused: _paused, breakExtraMs: _extra, ...older } = createTournament({ formatId: 'nine', buyIn: 10, now: 0 })
    store.setItem(STORAGE_KEY, JSON.stringify(older))
    const loaded = loadTournament(store)
    expect(loaded).not.toBeNull()
    expect(loaded!.paused).toBe(false)
    expect(loaded!.breakExtraMs).toBe(0)
  })
})
