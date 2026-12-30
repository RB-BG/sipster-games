// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { type FxChange, type FxMoment, heavyMoment, sipShots } from '@sipster/core/fx/changes'
import type { GameState } from '@/engine/types'
import type { Strings } from '@/i18n/strings'

/** Wat er in beeld gebeurde, uit het verschil tussen twee weergaven; hooguit één klapper per zet. */
export function changeOf(before: GameState, after: GameState, strings: Strings): FxChange {
  return { shots: sipShots(before.players, after.players), moment: momentOf(before, after, strings) }
}

function momentOf(before: GameState, after: GameState, strings: Strings): FxMoment | null {
  const { fx } = strings
  const heavy = heavyMoment(before.players, after.players, (name, n) => fx.heavy(name, strings.sips(n)))
  if (heavy) return heavy
  const dealer = after.players.find((p) => p.id === after.dealerId)
  const changed = before.dealerId !== null && before.dealerId !== after.dealerId
  return dealer && changed ? { text: `🎩 ${fx.deler(dealer.name)}`, tone: 'honour' } : null
}
