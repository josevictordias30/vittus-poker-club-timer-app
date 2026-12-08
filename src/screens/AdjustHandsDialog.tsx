// Janela para corrigir a contagem de mãos (o crupiê esqueceu de tocar em "Próxima mão", ou tocou demais).
// O ajuste é pelo total de mãos do torneio; o app mostra em que nível e mão isso deixa o jogo.

import { useEffect, useRef, useState } from 'react'
import { chips } from '../format'
import { BREAKS, LEVELS } from '../tournament/config'
import {
  currentLevel,
  getFormat,
  positionForTotalHands,
  shownLevelNumber,
  type TournamentState,
} from '../tournament/engine'

interface Props {
  state: TournamentState
  onConfirm: (totalHands: number) => void
  onClose: () => void
}

export function AdjustHandsDialog({ state, onConfirm, onClose }: Props) {
  const [total, setTotal] = useState(state.totalHands)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const format = getFormat(state)
  const pos = positionForTotalHands(state.formatId, total)
  const level = LEVELS[pos.levelIndex]
  const isLast = pos.levelIndex === LEVELS.length - 1
  const fromLevel = currentLevel(state).number
  // Intervalos que ficariam para trás com o ajuste: contam como já feitos.
  const skipsBreak = BREAKS.some((b) => b.afterLevel >= fromLevel && b.afterLevel < level.number)
  const delta = total - state.totalHands

  useEffect(() => {
    confirmRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjust-hands-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="adjust-hands-title">Ajustar mãos</h2>
        <p className="muted">Para quando "Próxima mão" não foi tocado, ou foi tocado demais.</p>

        <div className="stepper">
          <button
            type="button"
            className="btn btn--ghost stepper__btn"
            aria-label="Uma mão a menos"
            onClick={() => setTotal((t) => Math.max(0, t - 1))}
            disabled={total === 0}
          >
            −
          </button>
          <div className="stepper__value" aria-live="polite">
            <span className="stepper__number">{total}</span>
            <span className="stepper__label">mãos jogadas no torneio</span>
          </div>
          <button
            type="button"
            className="btn btn--ghost stepper__btn"
            aria-label="Uma mão a mais"
            onClick={() => setTotal((t) => t + 1)}
          >
            +
          </button>
        </div>

        <p className="dialog__preview">
          {delta === 0
            ? 'Sem mudança.'
            : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${Math.abs(delta) === 1 ? 'mão' : 'mãos'}: `}
          {delta !== 0 && (
            <>
              nível <strong>{shownLevelNumber(state.formatId, level)}</strong> ({chips(level.smallBlind)}/{chips(level.bigBlind)}),{' '}
              {isLast
                ? `${pos.handsInLevel} mãos no último nível`
                : `${pos.handsInLevel} de ${format.handsPerLevel} mãos jogadas`}
              .
            </>
          )}
        </p>
        {skipsBreak && <p className="hint">O ajuste passa por um intervalo: ele conta como já feito.</p>}

        <div className="dialog__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            ref={confirmRef}
            type="button"
            className="btn btn--primary"
            disabled={delta === 0}
            onClick={() => {
              onConfirm(total)
              onClose()
            }}
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  )
}
