// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { PlayerState } from '@/engine/types'
import { cn } from '@/lib/utils'

/** Speler met het totaal aantal gedronken slokken. */
export default function PlayerChip({ player, active }: { player: PlayerState; active: boolean }) {
  return (
    <div
      data-chip={player.id}
      className={cn(
        'flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-xs',
        active ? 'chip-active bg-primary text-primary-foreground' : 'bg-card text-card-foreground',
        !player.connected && 'opacity-40 grayscale',
      )}
    >
      <span className="text-lg leading-none">{player.emoji}</span>
      <span className="max-w-20 truncate font-semibold">{player.name}</span>
      <span className={active ? 'opacity-80' : 'text-muted-foreground'}>{player.sipsTotal} 🍺</span>
    </div>
  )
}
