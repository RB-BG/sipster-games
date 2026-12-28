// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Level, PlayerState } from '@/engine/types'
import { useStrings } from '@/store/localeStore'
import { cn } from '@/lib/utils'

const LEVELS: Level[] = [1, 2, 3, 4, 5]

interface WaterLadderProps {
  players: PlayerState[]
  activeId: string | null
}

/** De kant met daaronder de vijf waterstelsels, steeds dieper; per stelsel hooguit één speler. */
export default function WaterLadder({ players, activeId }: WaterLadderProps) {
  const strings = useStrings()
  return (
    <ol className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl shadow-lg">
      <li className="shore-band flex min-h-12 items-center gap-2 px-3 py-1.5" data-level={0}>
        <span className="w-14 shrink-0 text-sm font-bold text-ivory">{strings.levels[0]}</span>
        <div className="flex min-w-0 flex-1 flex-wrap justify-end gap-1.5">
          {players
            .filter((p) => p.level === 0)
            .map((p) => (
              <Swimmer key={p.id} player={p} active={p.id === activeId} />
            ))}
        </div>
      </li>
      {LEVELS.map((level) => {
        const occupant = players.find((p) => p.level === level)
        return (
          <li
            key={level}
            data-level={level}
            className="water-band relative flex min-h-12 items-center gap-2 px-3 py-1.5"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-tight text-ivory">{strings.levels[level]}</p>
              <p className="text-[11px] leading-tight text-ivory/75">{strings.sipsPerPoint(level)}</p>
            </div>
            {occupant && <Swimmer player={occupant} active={occupant.id === activeId} />}
          </li>
        )
      })}
    </ol>
  )
}

function Swimmer({ player, active }: { player: PlayerState; active: boolean }) {
  return (
    <span
      className={cn(
        'flex max-w-40 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs',
        active ? 'bg-primary text-primary-foreground' : 'bg-moss-950/60 text-ivory',
        !player.connected && 'opacity-40 grayscale',
      )}
    >
      <span className="text-base leading-none">{player.emoji}</span>
      <span className="truncate font-semibold">{player.name}</span>
      <span className="shrink-0 opacity-80">{player.sipsTotal} 🍺</span>
    </span>
  )
}
