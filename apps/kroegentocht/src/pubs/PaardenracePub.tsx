// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import Card from '@/cards/Card'
import GiveGrid from '@/components/GiveGrid'
import RaceTrack from '@/components/RaceTrack'
import { portion } from '@/engine/adapters/paardenrace'
import type { Move, PaardenraceState, Suit } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'
import { suitSymbol } from '@sipster/core/cards/display'
import { isWaitingFor, stake } from '@sipster/paardenrace/engine/bets'
import { SUITS } from '@sipster/paardenrace/engine/deck'
import { ACTIONS, PRIMARY, SECONDARY, type PubProps } from './types'
import { useCardFlip } from './useCardFlip'

export default function PaardenracePub({ sub, anim, actorName, canAct, onMove }: PubProps<'paardenrace'>) {
  const strings = useStrings()
  const flip = useCardFlip(anim)
  const chooser = sub.players.find((p) => isWaitingFor(sub, p))

  return (
    <>
      <RaceTrack state={sub} />
      {/* Bij het uitdelen zijn de knoppen belangrijker dan de inzetten. */}
      <ul className={cn('flex flex-wrap justify-center gap-1.5 text-xs text-ivory', sub.phase === 'payout' && 'hidden')}>
        {sub.players.map(
          ({ id, name, bet }) =>
            bet && (
              <li key={id} className="rounded-full bg-white/10 px-2.5 py-1">
                {name} <b>{suitSymbol(bet.suit)}</b> {bet.sips}
                {bet.doubled && '×2'}
              </li>
            ),
        )}
      </ul>
      {sub.phase !== 'betting' && (
        <div className="flex items-center gap-4">
          <Card flip={flip} faceDown={flip === null} size={64} />
          <p className="w-44 text-sm font-semibold text-ivory" aria-live="polite">
            {sub.winner
              ? strings.paardenrace.wins(strings.suitName(sub.winner))
              : sub.lastMove
                ? strings.paardenrace.moved(strings.suitName(sub.lastMove.suit), sub.lastMove.delta)
                : strings.paardenrace.ready}
          </p>
        </div>
      )}

      <div className={ACTIONS}>
        <p className="text-center font-bold text-glow-soft">
          {sub.phase === 'betting'
            ? strings.paardenrace.bet(actorName)
            : sub.phase === 'halfway' && chooser?.bet
              ? strings.paardenrace.double(actorName, strings.suitName(chooser.bet.suit))
              : sub.phase === 'payout' && chooser?.bet
                ? strings.giveTitle(actorName, strings.sips(portion(chooser.bet, chooser.toGive)))
                : strings.turnOf(actorName)}
        </p>
        {canAct && sub.phase === 'betting' && <BetPanel key={chooser?.id} max={sub.rules.maxInzet} onMove={onMove} />}
        {canAct && sub.phase === 'racing' && (
          <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'FLIP' })}>
            {sub.sideDue ? strings.paardenrace.flipSide : strings.flip}
          </button>
        )}
        {canAct && sub.phase === 'halfway' && chooser?.bet && <DoublePanel bet={chooser.bet} onMove={onMove} />}
        {canAct && sub.phase === 'payout' && chooser && (
          <GiveGrid players={sub.players} giverId={chooser.id} onGive={(targetId) => onMove({ t: 'GIVE', targetId })} />
        )}
      </div>
    </>
  )
}

function BetPanel({ max, onMove }: { max: number; onMove: (move: Move) => void }) {
  const strings = useStrings()
  const [suit, setSuit] = useState<Suit | null>(null)
  const [sips, setSips] = useState(1)
  return (
    <>
      <div className="grid grid-cols-4 gap-2">
        {SUITS.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={strings.suitName(s)}
            aria-pressed={suit === s}
            onClick={() => setSuit(s)}
            className={cn(
              'rounded-lg bg-card-face py-2 text-3xl leading-none active:scale-95',
              s === 'hearts' || s === 'diamonds' ? 'card-red' : 'card-black',
              suit === s ? 'ring-4 ring-glow' : suit && 'opacity-50',
            )}
          >
            {suitSymbol(s)}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            aria-label={strings.sips(n)}
            aria-pressed={sips === n}
            onClick={() => setSips(n)}
            className={cn('flex-1 rounded-lg py-2.5 font-bold', sips === n ? 'bg-beer text-night-950' : 'bg-secondary text-ivory')}
          >
            {/* Vanaf vier knoppen naast elkaar past het woord er niet meer bij. */}
            {max > 3 ? n : strings.sips(n)}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={PRIMARY}
        disabled={suit === null}
        onClick={() => suit && onMove({ t: 'BET', suit, sips })}
      >
        {suit ? strings.paardenrace.placeBet : strings.paardenrace.pickHorse}
      </button>
    </>
  )
}

function DoublePanel({
  bet,
  onMove,
}: {
  bet: NonNullable<PaardenraceState['players'][number]['bet']>
  onMove: (move: Move) => void
}) {
  const strings = useStrings()
  return (
    <div className="grid grid-cols-2 gap-2">
      {[false, true].map((double) => {
        const sips = stake({ ...bet, doubled: double })
        return (
          <button
            key={String(double)}
            type="button"
            onClick={() => onMove({ t: 'DOUBLE', double })}
            className={double ? PRIMARY : SECONDARY}
          >
            <span className="block">{double ? strings.paardenrace.doubleYes : strings.paardenrace.doubleNo}</span>
            <span className="block text-xs font-normal">{strings.paardenrace.atStake(sips * 2, sips)}</span>
          </button>
        )
      })}
    </div>
  )
}
