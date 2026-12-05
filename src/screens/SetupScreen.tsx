import { useState } from 'react'
import { chips, money } from '../format'
import { DEFAULT_BUY_IN, DEFAULT_SECONDS_PER_HAND, FORMATS, LEVELS, type FormatId } from '../tournament/config'
import { computePayouts, prizePool } from '../tournament/engine'
import { Brand } from './Brand'
import { ChipCount } from './Chip'
import { InstallCard } from './InstallAndUpdate'

interface Props {
  onStart: (options: { formatId: FormatId; buyIn: number; fallbackSecondsPerHand: number }) => void
}

export function SetupScreen({ onStart }: Props) {
  const [formatId, setFormatId] = useState<FormatId>('nine')
  const [buyInText, setBuyInText] = useState(String(DEFAULT_BUY_IN))
  const [secondsText, setSecondsText] = useState(String(DEFAULT_SECONDS_PER_HAND))

  const buyIn = Number(buyInText.replace(',', '.'))
  const seconds = Number(secondsText)
  const buyInValid = Number.isFinite(buyIn) && buyIn > 0
  const secondsValid = Number.isInteger(seconds) && seconds > 0

  return (
    <main className="setup">
      <header className="setup__header">
        <Brand size="lg" />
        <h1>Novo torneio</h1>
        <p className="muted">No Limit Hold'em · mesa única · freezeout · Big Blind Ante</p>
      </header>

      <form
        className="setup__form"
        onSubmit={(e) => {
          e.preventDefault()
          if (buyInValid && secondsValid) onStart({ formatId, buyIn, fallbackSecondsPerHand: seconds })
        }}
      >
        <fieldset className="formats">
          <legend>Formato</legend>
          {Object.values(FORMATS).map((f) => {
            const first = LEVELS[f.startLevel - 1]
            return (
              <label key={f.id} className={`format-card${formatId === f.id ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="format"
                  value={f.id}
                  checked={formatId === f.id}
                  onChange={() => setFormatId(f.id)}
                />
                <span className="format-card__title">{f.label}</span>
                <span className="format-card__detail">
                  Stack {chips(f.startingStack)} · começa em {first.smallBlind}/{first.bigBlind}
                </span>
                <span className="format-card__detail">
                  {f.handsPerLevel} mãos por nível · {f.payoutPercents.length} premiados
                </span>
              </label>
            )
          })}
        </fieldset>

        <section className="starting-chips">
          <h2>Fichas por jogador · {chips(FORMATS[formatId].startingStack)}</h2>
          <ul>
            {FORMATS[formatId].startingChips.map((c) => (
              <li key={c.value}>
                <ChipCount value={c.value} count={c.count} />
              </li>
            ))}
          </ul>
        </section>

        <div className="field-row">
          <label className="field">
            <span>Buy-in (R$)</span>
            <input
              inputMode="decimal"
              value={buyInText}
              onChange={(e) => setBuyInText(e.target.value)}
              aria-invalid={!buyInValid}
            />
          </label>
          <label className="field">
            <span>Tempo inicial por mão (segundos)</span>
            <input
              inputMode="numeric"
              value={secondsText}
              onChange={(e) => setSecondsText(e.target.value)}
              aria-invalid={!secondsValid}
            />
          </label>
        </div>
        <p className="hint">
          O tempo por mão só serve para a estimativa até a primeira mão. Depois, o app usa a média da noite.
        </p>

        <section className="prize-preview" aria-live="polite">
          <h2>Premiação</h2>
          {buyInValid ? (
            <>
              <p className="muted">Total arrecadado: {money(prizePool(buyIn, formatId))}, sem taxa da casa.</p>
              <ol className="payouts">
                {computePayouts(buyIn, formatId).map((p) => (
                  <li key={p.place}>
                    <span className="payouts__place">{p.place}º</span>
                    <span className="payouts__amount">{money(p.amount)}</span>
                    <span className="payouts__pct">{p.percent}%</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="error">Informe um buy-in maior que zero.</p>
          )}
        </section>

        <button type="submit" className="btn btn--primary btn--xl" disabled={!buyInValid || !secondsValid}>
          Começar torneio
        </button>
      </form>

      <InstallCard />
    </main>
  )
}
