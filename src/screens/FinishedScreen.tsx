import { clock, money, plural } from '../format'
import {
  computePayouts,
  currentLevel,
  getFormat,
  hasPrizes,
  playElapsedMs,
  shownLevelNumber,
  type TournamentState,
} from '../tournament/engine'
import { Brand } from './Brand'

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
        <ul className="tournament-info" aria-label="Resumo do torneio">
          <li>{format.label}</li>
          <li>{plural(state.totalHands, 'mão', 'mãos')}</li>
          <li>Terminou no nível {shownLevelNumber(state.formatId, currentLevel(state))}</li>
          <li>Tempo de jogo {clock(playElapsedMs(state, now))}</li>
        </ul>
      </header>

      <section className="panel">
        <h2>Premiação</h2>
        {hasPrizes(state) ? (
          <ol className="payouts">
            {computePayouts(state.buyIn, state.formatId).map((p) => (
              <li key={p.place}>
                <span className="payouts__place">{p.place}º</span>
                <span className="payouts__amount">{money(p.amount)}</span>
                <span className="payouts__pct">{p.percent}%</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">Sem premiação: buy-in zero.</p>
        )}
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
