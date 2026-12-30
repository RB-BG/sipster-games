// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { StaticCard } from '@/cards/Card'
import { SUITS } from '@/engine/deck'
import { FINISH, HALFWAY, SIDE_CARDS, type GameState } from '@/engine/types'
import { suitSymbol } from '@sipster/core/cards/display'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'

/** Start (0) tot en met de finish. */
const COLUMNS = FINISH + 1
const percent = (position: number) => `${(position / COLUMNS) * 100}%`

/** De renbaan: boven de baankaarten, daaronder één baan per paard. */
export default function RaceTrack({ state }: { state: GameState }) {
  const strings = useStrings()
  return (
    <div className="w-full max-w-md">
      <div className="mb-1 grid" style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)` }}>
        {Array.from({ length: SIDE_CARDS }, (_, i) => (
          <div
            key={i}
            className={cn(
              'flex justify-center rounded-md py-0.5',
              state.sideDue && i === state.side.length && 'side-due',
            )}
            style={{ gridColumn: i + 2 }}
          >
            <StaticCard card={state.side[i]} faceDown={i >= state.side.length} size={40} />
          </div>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-xl bg-plum-800/80 ring-1 ring-white/10">
        <Line position={HALFWAY} label={strings.halfwayLabel} />
        <Line position={FINISH} label={strings.finishLabel} finish />
        <div className="pt-4">
          {SUITS.map((suit) => (
            <div
              key={suit}
              className={cn(
                'relative h-12 border-t border-white/10',
                state.winner === suit && 'bg-silk/25',
              )}
            >
              <div
                data-horse={suit}
                data-position={state.horses[suit]}
                role="img"
                aria-label={strings.horseAt(strings.suitName(suit), state.horses[suit])}
                className="absolute inset-y-0 flex items-center justify-center transition-[left] duration-500 ease-out"
                style={{ left: percent(state.horses[suit]), width: percent(1) }}
              >
                {/* De emoji kijkt naar links; de race gaat naar rechts. */}
                <span key={state.horses[suit]} className="gallop text-2xl leading-none">
                  🏇
                </span>
                <span
                  className={cn(
                    'absolute right-0 bottom-0.5 flex size-4 items-center justify-center rounded-full bg-card-face text-xs leading-none font-bold',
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
    </div>
  )
}

function Line({ position, label, finish }: { position: number; label: string; finish?: boolean }) {
  return (
    <div
      className={cn(
        'absolute inset-y-0 border-l-2',
        finish ? 'finish-line border-ivory/70' : 'border-dashed border-silk/50',
      )}
      style={{ left: percent(position), width: percent(1) }}
    >
      <span className="absolute top-0.5 left-1 text-[9px] whitespace-nowrap text-muted-foreground">
        {label}
      </span>
    </div>
  )
}
