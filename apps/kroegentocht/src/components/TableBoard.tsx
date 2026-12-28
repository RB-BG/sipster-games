// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { rankLabel, suitSymbol } from '@sipster/core/cards/display'
import { RANKS, SUITS } from '@sipster/core/cards/deck'
import type { Hint } from '@sipster/dealer/engine/types'
import { fitsHint } from '@sipster/dealer/engine/validate'
import type { Card, Rank } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'

interface TableBoardProps {
  /** De open kaarten. */
  table: Card[]
  hint: Hint | null
  selected: Rank | null
  /** Ontbreekt als dit toestel nu niet mag raden. */
  onSelect?: (rank: Rank) => void
}

/** De open kaarten per waarde; voor wie mag raden is het meteen het toetsenbord. */
export default function TableBoard({ table, hint, selected, onSelect }: TableBoardProps) {
  const strings = useStrings()
  return (
    <div className="grid w-full max-w-md grid-cols-7 gap-1.5">
      {RANKS.map((rank) => {
        const played = SUITS.filter((suit) => table.some((c) => c.rank === rank && c.suit === suit))
        const possible = fitsHint(hint, rank)
        return (
          <button
            key={rank}
            type="button"
            disabled={!onSelect || !possible}
            aria-pressed={selected === rank}
            aria-label={strings.playedOf(strings.rankName(rank), played.length)}
            onClick={() => onSelect?.(rank)}
            className={cn(
              'flex h-15 flex-col items-center justify-center gap-0.5 rounded-lg bg-card-face text-ink transition-transform',
              onSelect && possible && 'active:scale-95',
              !possible && 'opacity-25',
              possible && played.length === 4 && 'opacity-50',
              selected === rank && 'ring-4 ring-signal',
            )}
          >
            <span className="text-xl leading-none font-bold">{rankLabel(rank)}</span>
            <span className="grid grid-cols-2 gap-x-1 text-[11px] leading-none" aria-hidden>
              {SUITS.map((suit) => (
                <span
                  key={suit}
                  className={cn(
                    suit === 'hearts' || suit === 'diamonds' ? 'card-red' : 'card-black',
                    !played.includes(suit) && 'opacity-15',
                  )}
                >
                  {suitSymbol(suit)}
                </span>
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
