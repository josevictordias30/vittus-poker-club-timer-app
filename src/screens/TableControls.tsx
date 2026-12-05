// Botões de uso na mesa: som dos alertas e tela cheia. Mostra também se a tela está sendo mantida ligada.

interface Props {
  soundEnabled: boolean
  onToggleSound: () => void
  fullscreen: { supported: boolean; isFullscreen: boolean; toggle: () => void }
  screenOn: boolean
}

export function TableControls({ soundEnabled, onToggleSound, fullscreen, screenOn }: Props) {
  return (
    <>
      <button
        type="button"
        className={`btn btn--ghost btn--toggle${soundEnabled ? ' is-on' : ''}`}
        aria-pressed={soundEnabled}
        onClick={onToggleSound}
        title={soundEnabled ? 'Desligar os alertas sonoros' : 'Ligar os alertas sonoros'}
      >
        {soundEnabled ? 'Som ligado' : 'Som desligado'}
      </button>
      {fullscreen.supported && (
        <button type="button" className="btn btn--ghost" onClick={fullscreen.toggle}>
          {fullscreen.isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        </button>
      )}
      <span
        className={`screen-status${screenOn ? ' is-on' : ''}`}
        title={
          screenOn
            ? 'A tela fica ligada enquanto o torneio estiver aberto.'
            : 'Este navegador não conseguiu manter a tela ligada. Ajuste o bloqueio de tela do aparelho.'
        }
      >
        {screenOn ? 'Tela sempre ligada' : 'Tela pode apagar'}
      </span>
    </>
  )
}
