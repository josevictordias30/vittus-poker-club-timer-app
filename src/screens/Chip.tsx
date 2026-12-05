// Ficha da maleta do clube: a foto real de cada valor (public/chips/<valor>.webp, gerada por npm run chips).

import { chips } from '../format'

const COLOR_NAMES: Record<number, string> = {
  5: 'vermelha',
  10: 'azul',
  25: 'verde',
  50: 'cinza',
  100: 'preta',
  500: 'roxa',
}

interface ChipProps {
  value: number
  size?: 'md' | 'lg'
  /** Mostra o valor escrito ao lado (o número impresso na foto fica pequeno em tamanho de ícone). */
  showValue?: boolean
}

export function Chip({ value, size = 'md', showValue = false }: ChipProps) {
  const color = COLOR_NAMES[value]
  const img = (
    <img
      className={`chip chip--${size}`}
      src={`${import.meta.env.BASE_URL}chips/${value}.webp`}
      alt={color ? `ficha ${color} de ${chips(value)}` : `ficha de ${chips(value)}`}
      width={256}
      height={256}
      decoding="async"
    />
  )
  if (!showValue) return img
  return (
    <span className="chip-with-value">
      {img}
      <span className="chip-with-value__value" aria-hidden="true">
        {chips(value)}
      </span>
    </span>
  )
}

/** Pilha de uma cor: a ficha, quantas dela e o valor. */
export function ChipCount({ value, count }: { value: number; count: number }) {
  return (
    <span className="chip-count">
      <Chip value={value} />
      <span className="chip-count__text">
        <span className="chip-count__times">× {count}</span>
        <span className="chip-count__value">de {chips(value)}</span>
      </span>
    </span>
  )
}
