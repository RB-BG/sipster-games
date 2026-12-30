// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { suitSymbol } from '@sipster/core/cards/display'
import { stake } from '@/engine/bets'
import type { PlayerState } from '@/engine/types'
import { cn } from '@/lib/utils'

interface PlayerChipProps {
  player: PlayerState
  /** Op deze speler wordt gewacht. */
  active: boolean
}

export default function PlayerChip({ player, active }: PlayerChipProps) {
  const { bet } = player
  return (
    <div
      data-chip={player.id}
      className={cn(
        'flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-xs',
        active ? 'chip-active bg-primary text-primary-foreground' : 'bg-card text-card-foreground',
        !player.connected && 'opacity-40 grayscale',
      )}
    >
      <span className="text-lg leading-none">{player.emoji}</span>
      <span className="max-w-20 truncate font-semibold">{player.name}</span>
      <span className="font-bold">
        {bet ? (
          <>
            {suitSymbol(bet.suit)} {stake(bet)}
            {bet.doubled && ' (x2)'}
          </>
        ) : (
          '–'
        )}
      </span>
      <span className={active ? 'opacity-80' : 'text-muted-foreground'}>
        <span className="font-bold">{player.raceSips}</span>/{player.sipsTotal}🍺
      </span>
    </div>
  )
}
