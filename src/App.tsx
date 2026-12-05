import { useCallback, useEffect, useRef, useState } from 'react'
import { BreakScreen } from './screens/BreakScreen'
import { FinishedScreen } from './screens/FinishedScreen'
import { UpdateBanner } from './screens/InstallAndUpdate'
import { MainScreen } from './screens/MainScreen'
import { SetupScreen } from './screens/SetupScreen'
import { TableControls } from './screens/TableControls'
import { loadSoundEnabled, playAlert, saveSoundEnabled, unlockAudio } from './sound'
import type { AlertKind } from './tournament/alerts'
import { breakRemainingMs } from './tournament/engine'
import { useFullscreen, useWakeLock } from './useDevice'
import { useNow, useTournament } from './useTournament'

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(loadSoundEnabled)
  const onAlert = useCallback(
    (kind: AlertKind) => {
      if (soundEnabled) playAlert(kind)
    },
    [soundEnabled],
  )
  const t = useTournament(onAlert)
  const now = useNow(1000)
  const { state } = t

  const inProgress = !!state && state.phase !== 'finished'
  const screenOn = useWakeLock(inProgress)
  const fullscreen = useFullscreen()

  // O navegador só toca som depois de um toque na tela.
  useEffect(() => {
    document.addEventListener('pointerdown', unlockAudio)
    return () => document.removeEventListener('pointerdown', unlockAudio)
  }, [])

  // Alerta quando o cronômetro do intervalo chega a zero (uma vez; não toca ao reabrir o app).
  const breakOver = state?.phase === 'break' && breakRemainingMs(state, now) === 0
  const wasBreakOver = useRef<boolean | null>(null)
  useEffect(() => {
    if (wasBreakOver.current === false && breakOver) onAlert('breakOver')
    wasBreakOver.current = breakOver
  }, [breakOver, onAlert])

  const controls = (
    <TableControls
      soundEnabled={soundEnabled}
      onToggleSound={() => {
        const next = !soundEnabled
        setSoundEnabled(next)
        saveSoundEnabled(next)
        if (next) playAlert('lastHand')
      }}
      fullscreen={fullscreen}
      screenOn={screenOn}
    />
  )

  let screen
  if (!state) {
    screen = <SetupScreen onStart={t.start} />
  } else if (state.phase === 'break') {
    screen = (
      <BreakScreen
        state={state}
        now={now}
        onEndBreak={t.endBreak}
        onUndo={t.undo}
        onEndTournament={t.reset}
        onExtendBreak={t.extendBreak}
        controls={controls}
      />
    )
  } else if (state.phase === 'finished') {
    screen = <FinishedScreen state={state} now={now} onUndo={t.undo} onNewTournament={t.reset} />
  } else {
    screen = (
      <MainScreen
        state={state}
        now={now}
        onNextHand={t.nextHand}
        onUndo={t.undo}
        onEliminate={t.eliminatePlayer}
        onEndTournament={t.reset}
        onSetTotalHands={t.setTotalHands}
        onPauseClock={t.pauseClock}
        onResumeClock={t.resumeClock}
        controls={controls}
      />
    )
  }

  return (
    <>
      {screen}
      <UpdateBanner />
    </>
  )
}
