// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import NewsList from '@/components/NewsList'
import { CHARMS } from '@/engine/charms'
import { CHARM_SLOTS, rerollPrice, sellPrice, targetsFor } from '@/engine/shop'
import type { CharmId, RunState, ShopAction } from '@/engine/types'
import { cn } from '@/lib/utils'
import { PRIMARY, SECONDARY } from '@/pubs/types'
import { useStrings } from '@/store/localeStore'

interface ShopProps {
  state: RunState
  /** null = één telefoon: wissel zelf van speler. */
  myPlayerId: string | null
  onAction: (playerId: string, action: ShopAction) => void
  /** Terug naar de afrekening. */
  onBack: () => void
  /** Host en één telefoon: door naar de volgende kroeg. Gast: klaar. */
  onDone: () => void
  doneLabel: string
  readyCount: string | null
}

const SMALL = 'rounded-lg px-3 py-2 text-sm font-bold active:scale-95 disabled:opacity-40'

/** De namen klappen onder de charm uit, vaak net onder de rand. */
const scrollIntoSight = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' })

/** De nachtwinkel: onderdeel van de afrekening, zonder klok. */
export default function Shop({ state, myPlayerId, onAction, onBack, onDone, doneLabel, readyCount }: ShopProps) {
  const strings = useStrings()
  const [tab, setTab] = useState(state.players[0].id)
  const [using, setUsing] = useState<CharmId | null>(null)
  const playerId = myPlayerId ?? tab
  const player = state.players.find((p) => p.id === playerId)!
  const act = (action: ShopAction) => onAction(playerId, action)
  const full = player.charms.length >= CHARM_SLOTS
  const reroll = rerollPrice(player)

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-black text-glow-soft">🏪 {strings.shop.title}</h2>
        <p className="text-xl font-black text-glow" aria-label={strings.shop.coins(player.coins)}>
          {player.coins} 🪙
        </p>
      </div>
      {myPlayerId === null && (
        <div className="flex shrink-0 gap-1.5 overflow-x-auto pb-1">
          {state.players.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === tab}
              onClick={() => {
                setTab(p.id)
                setUsing(null)
              }}
              className={cn(
                'shrink-0 rounded-full px-3 py-2 text-sm font-semibold',
                p.id === tab ? 'bg-primary text-primary-foreground' : 'bg-card text-ivory',
              )}
            >
              {p.emoji} {p.name} {p.coins}
            </button>
          ))}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {player.offer.map((charm) => {
          const { price } = CHARMS[charm]
          return (
            <CharmRow key={charm} charm={charm}>
              <button
                type="button"
                aria-label={strings.shop.buy(strings.charms[charm][0], price)}
                disabled={full || player.coins < price}
                onClick={() => act({ t: 'BUY', charm })}
                className={cn(SMALL, 'bg-primary text-primary-foreground')}
              >
                {price} 🪙
              </button>
            </CharmRow>
          )
        })}
        <button
          type="button"
          disabled={player.coins < reroll}
          onClick={() => act({ t: 'REROLL', price: reroll })}
          className={cn(SMALL, 'self-center bg-secondary text-ivory')}
        >
          {strings.shop.reroll} · {reroll} 🪙
        </button>

        <h3 className="mt-1 text-sm font-bold text-glow-soft">
          {strings.shop.yours(player.charms.length, CHARM_SLOTS)}
          {full && <span className="font-normal text-muted-foreground"> · {strings.shop.full}</span>}
        </h3>
        {player.charms.map((charm) => {
          const { use } = CHARMS[charm]
          const targets = use === 'target' ? targetsFor(state, playerId, charm) : []
          return (
            <CharmRow
              key={charm}
              charm={charm}
              footer={
                using === charm && (
                  <div data-targets ref={scrollIntoSight} className="flex flex-wrap gap-1.5 pt-2">
                    {targets.map((id) => {
                      const target = state.players.find((p) => p.id === id)!
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            act({ t: 'USE', charm, targetId: id })
                            setUsing(null)
                          }}
                          className={cn(SMALL, 'bg-signal text-white')}
                        >
                          {target.emoji} {target.name}
                        </button>
                      )
                    })}
                  </div>
                )
              }
            >
              {use && (
                <button
                  type="button"
                  disabled={use === 'target' && targets.length === 0}
                  onClick={() =>
                    use === 'table'
                      ? act({ t: 'USE', charm, targetId: null })
                      : setUsing(using === charm ? null : charm)
                  }
                  className={cn(SMALL, 'bg-signal text-white')}
                >
                  {strings.shop.use}
                </button>
              )}
              <button
                type="button"
                aria-label={strings.shop.sell(strings.charms[charm][0], sellPrice(charm))}
                onClick={() => act({ t: 'SELL', charm })}
                className={cn(SMALL, 'bg-secondary text-ivory')}
              >
                +{sellPrice(charm)} 🪙
              </button>
            </CharmRow>
          )
        })}
        <NewsList news={state.news} players={state.players} />
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onBack} aria-label={strings.shop.back} className={cn(SECONDARY, 'px-5')}>
          ←
        </button>
        <button type="button" onClick={onDone} className={cn(PRIMARY, 'flex-1 px-2')}>
          {doneLabel}
        </button>
      </div>
      {readyCount && <p className="text-center text-xs text-muted-foreground">{readyCount}</p>}
    </section>
  )
}

function CharmRow({
  charm,
  footer,
  children,
}: {
  charm: CharmId
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  const [name, description] = useStrings().charms[charm]
  return (
    <div data-charm={charm} className="rounded-xl bg-card/80 px-3 py-2 text-ivory">
      <div className="flex items-center gap-2">
        <span className="text-2xl leading-none" aria-hidden>
          {CHARMS[charm].icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{name}</p>
          <p className="text-xs opacity-85">{description}</p>
        </div>
        {children}
      </div>
      {footer}
    </div>
  )
}
