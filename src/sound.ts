// Sons dos alertas, gerados no próprio navegador (Web Audio): não dependem de arquivos nem de internet.
// O navegador só libera o áudio depois de um toque na tela; por isso `unlockAudio` roda em todo clique.

import type { AlertKind } from './tournament/alerts'

const SOUND_KEY = 'vittus-poker-club:som'

interface Note {
  freq: number
  /** Início, em segundos a partir de agora. */
  at: number
  duration: number
}

/** Cada alerta tem um desenho próprio, para reconhecer de longe sem olhar a tela. */
const PATTERNS: Record<AlertKind, Note[]> = {
  // Duas batidas curtas: "atenção, última mão".
  lastHand: [
    { freq: 880, at: 0, duration: 0.12 },
    { freq: 880, at: 0.2, duration: 0.12 },
  ],
  // Três notas subindo: "subiu o nível".
  levelUp: [
    { freq: 523.25, at: 0, duration: 0.18 },
    { freq: 659.25, at: 0.2, duration: 0.18 },
    { freq: 783.99, at: 0.4, duration: 0.4 },
  ],
  // Sino longo descendo: "intervalo".
  break: [
    { freq: 783.99, at: 0, duration: 0.5 },
    { freq: 659.25, at: 0.45, duration: 0.5 },
    { freq: 523.25, at: 0.9, duration: 0.9 },
  ],
  // Chamada para voltar à mesa: "o intervalo acabou".
  breakOver: [
    { freq: 659.25, at: 0, duration: 0.2 },
    { freq: 659.25, at: 0.25, duration: 0.2 },
    { freq: 987.77, at: 0.5, duration: 0.6 },
  ],
}

let context: AudioContext | null = null

function getContext(): AudioContext | null {
  if (context) return context
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  context = new Ctor()
  return context
}

/** Libera o áudio. Chamar dentro de um clique ou toque. */
export function unlockAudio(): void {
  const ctx = getContext()
  if (ctx && ctx.state === 'suspended') void ctx.resume()
}

/**
 * Vibração de cada alerta (ms: vibra, pausa, vibra...). Funciona no Android;
 * o Safari do iPhone não permite vibrar pelo navegador, então lá fica só o som.
 */
const VIBRATIONS: Record<AlertKind, number[]> = {
  lastHand: [120, 120, 120],
  levelUp: [200, 100, 200, 100, 400],
  break: [600, 200, 600],
  breakOver: [200, 120, 200, 120, 600],
}

/** Toca o alerta e vibra o aparelho (quando ele permite). */
export function playAlert(kind: AlertKind): void {
  try {
    navigator.vibrate?.(VIBRATIONS[kind])
  } catch {
    // Alguns navegadores recusam a vibração sem um toque recente: o som continua.
  }
  playSound(kind)
}

function playSound(kind: AlertKind): void {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  const start = ctx.currentTime + 0.02
  for (const note of PATTERNS[kind]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.value = note.freq
    const t0 = start + note.at
    const t1 = t0 + note.duration
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(0.6, t0 + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t1)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t1 + 0.02)
  }
}

export function loadSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off')
  } catch {
    // Sem armazenamento: a preferência vale só até fechar o app.
  }
}
