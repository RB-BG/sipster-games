// Copyright © 2026 Yaniv. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { FxChange, FxMoment } from '@sipster/core/fx/changes'
import type { GameState, PlayerState } from '@/engine/types'
import type { Strings } from '@/i18n/strings'

/** Wat er in beeld gebeurde, uit het verschil tussen twee weergaven; hooguit één klapper per zet. */
export function changeOf(before: GameState, after: GameState, strings: Strings): FxChange {
  const was = (p: PlayerState) => before.players.find((b) => b.id === p.id) ?? p
  const settling = before.phase === 'roundEnd' && after.phase === 'roundEnd'
  const bak = settling ? after.players.find((p) => p.score < was(p).score && p.sips === was(p).sips) : undefined
  const shots = after.players
    .filter((p) => p.sips > was(p).sips)
    .map((p) => ({ playerId: p.id, label: `+${p.sips - was(p).sips}` }))
  if (bak) shots.push({ playerId: bak.id, label: '🍺' })
  return { shots, moment: momentOf(before, after, bak, strings) }
}

function momentOf(
  before: GameState,
  after: GameState,
  bak: PlayerState | undefined,
  { fx, yousef }: Strings,
): FxMoment | null {
  if (bak) return { text: `🍺 ${fx.bak(bak.name)}`, tone: 'heavy' }
  if (after.roundResult && !before.roundResult) {
    return after.roundResult.assaf
      ? { text: `💥 ${yousef.assaf}`, tone: 'heavy' }
      : { text: `🃏 ${yousef.clean}`, tone: 'party' }
  }
  const caller = after.players.find((p) => p.id === after.finalTurns?.callerId)
  return caller && !before.finalTurns ? { text: `🃏 ${yousef.called(caller.name)}!`, tone: 'honour' } : null
}
