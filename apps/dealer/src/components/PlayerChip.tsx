// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { PlayerState } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'

interface PlayerChipProps {
  player: PlayerState
  /** Deze speler moet raden. */
  active: boolean
  dealer: boolean
}

export default function PlayerChip({ player, active, dealer }: PlayerChipProps) {
  const strings = useStrings()
  return (
    <div
      data-chip={player.id}
      className={cn(
        'flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-xs',
        active ? 'chip-active bg-primary text-primary-foreground' : 'bg-card text-card-foreground',
        dealer && 'ring-2 ring-ember',
        !player.connected && 'opacity-40 grayscale',
      )}
    >
      <span className="text-lg leading-none">
        {player.emoji}
        {dealer && (
          <span className="text-sm" role="img" aria-label={strings.dealerBadge}>
            🎩
          </span>
        )}
      </span>
      <span className="max-w-20 truncate font-semibold">{player.name}</span>
      <span className="font-bold">{player.sipsTotal}🍺</span>
    </div>
  )
}
