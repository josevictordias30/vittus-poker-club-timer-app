// Ficha da maleta do clube, com a cor real de cada valor (as cores ficam em index.css, .chip--<valor>).

import { chips } from '../format'

const COLOR_NAMES: Record<number, string> = {
  5: 'vermelha',
  10: 'azul',
  25: 'verde',
  50: 'cinza',
  100: 'preta',
  500: 'roxa',
}

export function Chip({ value, size = 'md' }: { value: number; size?: 'md' | 'lg' }) {
  const color = COLOR_NAMES[value]
  return (
    <span
      className={`chip chip--${value}${size === 'lg' ? ' chip--lg' : ''}`}
      role="img"
      aria-label={color ? `ficha ${color} de ${chips(value)}` : `ficha de ${chips(value)}`}
    >
      <span aria-hidden="true">{chips(value)}</span>
    </span>
  )
}

/** Pilha de uma cor: a ficha e quantas dela. */
export function ChipCount({ value, count }: { value: number; count: number }) {
  return (
    <span className="chip-count">
      <Chip value={value} />
      <span className="chip-count__times">× {count}</span>
    </span>
  )
}
