// Copyright © 2026 Bussen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { FxChange } from '@sipster/core/fx/changes'
import type { GameState } from '@/engine/types'

/** Elke nieuwe slok vliegt naar de drinker; de klappers zelf komen uit ScorePop. */
export function changeOf(before: GameState, after: GameState): FxChange {
  return {
    moment: null,
    shots: after.sipsLog
      .slice(before.sipsLog.length)
      .map(({ playerId, amount }) => ({ playerId, label: `+${amount}` })),
  }
}
