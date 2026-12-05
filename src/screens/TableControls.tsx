// Botões de uso na mesa: som dos alertas, tela cheia e desfazer. Mostra também se a tela está sendo mantida ligada.
// No celular aparecem só os ícones; em telas largas, ícone e texto.

import type { ReactNode } from 'react'

interface Props {
  soundEnabled: boolean
  onToggleSound: () => void
  fullscreen: { supported: boolean; isFullscreen: boolean; toggle: () => void }
  screenOn: boolean
}

export function TableControls({ soundEnabled, onToggleSound, fullscreen, screenOn }: Props) {
  return (
    <>
      <span
        className={`screen-dot${screenOn ? ' is-on' : ''}`}
        role="status"
        title={
          screenOn
            ? 'A tela fica ligada enquanto o torneio estiver aberto.'
            : 'Este navegador não conseguiu manter a tela ligada. Ajuste o bloqueio de tela do aparelho.'
        }
      >
        <span className="visually-hidden">{screenOn ? 'Tela sempre ligada' : 'Tela pode apagar'}</span>
      </span>
      <IconButton
        label={soundEnabled ? 'Som ligado' : 'Som desligado'}
        title={soundEnabled ? 'Desligar os alertas (som e vibração)' : 'Ligar os alertas (som e vibração)'}
        pressed={soundEnabled}
        onClick={onToggleSound}
        icon={soundEnabled ? <SoundOnIcon /> : <SoundOffIcon />}
      />
      {fullscreen.supported && (
        <IconButton
          label={fullscreen.isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          onClick={fullscreen.toggle}
          icon={fullscreen.isFullscreen ? <ExitFullscreenIcon /> : <FullscreenIcon />}
        />
      )}
    </>
  )
}

export function IconButton({
  label,
  title,
  icon,
  onClick,
  disabled,
  pressed,
}: {
  label: string
  title?: string
  icon: ReactNode
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
}) {
  return (
    <button
      type="button"
      className={`btn btn--ghost btn--icon${pressed ? ' is-on' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={label}
      title={title ?? label}
    >
      {icon}
      <span className="btn__label">{label}</span>
    </button>
  )
}

const svgProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

function SoundOnIcon() {
  return (
    <svg {...svgProps}>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

function SoundOffIcon() {
  return (
    <svg {...svgProps}>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </svg>
  )
}

function FullscreenIcon() {
  return (
    <svg {...svgProps}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  )
}

function ExitFullscreenIcon() {
  return (
    <svg {...svgProps}>
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </svg>
  )
}

export function UndoIcon() {
  return (
    <svg {...svgProps}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  )
}
