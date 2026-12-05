// Instalação do app e aviso de versão nova.

import { useRegisterSW } from 'virtual:pwa-register/react'
import { useInstallPrompt } from '../useDevice'

/**
 * Registra o service worker (que guarda o app para funcionar sem internet) e,
 * quando há versão nova publicada, oferece atualizar. O torneio em andamento fica salvo.
 */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW()

  if (needRefresh) {
    return (
      <div className="banner" role="status">
        <span>Há uma versão nova do app. O torneio em andamento continua salvo.</span>
        <div className="banner__actions">
          <button type="button" className="btn btn--primary" onClick={() => void updateServiceWorker(true)}>
            Atualizar
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setNeedRefresh(false)}>
            Depois
          </button>
        </div>
      </div>
    )
  }

  if (offlineReady) {
    return (
      <div className="banner" role="status">
        <span>Pronto: o app agora funciona sem internet.</span>
        <div className="banner__actions">
          <button type="button" className="btn btn--ghost" onClick={() => setOfflineReady(false)}>
            OK
          </button>
        </div>
      </div>
    )
  }

  return null
}

export function InstallCard() {
  const { canInstall, showIosHint, install } = useInstallPrompt()

  if (canInstall) {
    return (
      <section className="install">
        <div>
          <h2>Instalar o app</h2>
          <p className="muted">Abre direto da tela inicial, em tela cheia, e funciona sem internet.</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => void install()}>
          Instalar
        </button>
      </section>
    )
  }

  if (showIosHint) {
    return (
      <section className="install">
        <div>
          <h2>Instalar no iPhone ou iPad</h2>
          <p className="muted">
            No Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.
          </p>
        </div>
      </section>
    )
  }

  return null
}
