// Marca do clube: a ficha com a coroa (public/logo.webp) e o nome.

interface Props {
  /** Linha de baixo, ex.: "9 jogadores · buy-in R$ 10,00". */
  subtitle?: string
  size?: 'sm' | 'lg'
}

export function Brand({ subtitle, size = 'sm' }: Props) {
  return (
    <div className={`brand brand--${size}`}>
      <img className="brand__logo" src={`${import.meta.env.BASE_URL}logo.webp`} alt="" width={256} height={256} />
      <div className="brand__text">
        <span className="brand__name">Vittus Poker Club</span>
        {subtitle && <span className="brand__sub">{subtitle}</span>}
      </div>
    </div>
  )
}
