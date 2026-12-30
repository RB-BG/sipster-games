// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { FxMoment } from '@sipster/core/fx/changes'
import CoreFxLayer from '@sipster/core/fx/FxLayer'
import { SIP_ICON } from '@/components/sipIcon'
import type { RunState, Suit } from '@/engine/types'
import type { AnimRequest } from '@/store/gameStore'
import { useStrings } from '@/store/localeStore'
import { momentOf, type Moment } from './moments'

const TONE: Record<Moment['kind'], FxMoment['tone']> = {
  mex: 'party',
  winner: 'party',
  heavy: 'heavy',
  ridder: 'honour',
  deler: 'honour',
  water: 'splash',
  empty: 'plain',
  chain: 'plain',
}

/** Vertaalt de tocht naar de gedeelde effectenlaag: elke slok met zijn eigen oorzaak als icoon. */
export default function FxLayer({ state, anim }: { state: RunState; anim: AnimRequest | null }) {
  const strings = useStrings()
  return (
    <CoreFxLayer
      view={state}
      animId={anim?.id}
      diff={(before, after, animated) => {
        const moment = momentOf(before, after, animated && anim ? anim.anim : null)
        const fresh =
          before.round === after.round && after.phase === 'playing' ? after.sips.slice(before.sips.length) : []
        return {
          moment: moment && { text: describe(moment, after), tone: TONE[moment.kind] },
          shots: fresh
            .filter((s) => s.amount > 0 || s.saved > 0)
            .map((s) => ({
              playerId: s.playerId,
              byId: s.byId,
              icon: SIP_ICON[s.cause.kind],
              label: s.amount > 0 ? `+${s.amount}` : strings.fx.blocked,
            })),
        }
      }}
    />
  )

  function describe(moment: Moment, state: RunState): string {
    const nameOf = (id: string) => state.players.find((p) => p.id === id)?.name ?? ''
    const fx = strings.fx
    switch (moment.kind) {
      case 'mex':
        return `🎲 ${fx.mex}`
      case 'winner':
        return `🏁 ${fx.winner(strings.suitName(moment.suit as Suit))}`
      case 'heavy':
        return `💥 ${fx.heavy(nameOf(moment.playerId), strings.sips(moment.amount))}`
      case 'ridder':
        return `🛡️ ${fx.ridder(nameOf(moment.playerId))}`
      case 'water':
        return `🌊 ${fx.water(nameOf(moment.playerId), strings.levels[moment.level])}`
      case 'empty':
        return `🍺 ${fx.empty}`
      case 'deler':
        return `🎩 ${fx.deler(nameOf(moment.playerId))}`
      case 'chain':
        return `⛓️ ${fx.chain(moment.count)}`
    }
  }
}
