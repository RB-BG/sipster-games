// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { orderedDeck } from '@sipster/core/cards/deck'
import { mulberry32 } from '@sipster/core/seededRng'
import type { RunSource } from './rng'
import type { Die } from './types'

/** Testbron: vaste worpen eerst, daarna reproduceerbaar willekeurig. */
export function testSource(seed: number, script: Die[] = []): RunSource {
  const random = mulberry32(seed)
  const pick = (n: number) => Math.floor(random() * n)
  const queue = [...script]
  return {
    pick,
    roll: () => queue.shift() ?? ((pick(6) + 1) as Die),
    seed: () => pick(2 ** 31),
    shuffle() {
      const cards = orderedDeck()
      for (let i = cards.length - 1; i > 0; i--) {
        const j = pick(i + 1)
        ;[cards[i], cards[j]] = [cards[j], cards[i]]
      }
      return cards
    },
  }
}
