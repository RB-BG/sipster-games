// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import NewsList from '@/components/NewsList'
import { CHARMS } from '@/engine/charms'
import { CHARM_SLOTS, rerollPrice, sellPrice, targetsFor } from '@/engine/shop'
import type { CharmId, RunState, ShopAction } from '@/engine/types'
import { hapticDeal, hapticSlap } from '@/lib/haptics'
import { playBluff, playCoin, playDeal } from '@/lib/sound'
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

const SMALL = 'btn-3d rounded-lg px-3 py-2 text-sm font-bold disabled:opacity-40'

/** De namen klappen onder de charm uit, vaak net onder de rand. */
const scrollIntoSight = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' })

/** De nachtwinkel: onderdeel van de afrekening, zonder klok. */
export default function Shop({ state, myPlayerId, onAction, onBack, onDone, doneLabel, readyCount }: ShopProps) {
  const strings = useStrings()
  const [tab, setTab] = useState(state.players[0].id)
  const [using, setUsing] = useState<CharmId | null>(null)
  const playerId = myPlayerId ?? tab
  const player = state.players.find((p) => p.id === playerId)!
  const act = (action: ShopAction) => {
    onAction(playerId, action)
    if (action.t === 'REROLL') playDeal()
    else if (action.t === 'USE') playBluff()
    else playCoin(action.t === 'BUY' ? 0 : -5)
    if (action.t === 'USE') hapticSlap()
    else hapticDeal()
  }
  // De winkel heeft zijn eigen neonlicht.
  const { current } = state
  useEffect(() => {
    const { dataset } = document.documentElement
    dataset.game = 'winkel'
    return () => {
      dataset.game = current ?? ''
    }
  }, [current])
  const full = player.charms.length >= CHARM_SLOTS
  const reroll = rerollPrice(player)

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3">
      <div className="flex items-center justify-between">
        <h2 className="neon text-2xl font-black">🏪 {strings.shop.title}</h2>
        <motion.p
          key={`${playerId}-${player.coins}`}
          initial={{ scale: 1.5 }}
          animate={{ scale: 1 }}
          className="text-xl font-black text-glow"
          aria-label={strings.shop.coins(player.coins)}
        >
          {player.coins} 🪙
        </motion.p>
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

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto">
        {player.offer.map((charm, i) => {
          const { price } = CHARMS[charm]
          return (
            <CharmRow key={`${playerId}-${player.rerolls}-${charm}`} charm={charm} index={i}>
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
  index = 0,
  footer,
  children,
}: {
  charm: CharmId
  /** Plek in het aanbod: de kaarten worden één voor één gedeeld. */
  index?: number
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  const strings = useStrings()
  const [name, description] = strings.charms[charm]
  const { group, icon } = CHARMS[charm]
  return (
    <motion.div
      data-charm={charm}
      data-group={group}
      initial={{ y: 40, rotate: 4, opacity: 0 }}
      animate={{ y: 0, rotate: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24, delay: index * 0.08 }}
      className="charm rounded-xl px-3 py-2 text-ivory"
    >
      <div className="flex items-center gap-2">
        <span className="charm-icon text-2xl leading-none" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">
            {name} <span className="charm-group">{strings.shop.group[group]}</span>
          </p>
          <p className="text-xs opacity-85">{description}</p>
        </div>
        {children}
      </div>
      {footer}
    </motion.div>
  )
}
