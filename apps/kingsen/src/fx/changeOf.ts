// Copyright © 2026 Kingsen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { type FxChange, type FxMoment, sipShots } from '@sipster/core/fx/changes'
import type { GameState } from '@/engine/types'
import type { Strings } from '@/i18n/strings'

/** Wat er in beeld gebeurde, uit het verschil tussen twee weergaven; hooguit één klapper per zet. */
export function changeOf(before: GameState, after: GameState, strings: Strings): FxChange {
  return { shots: sipShots(before.players, after.players), moment: momentOf(before, after, strings) }
}

function momentOf(before: GameState, after: GameState, strings: Strings): FxMoment | null {
  const { fx } = strings
  if (after.kingsDrawn > before.kingsDrawn) {
    return after.phase === 'ended'
      ? { text: `👑 ${fx.lastKing}`, tone: 'party' }
      : { text: `👑 ${fx.king(after.kingsDrawn)}`, tone: 'honour' }
  }
  // Een regel met tekst is een vrije regel; zonder tekst is het een rol (duim- of vraagmeester).
  const role = after.activeRules.find((r) => r.id >= before.nextRuleId && r.text.length === 0)
  const holder = after.players.find((p) => p.id === role?.byPlayerId)
  if (!role || !holder) return null
  return { text: `${strings.roleBadge(role.rank)} ${fx.role(holder.name, strings.cardName(role.rank))}`, tone: 'honour' }
}
