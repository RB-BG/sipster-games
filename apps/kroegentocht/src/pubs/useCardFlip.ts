// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import type { FlipRequest } from '@/cards/Card'
import type { AnimRequest } from '@/store/gameStore'

/** De kaart van dit bezoek; een kaart van een vorig bezoek draait niet opnieuw. */
export function useCardFlip(anim: AnimRequest | null): FlipRequest | null {
  const [openedAt] = useState(anim?.id ?? 0)
  if (!anim || anim.id <= openedAt || anim.anim.kind !== 'card') return null
  return { id: anim.id, card: anim.anim.card, animSeed: anim.anim.seed }
}
