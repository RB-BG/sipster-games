// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import Die, { type RollRequest } from '@/dice/Die'
import type { Die as DieValue } from '@/engine/types'
import { cryptoRollSource } from '@/engine/rng'

const rng = cryptoRollSource()
const VALUES: DieValue[] = [1, 2, 3, 4, 5, 6]

/** Dev-only speeltuin (/?dice): worp-animatie met instelbare uitkomst. */
export default function DiceLabScreen() {
  const [roll, setRoll] = useState<RollRequest | null>(null)
  const [settled, setSettled] = useState(true)

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 p-4">
      <Die roll={roll} initialValue={1} onSettled={() => setSettled(true)} />
      <div className="flex gap-2">
        {VALUES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setSettled(false)
              setRoll((prev) => ({ id: (prev?.id ?? 0) + 1, value, animSeed: rng.seed() }))
            }}
            className="size-11 rounded-lg bg-secondary text-secondary-foreground active:scale-95"
          >
            {value}
          </button>
        ))}
      </div>
      <p className="font-mono text-sm text-muted-foreground">{settled ? 'geland' : 'rolt'}</p>
    </main>
  )
}
