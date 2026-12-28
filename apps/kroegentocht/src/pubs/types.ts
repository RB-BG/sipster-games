// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Move, SubStates } from '@/engine/types'
import type { AnimRequest } from '@/store/gameStore'

export interface PubProps<G extends keyof SubStates> {
  sub: SubStates[G]
  anim: AnimRequest | null
  /** Naam van wie aan zet is. */
  actorName: string
  /** Mag dit toestel nu zetten? */
  canAct: boolean
  onMove: (move: Move) => void
}

export const PRIMARY =
  'rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground active:scale-95 disabled:opacity-50'
export const SECONDARY =
  'rounded-lg bg-secondary px-4 py-3 text-lg font-semibold text-secondary-foreground active:scale-95 disabled:opacity-50'
