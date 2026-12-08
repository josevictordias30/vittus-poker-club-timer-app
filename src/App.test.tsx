// @vitest-environment jsdom
// Testes das telas: o app é usado como na mesa (configurar, jogar, intervalo, eliminar até o fim).

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

// Registro do service worker (PWA): não existe no ambiente de teste.
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [false, () => {}],
    offlineReady: [false, () => {}],
    updateServiceWorker: async () => {},
  }),
}))

let confirmSpy: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date('2026-12-05T20:00:00'))
  localStorage.clear()
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  confirmSpy = vi.fn(() => true)
  window.confirm = confirmSpy as unknown as typeof window.confirm
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

function blinds() {
  return document.querySelector('.level__number')?.textContent
}

function remainingText() {
  return document.querySelector('.level__remaining')?.firstChild?.textContent
}

/** Uma mão, com o tempo de uma mão de verdade entre os toques (passa da proteção contra toque duplo). */
function playHand() {
  wait(1500)
  fireEvent.click(screen.getByRole('button', { name: 'Próxima mão' }))
}

function startTournament(format: '9 jogadores' | '6 jogadores' = '9 jogadores') {
  render(<App />)
  fireEvent.click(screen.getByLabelText(new RegExp(format)))
  fireEvent.click(screen.getByRole('button', { name: 'Começar torneio' }))
}

describe('configuração', () => {
  it('mostra a premiação e as fichas por jogador, e começa no nível certo', () => {
    render(<App />)
    expect(screen.getByText('R$ 45,00')).toBeTruthy()
    expect(screen.getByText('Fichas por jogador · 2.000')).toBeTruthy()

    fireEvent.click(screen.getByLabelText(/6 jogadores/))
    expect(screen.getByText('R$ 39,00')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Começar torneio' }))
    expect(blinds()).toBe('15/30')
    expect(remainingText()).toBe('Faltam 12 mãos')
  })

  it('o formato de 6 começa mostrando o nível 1, mesmo com os blinds 15/30', () => {
    startTournament('6 jogadores')
    expect(document.querySelector('.level__label')?.textContent).toContain('Nível 1')
    expect(screen.getByText('Fim previsto (nível 15)')).toBeTruthy()
    for (let i = 0; i < 12; i++) playHand()
    expect(blinds()).toBe('20/40')
    expect(document.querySelector('.level__label')?.textContent).toContain('Nível 2')
  })
})

describe('contador de mãos', () => {
  it('um toque duplo em "Próxima mão" conta uma mão só', () => {
    startTournament()
    playHand()
    fireEvent.click(screen.getByRole('button', { name: 'Próxima mão' })) // toque duplo, logo em seguida
    expect(remainingText()).toBe('Faltam 8 mãos')
    playHand()
    expect(remainingText()).toBe('Faltam 7 mãos')
  })

  it('ajusta várias mãos de uma vez e o ajuste pode ser desfeito', () => {
    startTournament()
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar mãos' }))
    const dialog = screen.getByRole('dialog', { name: 'Ajustar mãos' })
    for (let i = 0; i < 12; i++) fireEvent.click(within(dialog).getByRole('button', { name: 'Uma mão a mais' }))
    expect(dialog.textContent).toContain('nível 2')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(blinds()).toBe('15/30')
    expect(remainingText()).toBe('Faltam 6 mãos')

    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(blinds()).toBe('10/20')
  })

  it('cancelar o ajuste não muda nada', () => {
    startTournament()
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar mãos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Uma mão a mais' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(remainingText()).toBe('Faltam 9 mãos')
  })
})

describe('relógio', () => {
  it('pausa e retoma', () => {
    startTournament()
    fireEvent.click(screen.getByRole('button', { name: 'Pausar relógio' }))
    expect(screen.getByText('relógio pausado')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Retomar relógio' }))
    expect(screen.queryByText('relógio pausado')).toBeNull()
  })
})

describe('intervalo', () => {
  it('abre depois do nível 6, ganha +5 min e volta ao jogo no nível 7', () => {
    startTournament()
    for (let i = 0; i < 9 * 6; i++) playHand()

    expect(document.querySelector('.break__clock')?.textContent).toBe('10:00')
    fireEvent.click(screen.getByRole('button', { name: '+5 min' }))
    expect(document.querySelector('.break__clock')?.textContent).toBe('15:00')

    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo' }))
    expect(blinds()).toBe('50/100')
  })
})

describe('eliminações', () => {
  it('pede confirmação só a partir da bolha e termina com a premiação', () => {
    startTournament()
    const eliminate = () => fireEvent.click(screen.getByRole('button', { name: 'Registrar eliminação' }))

    for (let i = 0; i < 5; i++) eliminate() // 9º ao 5º lugar: sem confirmação
    expect(confirmSpy).not.toHaveBeenCalled()

    eliminate() // 4º lugar: bolha
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining('4º lugar, fora da premiação'))

    confirmSpy.mockReturnValueOnce(false) // o crupiê desiste: nada muda
    eliminate()
    expect(document.querySelector('.stat__value')?.textContent).toBe('3/9')

    eliminate() // 3º lugar
    // O real formatado usa espaço não separável entre "R$" e o valor.
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringMatching(/3º lugar e recebe R\$\s18,00/))
    eliminate() // 2º lugar: fim
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining('O torneio termina'))

    expect(screen.getByRole('heading', { name: 'Torneio encerrado' })).toBeTruthy()
    expect(screen.getByText('R$ 45,00')).toBeTruthy()
  })
})

describe('encerrar torneio', () => {
  it('o botão vermelho pede confirmação e volta para a configuração', () => {
    startTournament()
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar torneio' }))
    expect(confirmSpy).toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Novo torneio' })).toBeTruthy()
  })
})

describe('buy-in zero', () => {
  it('começa o torneio sem premiação e sem confirmar eliminações', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Buy-in (R$)'), { target: { value: '0' } })
    expect(screen.getByText('Sem premiação: buy-in zero.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Começar torneio' }))

    expect(screen.getByText('Sem premiação: buy-in zero.')).toBeTruthy()
    for (let i = 0; i < 8; i++) fireEvent.click(screen.getByRole('button', { name: 'Registrar eliminação' }))
    expect(confirmSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Torneio encerrado' })).toBeTruthy()
  })

  it('campo vazio não é aceito como zero', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Buy-in (R$)'), { target: { value: '' } })
    expect((screen.getByRole('button', { name: 'Começar torneio' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('cartão do nível', () => {
  it('mostra blinds e BB ante com o mesmo destaque', () => {
    startTournament()
    const numbers = [...document.querySelectorAll('.level__number')].map((n) => n.textContent)
    expect(numbers).toEqual(['10/20', '20'])
    const captions = [...document.querySelectorAll('.level__caption')].map((n) => n.textContent)
    expect(captions).toEqual(['Blinds', 'Big Blind Ante'])
  })
})
