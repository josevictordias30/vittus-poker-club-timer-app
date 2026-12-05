// Formatação de números, dinheiro e tempo para as telas (pt-BR).

const chipFormatter = new Intl.NumberFormat('pt-BR')
const moneyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 1000 → "1.000" */
export function chips(value: number): string {
  return chipFormatter.format(value)
}

/** 45 → "R$ 45,00" */
export function money(value: number): string {
  return moneyFormatter.format(value)
}

/** Tempo aproximado: "menos de 1 min", "12 min", "1 h 05 min". */
export function approxDuration(ms: number): string {
  const totalMinutes = Math.round(ms / 60_000)
  if (totalMinutes < 1) return 'menos de 1 min'
  if (totalMinutes < 60) return `${totalMinutes} min`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${hours} h ${String(minutes).padStart(2, '0')} min`
}

/** Relógio: "4:05" ou "1:04:05". */
export function clock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const ss = String(seconds).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${ss}` : `${minutes}:${ss}`
}

/** Cronômetro regressivo arredondando para cima, para não mostrar 0:00 antes da hora. */
export function countdown(ms: number): string {
  return clock(Math.ceil(ms / 1000) * 1000)
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}
