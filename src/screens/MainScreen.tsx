import { useState, type CSSProperties, type ReactNode } from 'react'
import { approxDuration, chips, clock, money, plural } from '../format'
import { EXPECTED_FINAL_LEVEL, LEVELS, type Level } from '../tournament/config'
import {
  averageStackInBigBlinds,
  canUndo,
  computePayouts,
  currentLevel,
  estimates,
  getFormat,
  handsRemainingInLevel,
  hasPrizes,
  nextElimination,
  nextLevel,
  shownLevelNumber,
  upcomingBreak,
  type TournamentState,
} from '../tournament/engine'
import { AdjustHandsDialog } from './AdjustHandsDialog'
import { Brand } from './Brand'
import { IconButton, UndoIcon } from './TableControls'

interface Props {
  state: TournamentState
  now: number
  onNextHand: () => void
  onUndo: () => void
  onEliminate: () => void
  onEndTournament: () => void
  onSetTotalHands: (totalHands: number) => void
  onPauseClock: () => void
  onResumeClock: () => void
  /** Controles de mesa (som, tela cheia), mostrados na barra superior. */
  controls?: ReactNode
}

/** Texto da confirmação de uma eliminação que mexe na premiação (bolha ou premiados). */
function eliminationConfirmText(state: TournamentState): string | null {
  const out = nextElimination(state)
  if (!out.needsConfirmation) return null
  if (!out.payout) return `Registrar eliminação? O jogador termina em ${out.place}º lugar, fora da premiação.`
  const end = out.place === 2 ? ' O torneio termina.' : ''
  return `Registrar eliminação? O jogador termina em ${out.place}º lugar e recebe ${money(out.payout.amount)}.${end}`
}

export function MainScreen({
  state,
  now,
  onNextHand,
  onUndo,
  onEliminate,
  onEndTournament,
  onSetTotalHands,
  onPauseClock,
  onResumeClock,
  controls,
}: Props) {
  const [adjusting, setAdjusting] = useState(false)
  const format = getFormat(state)
  const level = currentLevel(state)
  const next = nextLevel(state)
  const remaining = handsRemainingInLevel(state)
  const brk = upcomingBreak(state)
  const breakAfterThisLevel = brk?.afterLevel === level.number
  const est = estimates(state, now)
  const payouts = computePayouts(state.buyIn, state.formatId)

  const handleEliminate = () => {
    const question = eliminationConfirmText(state)
    if (question && !confirm(question)) return
    onEliminate()
  }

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
          Nível {shownLevelNumber(state.formatId, level)}
          {level.extra && <span className="tag">extra</span>}
          {state.paused && <span className="tag">relógio pausado</span>}
        </p>
        <LevelValues level={level} />

        <HandProgress handsInLevel={state.handsInLevel} handsPerLevel={format.handsPerLevel} final={remaining === null} />

        <p className="level__remaining">
          {remaining === null
            ? `Último nível · ${plural(state.handsInLevel, 'mão jogada', 'mãos jogadas')}`
            : remaining === 1
              ? 'Última mão do nível'
              : `Faltam ${remaining} mãos`}
          <button type="button" className="link-btn" onClick={() => setAdjusting(true)}>
            Ajustar mãos
          </button>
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
          <button type="button" className="btn btn--danger" onClick={handleEliminate}>
            Registrar eliminação
          </button>
        </section>

        <section className="panel">
          <div className="panel__header">
            <h2>Relógio de estimativa</h2>
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={state.paused ? onResumeClock : onPauseClock}
              aria-pressed={state.paused}
            >
              {state.paused ? 'Retomar relógio' : 'Pausar relógio'}
            </button>
          </div>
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
              <dt>Fim previsto (nível {shownLevelNumber(state.formatId, LEVELS[EXPECTED_FINAL_LEVEL - 1])})</dt>
              <dd>{est.expectedEndMs === null ? '—' : `~ ${approxDuration(est.expectedEndMs)}`}</dd>
            </div>
            <div>
              <dt>Tempo de jogo</dt>
              <dd className="mono">
                {clock(est.playElapsedMs)}
                {state.paused && <span className="muted"> (pausado)</span>}
              </dd>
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
          {hasPrizes(state) ? (
            <ol className="payouts payouts--compact">
              {payouts.map((p) => (
                <li key={p.place}>
                  <span className="payouts__place">{p.place}º</span>
                  <span className="payouts__amount">{money(p.amount)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted">Sem premiação: buy-in zero.</p>
          )}
        </section>

        <EndTournamentButton onEndTournament={onEndTournament} />
      </aside>

      {adjusting && (
        <AdjustHandsDialog state={state} onConfirm={onSetTotalHands} onClose={() => setAdjusting(false)} />
      )}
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

/**
 * Blinds e BB Ante com o mesmo destaque: números do mesmo tamanho, cada um com sua legenda.
 * O tamanho se ajusta ao texto mais longo (ex.: "1.000/2.000"), para caber em qualquer largura.
 */
function LevelValues({ level }: { level: Level }) {
  const blindsText = `${chips(level.smallBlind)}/${chips(level.bigBlind)}`
  const style = { '--chars': blindsText.length } as CSSProperties
  return (
    <div className="level__values" style={style}>
      <div className="level__value">
        <span className="level__caption">Blinds</span>
        <span className="level__number">
          <BlindsText level={level} />
        </span>
      </div>
      <div className="level__value">
        <span className="level__caption">Big Blind Ante</span>
        <span className="level__number">{chips(level.ante)}</span>
      </div>
    </div>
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
