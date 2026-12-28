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
  /** Volle tafel: alles op twee regels in plaats van drie. */
  compact?: boolean
}

/** Speler met alles wat hij uit andere kroegen met zich meedraagt. */
export default function PlayerChip({ player, statuses, active, roundSips, compact }: PlayerChipProps) {
  const strings = useStrings()
  return (
    <div
      data-chip={player.id}
      className={cn(
        'flex min-w-16 shrink-0 flex-col items-center gap-0.5 rounded-xl text-xs',
        compact ? 'px-1.5 py-1' : 'px-2.5 py-1.5',
        active ? 'chip-active bg-primary text-primary-foreground' : 'bg-card text-card-foreground',
        !player.connected && 'opacity-40 grayscale',
      )}
    >
      <span className="flex items-center text-lg leading-none">
        {player.emoji}
        <span className="flex text-sm">
          {statuses.ridder && <Badge label={strings.status.ridder}>🛡️</Badge>}
          {statuses.deler && <Badge label={strings.status.deler}>🎩</Badge>}
          {statuses.duim && <Badge label={strings.status.duim}>👍</Badge>}
          {statuses.vraag && <Badge label={strings.status.vraag}>❓</Badge>}
          {statuses.maatjeVan && <Badge label={strings.status.maatje}>🤝</Badge>}
          {statuses.water > 0 && (
            <Badge label={strings.status.water(statuses.water)}>
              🌊<sub className="text-[10px] font-bold">{statuses.water}</sub>
            </Badge>
          )}
        </span>
      </span>
      <span className={cn('flex items-center', compact ? 'gap-1' : 'flex-col gap-0.5')}>
        <span className={cn('truncate font-semibold', compact ? 'max-w-12' : 'max-w-20')}>{player.name}</span>
        <span className="font-bold">
          {player.sipsTotal}
          {!compact && '🍺'}
          {roundSips > 0 && <span className="opacity-75"> +{roundSips}</span>}
        </span>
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
