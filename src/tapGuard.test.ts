import { describe, expect, it } from 'vitest'
import { createTapGuard } from './tapGuard'

describe('proteção contra toque duplo', () => {
  it('aceita o primeiro toque e ignora outro dentro do intervalo', () => {
    let t = 0
    const accept = createTapGuard(1000, () => t)
    expect(accept()).toBe(true)
    t = 300
    expect(accept()).toBe(false)
    t = 999
    expect(accept()).toBe(false)
  })

  it('volta a aceitar depois do intervalo, contado a partir do último toque aceito', () => {
    let t = 0
    const accept = createTapGuard(1000, () => t)
    accept()
    t = 500
    accept() // ignorado: não reinicia a contagem
    t = 1000
    expect(accept()).toBe(true)
    t = 1500
    expect(accept()).toBe(false)
  })
})
