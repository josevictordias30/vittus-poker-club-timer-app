// Proteção contra toque duplo: um segundo toque logo depois do primeiro é ignorado.
// Evita que um toque nervoso em "Próxima mão" conte duas mãos (e pule de nível no fim do nível).

/** Intervalo mínimo entre duas mãos. Ninguém joga uma mão de poker em menos de 1 segundo. */
export const MIN_MS_BETWEEN_HANDS = 1000

/** Devolve uma função que responde se o toque vale (true) ou deve ser ignorado (false). */
export function createTapGuard(minIntervalMs: number, now: () => number = () => Date.now()) {
  let last = Number.NEGATIVE_INFINITY
  return function accept(): boolean {
    const t = now()
    if (t - last < minIntervalMs) return false
    last = t
    return true
  }
}
