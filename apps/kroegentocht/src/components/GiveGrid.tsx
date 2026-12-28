// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { PlayerProfile } from '@/engine/types'
import { cn } from '@/lib/utils'
import { SECONDARY } from '@/pubs/types'

interface GiveGridProps {
  players: PlayerProfile[]
  giverId: string
  onGive: (targetId: string) => void
}

/** Kies een ander: wie drinkt er, of wie wordt je maatje? */
export default function GiveGrid({ players, giverId, onGive }: GiveGridProps) {
  const others = players.filter((p) => p.id !== giverId)
  const crowded = others.length > 4
  return (
    <div data-give className={cn('grid gap-2', crowded ? 'grid-cols-3' : 'grid-cols-2')}>
      {others.map((p) => (
        <button key={p.id} type="button" className={cn(SECONDARY, 'truncate', crowded && 'px-2 text-sm')} onClick={() => onGive(p.id)}>
          {p.emoji} {p.name}
        </button>
      ))}
    </div>
  )
}
