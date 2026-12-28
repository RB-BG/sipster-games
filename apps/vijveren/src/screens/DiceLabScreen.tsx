// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import Dice, { type RollRequest } from '@/dice/Dice'
import { cryptoRollSource } from '@/engine/rng'
import { scoreRoll } from '@/engine/score'
import type { DicePair } from '@/engine/types'

const rng = cryptoRollSource()
const ROLLS: DicePair[] = [[5, 5], [6, 4], [5, 2], [2, 3], [1, 4], [1, 2]]

/** Dev-only speeltuin (/?dice): worp-animatie met instelbare uitkomst. */
export default function DiceLabScreen() {
  const [roll, setRoll] = useState<RollRequest | null>(null)
  const [settled, setSettled] = useState(true)

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 p-4">
      <Dice roll={roll} initial={[1, 1]} onSettled={() => setSettled(true)} />
      <div className="flex flex-wrap justify-center gap-2">
        {ROLLS.map((dice) => (
          <button
            key={dice.join()}
            type="button"
            onClick={() => {
              setSettled(false)
              setRoll((prev) => ({ id: (prev?.id ?? 0) + 1, dice, animSeed: rng.seed() }))
            }}
            className="rounded-lg bg-secondary px-3 py-2 text-secondary-foreground active:scale-95"
          >
            {dice.join(' + ')}
          </button>
        ))}
      </div>
      <p className="font-mono text-sm text-muted-foreground">
        {settled ? (roll ? `${scoreRoll(roll.dice)} punten` : 'klaar') : 'rolt'}
      </p>
    </main>
  )
}
