import { clock, money } from '../format'
import { Brand } from './Brand'
import { computePayouts, currentLevel, getFormat, playElapsedMs, type TournamentState } from '../tournament/engine'

interface Props {
  state: TournamentState
  now: number
  onUndo: () => void
  onNewTournament: () => void
}

export function FinishedScreen({ state, now, onUndo, onNewTournament }: Props) {
  const format = getFormat(state)
  return (
    <main className="finished">
      <header className="setup__header">
        <Brand size="lg" />
        <h1>Torneio encerrado</h1>
        <p className="muted">
          {format.label} · {state.totalHands} mãos · terminou no nível {currentLevel(state).number} · tempo de jogo{' '}
          {clock(playElapsedMs(state, now))}
        </p>
      </header>

      <section className="panel">
        <h2>Premiação</h2>
        <ol className="payouts">
          {computePayouts(state.buyIn, state.formatId).map((p) => (
            <li key={p.place}>
              <span className="payouts__place">{p.place}º</span>
              <span className="payouts__amount">{money(p.amount)}</span>
              <span className="payouts__pct">{p.percent}%</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="finished__actions">
        <button type="button" className="btn btn--ghost" onClick={onUndo}>
          Desfazer última eliminação
        </button>
        <button type="button" className="btn btn--primary btn--xl" onClick={onNewTournament}>
          Novo torneio
        </button>
      </div>
    </main>
  )
}
