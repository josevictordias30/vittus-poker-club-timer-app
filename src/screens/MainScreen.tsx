import type { ReactNode } from 'react'
import { approxDuration, chips, clock, money, plural } from '../format'
import type { Level } from '../tournament/config'
import {
  averageStackInBigBlinds,
  canUndo,
  computePayouts,
  currentLevel,
  estimates,
  getFormat,
  handsRemainingInLevel,
  nextLevel,
  upcomingBreak,
  type TournamentState,
} from '../tournament/engine'
import { Brand } from './Brand'
import { IconButton, UndoIcon } from './TableControls'

interface Props {
  state: TournamentState
  now: number
  onNextHand: () => void
  onUndo: () => void
  onEliminate: () => void
  onEndTournament: () => void
  /** Controles de mesa (som, tela cheia), mostrados na barra superior. */
  controls?: ReactNode
}

export function MainScreen({ state, now, onNextHand, onUndo, onEliminate, onEndTournament, controls }: Props) {
  const format = getFormat(state)
  const level = currentLevel(state)
  const next = nextLevel(state)
  const remaining = handsRemainingInLevel(state)
  const brk = upcomingBreak(state)
  const breakAfterThisLevel = brk?.afterLevel === level.number
  const est = estimates(state, now)
  const payouts = computePayouts(state.buyIn, state.formatId)

  return (
    <main className="main">
      <header className="topbar">
        <Brand subtitle={`${format.label} · ${money(state.buyIn)}`} />
        <div className="topbar__actions">
          {controls}
          <IconButton label="Desfazer" icon={<UndoIcon />} onClick={onUndo} disabled={!canUndo(state)} />
        </div>
      </header>

      <section className="level" aria-live="polite">
        <p className="level__label">
          Nível {level.number}
          {level.extra && <span className="tag">extra</span>}
        </p>
        <p className="level__blinds">
          <BlindsText level={level} />
        </p>
        <p className="level__ante">Ante {chips(level.ante)} · pago pelo big blind</p>

        <HandProgress handsInLevel={state.handsInLevel} handsPerLevel={format.handsPerLevel} final={remaining === null} />

        <p className="level__remaining">
          {remaining === null
            ? `Último nível · ${plural(state.handsInLevel, 'mão jogada', 'mãos jogadas')}`
            : remaining === 1
              ? 'Última mão do nível'
              : `Faltam ${remaining} mãos`}
        </p>

        <button type="button" className="btn btn--primary btn--hand" onClick={onNextHand}>
          Próxima mão
        </button>

        <p className="level__next">
          {breakAfterThisLevel ? (
            <>
              Depois: <strong>intervalo de {brk.durationMinutes} min</strong>, e então{' '}
              {next && <BlindsText level={next} />}
            </>
          ) : next ? (
            <>
              Próximo nível: <BlindsText level={next} /> · ante {chips(next.ante)}
            </>
          ) : (
            'Não há próximo nível.'
          )}
        </p>
      </section>

      <aside className="side">
        <section className="panel players" aria-label="Jogadores">
          <div className="stat">
            <span className="stat__value">
              {state.playersRemaining}
              <small>/{format.players}</small>
            </span>
            <span className="stat__label">jogadores</span>
          </div>
          <div className="stat">
            <span className="stat__value">{Math.round(averageStackInBigBlinds(state))}</span>
            <span className="stat__label">BB stack médio</span>
          </div>
          <button type="button" className="btn btn--danger" onClick={onEliminate}>
            Registrar eliminação
          </button>
        </section>

        <section className="panel">
          <h2>Relógio de estimativa</h2>
          <dl className="estimates">
            <div>
              <dt>Fim do nível</dt>
              <dd>{est.levelEndMs === null ? '—' : `~ ${approxDuration(est.levelEndMs)}`}</dd>
            </div>
            <div>
              <dt>Próximo intervalo</dt>
              <dd>{est.nextBreakMs === null ? 'sem mais intervalos' : `~ ${approxDuration(est.nextBreakMs)}`}</dd>
            </div>
            <div>
              <dt>Fim previsto (nível 16)</dt>
              <dd>{est.expectedEndMs === null ? '—' : `~ ${approxDuration(est.expectedEndMs)}`}</dd>
            </div>
            <div>
              <dt>Tempo de jogo</dt>
              <dd className="mono">{clock(est.playElapsedMs)}</dd>
            </div>
            <div>
              <dt>Média por mão</dt>
              <dd className="mono">
                {clock(est.averageMsPerHand)}
                {state.totalHands === 0 && <span className="muted"> (inicial)</span>}
              </dd>
            </div>
          </dl>
          <p className="hint">Só estimativa: o nível muda pela contagem de mãos.</p>
        </section>

        <section className="panel">
          <h2>Premiação</h2>
          <ol className="payouts payouts--compact">
            {payouts.map((p) => (
              <li key={p.place}>
                <span className="payouts__place">{p.place}º</span>
                <span className="payouts__amount">{money(p.amount)}</span>
              </li>
            ))}
          </ol>
        </section>

        <EndTournamentButton onEndTournament={onEndTournament} />
      </aside>
    </main>
  )
}

/** Botão vermelho no fim da página; pede confirmação antes de apagar o torneio. */
export function EndTournamentButton({ onEndTournament }: { onEndTournament: () => void }) {
  return (
    <button
      type="button"
      className="btn btn--end"
      onClick={() => {
        if (confirm('Encerrar o torneio? O andamento salvo será apagado.')) onEndTournament()
      }}
    >
      Encerrar torneio
    </button>
  )
}

export function BlindsText({ level }: { level: Level }) {
  return (
    <span className="blinds">
      {chips(level.smallBlind)}
      <span className="blinds__sep">/</span>
      {chips(level.bigBlind)}
    </span>
  )
}

function HandProgress({
  handsInLevel,
  handsPerLevel,
  final,
}: {
  handsInLevel: number
  handsPerLevel: number
  final: boolean
}) {
  if (final) return null
  return (
    <ol className="hands" aria-label={`Mão ${handsInLevel + 1} de ${handsPerLevel}`}>
      {Array.from({ length: handsPerLevel }, (_, i) => (
        <li key={i} className={i < handsInLevel ? 'is-done' : i === handsInLevel ? 'is-current' : ''} />
      ))}
    </ol>
  )
}
