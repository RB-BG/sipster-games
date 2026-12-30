// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { type FxChange, type FxMoment, heavyMoment, sipShots } from '@sipster/core/fx/changes'
import type { GameState } from '@/engine/types'
import type { Strings } from '@/i18n/strings'

/** Wat er in beeld gebeurde, uit het verschil tussen twee weergaven; hooguit één klapper per zet. */
export function changeOf(before: GameState, after: GameState, strings: Strings): FxChange {
  return { shots: sipShots(before.players, after.players), moment: momentOf(before, after, strings) }
}

function momentOf(before: GameState, after: GameState, strings: Strings): FxMoment | null {
  const { fx } = strings
  if (after.winner && !before.winner) {
    return { text: `🏁 ${fx.winner(strings.suitName(after.winner))}`, tone: 'party' }
  }
  return heavyMoment(before.players, after.players, (name, n) => fx.heavy(name, strings.sips(n)))
}
