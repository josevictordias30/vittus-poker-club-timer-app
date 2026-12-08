import type { ReactNode } from 'react'
import { chips, countdown } from '../format'
import { BREAKS, CHIP_RACE_STEPS } from '../tournament/config'
import {
  activeBreak,
  breakRemainingMs,
  canUndo,
  currentLevel,
  shownLevelNumber,
  type TournamentState,
} from '../tournament/engine'
import { Brand } from './Brand'
import { Chip } from './Chip'
import { BlindsText, EndTournamentButton } from './MainScreen'
import { IconButton, UndoIcon } from './TableControls'

interface Props {
  state: TournamentState
  now: number
  onEndBreak: () => void
  onUndo: () => void
  onEndTournament: () => void
  /** Dá mais minutos ao intervalo. */
  onExtendBreak: (minutes: number) => void
  controls?: ReactNode
}

export function BreakScreen({ state, now, onEndBreak, onUndo, onEndTournament, onExtendBreak, controls }: Props) {
  const brk = activeBreak(state)
  if (!brk) return null
  const remainingMs = breakRemainingMs(state, now) ?? 0
  const over = remainingMs === 0
  const level = currentLevel(state)
  const order = BREAKS.indexOf(brk) + 1

  return (
    <main className="break">
      <header className="topbar">
        <Brand subtitle={`${order}º intervalo`} />
        <div className="topbar__actions">
          {controls}
          <IconButton
            label="Desfazer última mão"
            icon={<UndoIcon />}
            onClick={onUndo}
            disabled={!canUndo(state)}
          />
        </div>
      </header>

      <section className="break__timer" aria-live="polite">
        <p className="level__label">{over ? 'Intervalo encerrado' : 'Intervalo'}</p>
        <p className={`break__clock${over ? ' is-over' : ''}`}>{countdown(remainingMs)}</p>
        <p className="muted">
          Volta no nível {shownLevelNumber(state.formatId, level)}: <BlindsText level={level} /> · ante {chips(level.ante)}
        </p>
        <div className="break__actions">
          <button type="button" className="btn btn--primary btn--xl" onClick={onEndBreak}>
            Voltar ao jogo
          </button>
          <button type="button" className="btn btn--ghost btn--xl break__extend" onClick={() => onExtendBreak(5)}>
            +5 min
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>Troca de fichas</h2>
        <div className="removed-chips">
          <span>Saem do jogo:</span>
          <span className="removed-chips__list">
            {brk.removedChips.map((c) => (
              <Chip key={c} value={c} size="lg" />
            ))}
          </span>
        </div>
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

      <div className="break__end">
        <EndTournamentButton onEndTournament={onEndTournament} />
      </div>
    </main>
  )
}
