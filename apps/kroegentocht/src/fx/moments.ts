// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { statusesOf } from '@/engine/effects'
import type { Anim, RunState } from '@/engine/types'

/** Een gebeurtenis die een klapper in beeld verdient. */
export type Moment =
  | { kind: 'mex' }
  | { kind: 'winner'; suit: string }
  | { kind: 'heavy'; playerId: string; amount: number }
  | { kind: 'ridder'; playerId: string }
  | { kind: 'water'; playerId: string; level: number }
  | { kind: 'empty' }
  | { kind: 'deler'; playerId: string }
  | { kind: 'chain'; count: number }

/** Vanaf zoveel slokken in één zet is het een dreun. */
const HEAVY = 5
const SEEPED = ['water', 'ridder', 'deler', 'maatje', 'zwaan']

/**
 * Wat er net gebeurde, uit het verschil tussen twee weergaven. Hooguit één moment per zet,
 * het bijzonderste eerst; anders is alles een klapper en dus niets.
 */
export function momentOf(before: RunState, after: RunState, anim: Anim | null): Moment | null {
  if (before.round !== after.round || before.phase !== 'playing' || !before.games || !after.games) return null

  if (after.current === 'mexxen' && before.games.mexxen.phase === 'playing' && anim?.kind === 'dice') {
    const values = anim.dice.map((d) => d.value).sort()
    if (values.length === 2 && values[0] === 1 && values[1] === 2) return { kind: 'mex' }
  }

  const { winner } = after.games.paardenrace
  if (winner && !before.games.paardenrace.winner) return { kind: 'winner', suit: winner }

  const fresh = after.sips.slice(before.sips.length)
  const totals = new Map<string, number>()
  for (const { playerId, amount } of fresh) totals.set(playerId, (totals.get(playerId) ?? 0) + amount)
  const [worst] = [...totals].sort((a, b) => b[1] - a[1])
  if (worst && worst[1] >= HEAVY) return { kind: 'heavy', playerId: worst[0], amount: worst[1] }

  for (const { id } of after.players) {
    const was = statusesOf(before.games, id)
    const is = statusesOf(after.games, id)
    if (is.ridder && !was.ridder) return { kind: 'ridder', playerId: id }
    if (is.water > was.water) return { kind: 'water', playerId: id, level: is.water }
  }

  const { glasses } = after.games.kaputt
  if (before.games.kaputt.glasses.some((sips, i) => sips > 0 && glasses[i] === 0)) return { kind: 'empty' }

  const { dealerId } = after.games.dealer
  if (dealerId && dealerId !== before.games.dealer.dealerId) return { kind: 'deler', playerId: dealerId }

  const count = fresh.filter((s) => s.amount > 0 && SEEPED.includes(s.cause.kind)).length
  return count >= 2 ? { kind: 'chain', count } : null
}
