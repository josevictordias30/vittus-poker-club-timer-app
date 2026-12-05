// Liga a lógica do torneio ao React: guarda o estado, salva no aparelho e atualiza o relógio.

import { useCallback, useEffect, useRef, useState } from 'react'
import { alertAfterChange, type AlertKind } from './tournament/alerts'
import * as engine from './tournament/engine'
import type { NewTournamentOptions, TournamentState } from './tournament/engine'
import { clearTournament, loadTournament, saveTournament } from './tournament/storage'

/** Horário atual, atualizado a cada `intervalMs`. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

type Action = (state: TournamentState, now: number) => TournamentState

export function useTournament(onAlert: (kind: AlertKind) => void) {
  const [state, setState] = useState<TournamentState | null>(() => loadTournament())

  const previous = useRef(state)
  const alertRef = useRef(onAlert)
  useEffect(() => {
    alertRef.current = onAlert
  }, [onAlert])
  useEffect(() => {
    const kind = alertAfterChange(previous.current, state)
    previous.current = state
    if (kind) alertRef.current(kind)
  }, [state])

  // Só o torneio em andamento fica salvo; ao terminar (ou ser encerrado), o dado é apagado.
  useEffect(() => {
    if (state && state.phase !== 'finished') saveTournament(state)
    else clearTournament()
  }, [state])

  const run = useCallback((action: Action) => {
    setState((s) => (s ? action(s, Date.now()) : s))
  }, [])

  return {
    state,
    start: useCallback(
      (options: Omit<NewTournamentOptions, 'now'>) =>
        setState(engine.createTournament({ ...options, now: Date.now() })),
      [],
    ),
    nextHand: useCallback(() => run(engine.nextHand), [run]),
    undo: useCallback(() => run(engine.undo), [run]),
    endBreak: useCallback(() => run(engine.endBreak), [run]),
    eliminatePlayer: useCallback(() => run(engine.eliminatePlayer), [run]),
    reset: useCallback(() => setState(null), []),
  }
}
