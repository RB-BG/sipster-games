// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { type FxChange, type FxMoment, heavyMoment, sipShots } from '@sipster/core/fx/changes'
import type { GameState } from '@/engine/types'
import type { Strings } from '@/i18n/strings'

/** Wat er in beeld gebeurde, uit het verschil tussen twee weergaven; hooguit één klapper per zet. */
export function changeOf(before: GameState, after: GameState, strings: Strings): FxChange {
  return { shots: sipShots(before.players, after.players), moment: momentOf(before, after, strings) }
}

function momentOf(before: GameState, after: GameState, strings: Strings): FxMoment | null {
  const { fx } = strings
  const was = (id: string) => before.players.find((p) => p.id === id)
  const free = after.players.find((p) => p.laps > (was(p.id)?.laps ?? p.laps))
  if (free) return { text: `🏖️ ${strings.leftOcean(free.name)}`, tone: 'party' }
  const heavy = heavyMoment(before.players, after.players, (name, n) => fx.heavy(name, strings.sips(n)))
  if (heavy) return heavy
  const deeper = after.players.find((p) => p.level > (was(p.id)?.level ?? p.level))
  return deeper ? { text: `🌊 ${fx.water(deeper.name, strings.levels[deeper.level])}`, tone: 'splash' } : null
}
