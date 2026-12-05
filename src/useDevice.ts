// Recursos do aparelho para uso na mesa: manter a tela ligada e o modo tela cheia.

import { useCallback, useEffect, useState } from 'react'

/**
 * Mantém a tela ligada enquanto `active` for true (Screen Wake Lock).
 * O navegador solta o bloqueio quando o app vai para segundo plano; ele é pedido de novo ao voltar ou ao tocar na tela.
 * Devolve se a tela está mesmo sendo mantida ligada.
 */
export function useWakeLock(active: boolean): boolean {
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    const request = async () => {
      if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
      try {
        const s = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void s.release()
          return
        }
        sentinel = s
        setHeld(true)
        s.addEventListener('release', () => setHeld(false))
      } catch {
        // Recusado (bateria fraca, aba sem foco...). Tenta de novo no próximo retorno ao app.
        setHeld(false)
      }
    }

    void request()
    // Pede de novo ao voltar para o app e a cada toque (alguns navegadores só liberam depois de um toque).
    document.addEventListener('visibilitychange', request)
    document.addEventListener('pointerdown', request)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', request)
      document.removeEventListener('pointerdown', request)
      void sentinel?.release()
      setHeld(false)
    }
  }, [active])

  return held
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  )
}

function isIos(): boolean {
  // iPadOS se apresenta como Mac, mas tem tela de toque.
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
}

/**
 * Instalação do app.
 * - Chrome, Edge e Android: o navegador oferece o pedido de instalação, disparado pelo botão `install`.
 * - iPhone/iPad: não há botão; o app mostra como adicionar pela opção "Adicionar à Tela de Início".
 */
export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setPromptEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = useCallback(async () => {
    if (!promptEvent) return
    await promptEvent.prompt()
    await promptEvent.userChoice
    setPromptEvent(null)
  }, [promptEvent])

  return {
    installed,
    canInstall: !installed && promptEvent !== null,
    showIosHint: !installed && promptEvent === null && isIos(),
    install,
  }
}

export function useFullscreen() {
  const supported = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen
  const [isFullscreen, setIsFullscreen] = useState(() => !!document.fullscreenElement)

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggle = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen().catch(() => {})
  }, [])

  return { supported, isFullscreen, toggle }
}
