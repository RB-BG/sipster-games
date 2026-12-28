// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Statuses } from '@/engine/effects'
import type { PlayerState } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'

interface PlayerChipProps {
  player: PlayerState
  statuses: Statuses
  active: boolean
  /** Slokken deze ronde. */
  roundSips: number
}

/** Speler met alles wat hij uit andere kroegen met zich meedraagt. */
export default function PlayerChip({ player, statuses, active, roundSips }: PlayerChipProps) {
  const strings = useStrings()
  return (
    <div
      className={cn(
        'flex min-w-16 shrink-0 flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-xs',
        active ? 'bg-primary text-primary-foreground' : 'bg-card text-card-foreground',
        !player.connected && 'opacity-40 grayscale',
      )}
    >
      <span className="flex items-center text-lg leading-none">
        {player.emoji}
        <span className="flex text-sm">
          {statuses.ridder && <Badge label={strings.status.ridder}>🛡️</Badge>}
          {statuses.deler && <Badge label={strings.status.deler}>🎩</Badge>}
          {statuses.water > 0 && (
            <Badge label={strings.status.water(statuses.water)}>
              🌊<sub className="text-[10px] font-bold">{statuses.water}</sub>
            </Badge>
          )}
        </span>
      </span>
      <span className="max-w-20 truncate font-semibold">{player.name}</span>
      <span className="font-bold">
        {player.sipsTotal}🍺{roundSips > 0 && <span className="opacity-75"> +{roundSips}</span>}
      </span>
    </div>
  )
}

function Badge({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span role="img" aria-label={label} title={label}>
      {children}
    </span>
  )
}
