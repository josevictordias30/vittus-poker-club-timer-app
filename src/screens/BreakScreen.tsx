import type { ReactNode } from 'react'
import { chips, countdown } from '../format'
import { BREAKS, CHIP_RACE_STEPS } from '../tournament/config'
import { activeBreak, breakRemainingMs, canUndo, currentLevel, type TournamentState } from '../tournament/engine'
import { BlindsText } from './MainScreen'

interface Props {
  state: TournamentState
  now: number
  onEndBreak: () => void
  onUndo: () => void
  controls?: ReactNode
}

export function BreakScreen({ state, now, onEndBreak, onUndo, controls }: Props) {
  const brk = activeBreak(state)
  if (!brk) return null
  const remainingMs = breakRemainingMs(state, now) ?? 0
  const over = remainingMs === 0
  const level = currentLevel(state)
  const order = BREAKS.indexOf(brk) + 1

  return (
    <main className="break">
      <header className="topbar">
        <div className="topbar__title">
          <span className="eyebrow">Vittus Poker Club</span>
          <span className="topbar__format">{order}º intervalo</span>
        </div>
        <div className="topbar__actions">
          {controls}
          <button type="button" className="btn btn--ghost" onClick={onUndo} disabled={!canUndo(state)}>
            Desfazer última mão
          </button>
        </div>
      </header>

      <section className="break__timer" aria-live="polite">
        <p className="level__label">{over ? 'Intervalo encerrado' : 'Intervalo'}</p>
        <p className={`break__clock${over ? ' is-over' : ''}`}>{countdown(remainingMs)}</p>
        <p className="muted">
          Volta no nível {level.number}: <BlindsText level={level} /> · ante {chips(level.ante)}
        </p>
        <button type="button" className="btn btn--primary btn--xl" onClick={onEndBreak}>
          Voltar ao jogo
        </button>
      </section>

      <section className="panel">
        <h2>Troca de fichas</h2>
        <p>
          Saem do jogo as fichas de{' '}
          <strong>{brk.removedChips.map((c) => chips(c)).join(' e ')}</strong>.
        </p>
        <ul className="exchanges">
          {brk.exchanges.map((ex) => (
            <li key={`${ex.count}x${ex.value}-${ex.becomes}`}>
              <span className="exchanges__from">
                {ex.count} × <Chip value={ex.value} />
              </span>
              <span className="exchanges__arrow" aria-hidden="true">
                →
              </span>
              <span className="exchanges__to">
                1 × <Chip value={ex.becomes} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>Corrida de fichas</h2>
        <ol className="steps">
          {CHIP_RACE_STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {order === BREAKS.length && (
          <p className="hint">As fichas de 500 da reserva servem para juntar as de 100 quando os stacks crescerem.</p>
        )}
      </section>
    </main>
  )
}

function Chip({ value }: { value: number }) {
  return <span className={`chip chip--${value}`}>{chips(value)}</span>
}
