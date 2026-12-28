// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import { createGame, reduce } from '@/engine/reducer'
import { cryptoRollSource } from '@/engine/rng'
import type { Command, EngineEvent, ErrorCode, GameState } from '@/engine/types'

const EMOJI = ['🎲', '🍺', '😎', '🦊', '🐙', '🍀', '🌶️', '🫠']

const rng = cryptoRollSource()

/**
 * Dev-only speeltuin (/?debug) om de engine zonder game-UI te bespelen.
 * Bewust kaal: knoppen + JSON, geen productie-styling.
 */
export default function DebugScreen() {
  const [state, setState] = useState<GameState>(() =>
    createGame({ id: 'p1', name: 'Speler 1', emoji: EMOJI[0] }),
  )
  const [error, setError] = useState<ErrorCode | null>(null)
  const [log, setLog] = useState<string[]>([])

  function dispatch(cmd: Command) {
    const result = reduce(state, cmd, rng)
    setError(result.error ?? null)
    if (result.error) return
    setState(result.state)
    setLog((prev) => [...prev.slice(-14), ...result.events.map((e) => beschrijfEvent(e))])
  }

  const { turn } = state
  const actorId = turn?.playerId ?? state.hostId

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 p-4 font-mono text-sm">
      <h1 className="text-xl font-bold text-reed">Vijveren engine-debug</h1>

      <section className="flex flex-wrap gap-2">
        {state.phase === 'lobby' && (
          <>
            <DebugButton
              label="+ speler"
              onClick={() => {
                const n = state.players.length + 1
                dispatch({
                  t: 'ADD_PLAYER',
                  profile: { id: `p${n}`, name: `Speler ${n}`, emoji: EMOJI[(n - 1) % EMOJI.length] },
                })
              }}
            />
            <DebugButton label="start" onClick={() => dispatch({ t: 'START_GAME' })} />
          </>
        )}

        {state.phase === 'playing' && (
          <>
            <DebugButton
              label={`gooi (${actorId})`}
              onClick={() => dispatch({ t: 'ROLL', playerId: actorId })}
            />
            <DebugButton label="forfeit" onClick={() => dispatch({ t: 'FORFEIT_TURN' })} />
          </>
        )}

        {state.phase === 'playing' && (
          <DebugButton label="einde" onClick={() => dispatch({ t: 'END_GAME' })} />
        )}
      </section>

      <p className="text-reed-soft">niveaus: {state.players.map((p) => p.level).join(' | ')}</p>
      {error && <p className="text-destructive">⚠ {error}</p>}

      {log.length > 0 && (
        <ul className="text-muted-foreground">
          {log.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}

      <pre className="overflow-x-auto rounded-lg bg-moss-950 p-3 text-xs">
        {JSON.stringify(state, null, 2)}
      </pre>
    </main>
  )
}

function DebugButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md bg-secondary px-3 py-1.5 text-secondary-foreground active:scale-95"
    >
      {label}
    </button>
  )
}

function beschrijfEvent(e: EngineEvent): string {
  switch (e.t) {
    case 'DICE_ROLLED':
      return `worp: ${e.dice.join(' + ')}`
    case 'PHASE_CHANGED':
      return `fase → ${e.phase}`
  }
}
