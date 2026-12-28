// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { StaticCard } from '@/cards/Card'
import type { PaardenraceState } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'
import { suitSymbol } from '@sipster/core/cards/display'
import { SUITS } from '@sipster/paardenrace/engine/deck'
import { FINISH, HALFWAY, SIDE_CARDS } from '@sipster/paardenrace/engine/types'

/** Start (0) tot en met de finish. */
const COLUMNS = FINISH + 1
const percent = (position: number) => `${(position / COLUMNS) * 100}%`

/** De renbaan: boven de baankaarten, daaronder één baan per paard. */
export default function RaceTrack({ state }: { state: PaardenraceState }) {
  const strings = useStrings()
  return (
    <div className="w-full max-w-md shrink-0">
      <div className="mb-1 grid" style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)` }}>
        {Array.from({ length: SIDE_CARDS }, (_, i) => (
          <div
            key={i}
            className={cn('flex justify-center rounded-md py-0.5', state.sideDue && i === state.side.length && 'side-due')}
            style={{ gridColumn: i + 2 }}
          >
            <StaticCard card={state.side[i]} faceDown={i >= state.side.length} size={30} />
          </div>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-xl bg-night-950/50 ring-1 ring-white/10">
        <div
          className="absolute inset-y-0 border-l-2 border-dashed border-glow/50"
          style={{ left: percent(HALFWAY), width: percent(1) }}
        />
        <div
          className="finish-line absolute inset-y-0 border-l-2 border-ivory/70"
          style={{ left: percent(FINISH), width: percent(1) }}
        />
        {SUITS.map((suit) => (
          <div
            key={suit}
            className={cn('relative h-9 border-t border-white/10 first:border-t-0', state.winner === suit && 'bg-glow/25')}
          >
            <div
              data-horse={suit}
              role="img"
              aria-label={strings.paardenrace.horseAt(strings.suitName(suit), state.horses[suit])}
              className="absolute inset-y-0 flex items-center justify-center transition-[left] duration-500 ease-out"
              style={{ left: percent(state.horses[suit]), width: percent(1) }}
            >
              {/* De emoji kijkt naar links; de race gaat naar rechts. */}
              <span key={state.horses[suit]} className="gallop text-xl leading-none">🏇</span>
              <span
                className={cn(
                  'absolute right-0 bottom-0 flex size-4 items-center justify-center rounded-full bg-card-face text-xs leading-none font-bold',
                  suit === 'hearts' || suit === 'diamonds' ? 'card-red' : 'card-black',
                )}
              >
                {suitSymbol(suit)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
