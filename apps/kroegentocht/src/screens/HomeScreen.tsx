// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import { BookOpen, Play, Smartphone, Users } from 'lucide-react'
import LocaleSwitch from '@/components/LocaleSwitch'
import { stageOf } from '@/engine/reducer'
import { loadRun } from '@/lib/storage'
import { useStrings } from '@/store/localeStore'
import { useGameStore } from '@/store/gameStore'
import { useNetStore } from '@/store/netStore'

export default function HomeScreen() {
  const strings = useStrings()
  const setScreen = useGameStore((s) => s.setScreen)
  const resumeHotseat = useGameStore((s) => s.resumeHotseat)
  const hostLobby = useNetStore((s) => s.hostLobby)
  const connecting = useNetStore((s) => s.status === 'connecting')
  const netError = useNetStore((s) => s.netError)
  const [saved] = useState(loadRun)

  function resume() {
    if (!saved) return
    if (saved.hotseat) resumeHotseat(saved)
    else void hostLobby(saved.players.find((p) => p.id === saved.hostId)!, saved)
  }

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-8 px-6 pt-safe pb-safe text-center">
      <div className="absolute right-[calc(1rem+env(safe-area-inset-right))] top-[calc(1rem+env(safe-area-inset-top))]">
        <LocaleSwitch />
      </div>
      <div className="flex flex-col items-center gap-3">
        <span className="text-6xl leading-none" aria-hidden>
          🍻
        </span>
        <h1 className="font-heading text-5xl font-bold tracking-tight text-ivory">
          {strings.appName}
        </h1>
        <p className="text-lg text-muted-foreground">{strings.tagline}</p>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-3">
        {saved && (
          <button
            type="button"
            onClick={resume}
            disabled={connecting}
            className="flex flex-col items-center rounded-lg border-2 border-glow px-8 py-2 font-semibold text-glow-soft active:scale-95 disabled:opacity-50"
          >
            <span className="flex items-center gap-2 text-lg">
              <Play className="size-5" />
              {connecting ? strings.connecting : strings.continueRun}
            </span>
            <span className="text-xs opacity-80">
              {strings.roundLabel(stageOf(saved.round), saved.round)} · {saved.players.map((p) => p.name).join(', ')}
            </span>
          </button>
        )}
        {netError && <p className="text-sm text-destructive">{netError}</p>}
        <button
          type="button"
          onClick={() => setScreen('host')}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-8 py-3 text-lg font-semibold text-primary-foreground shadow-lg transition-transform active:scale-95"
        >
          <Users className="size-5" />
          {strings.createTable}
        </button>
        <button
          type="button"
          onClick={() => setScreen('join')}
          className="rounded-lg bg-secondary px-8 py-3 text-lg font-semibold text-secondary-foreground shadow-lg transition-transform active:scale-95"
        >
          {strings.joinTable}
        </button>
        <button
          type="button"
          onClick={() => setScreen('setup')}
          className="flex items-center justify-center gap-2 rounded-lg bg-secondary px-8 py-3 text-lg font-semibold text-secondary-foreground shadow-lg transition-transform active:scale-95"
        >
          <Smartphone className="size-5" />
          {strings.hotseat}
        </button>
        <button
          type="button"
          onClick={() => setScreen('rules')}
          className="mt-1 flex items-center justify-center gap-2 text-sm text-muted-foreground transition-colors active:text-ivory"
        >
          <BookOpen className="size-4" />
          {strings.rulesExplainTitle}
        </button>
      </div>
    </main>
  )
}
