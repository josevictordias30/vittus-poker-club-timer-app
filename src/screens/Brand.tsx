// Marca do clube: a coroa das fichas e o nome. A coroa é vetorial (nítida em qualquer tamanho)
// e usa a cor de destaque do tema: creme no escuro, taupe no claro.

interface Props {
  /** Linha de baixo, ex.: "9 jogadores · R$ 10,00". */
  subtitle?: string
  size?: 'sm' | 'lg'
}

export function Brand({ subtitle, size = 'sm' }: Props) {
  return (
    <div className={`brand brand--${size}`}>
      <Crown className="brand__logo" />
      <div className="brand__text">
        <span className="brand__name">Vittus Poker Club</span>
        {subtitle && <span className="brand__sub">{subtitle}</span>}
      </div>
    </div>
  )
}

/** Coroa das fichas do clube, redesenhada em vetor a partir da arte original. */
export function Crown({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="40 28 460 284" fill="currentColor" aria-hidden="true">
      <path d="M270 36C286 54 297 68 293 83C290 96 281 102 270 102C259 102 250 96 247 83C243 68 254 54 270 36Z" />
      <circle cx="68" cy="147" r="15" />
      <circle cx="152" cy="130" r="15" />
      <circle cx="388" cy="130" r="15" />
      <circle cx="472" cy="147" r="15" />
      <path d="M62 156L76 158Q102 184 126 206Q138 172 146 144L158 144Q174 180 210 198Q248 170 262 102L278 102Q292 170 330 198Q366 180 382 144L394 144Q402 172 414 206Q438 184 464 158L478 156L422 244Q270 222 118 244Z" />
      <path d="M124 266Q270 246 416 266L413 300Q270 282 127 300Z" />
    </svg>
  )
}
