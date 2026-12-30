// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { motion, useReducedMotion } from 'framer-motion'
import type { Level, PlayerState } from '@/engine/types'
import WaterScene from './WaterScene'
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
    <ol className="water relative flex w-full max-w-md shrink-0 flex-col overflow-hidden rounded-2xl">
      <li className="shore-band relative flex min-h-11 items-center gap-2 px-3 py-1" data-level={0}>
        <WaterScene level={0} />
        <span className="relative z-10 w-14 shrink-0 text-sm font-bold text-ivory">{strings.levels[0]}</span>
        <div className="relative z-10 flex min-w-0 flex-1 flex-wrap justify-end gap-1">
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
            className="water-band relative flex min-h-10 items-center gap-2 px-3 py-0.5"
          >
            <WaterScene level={level} />
            <div className="water-text relative z-10 min-w-0 flex-1">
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

/** Drijft naar zijn nieuwe laag: dezelfde layoutId verhuist mee van regel naar regel. */
function Swimmer({ player, active }: { player: PlayerState; active: boolean }) {
  const reduced = useReducedMotion() ?? false
  const wet = player.level > 0
  return (
    <motion.span
      layoutId={`swimmer-${player.id}`}
      transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 19 }}
      className="relative z-10 min-w-0"
    >
      {wet && <span className="splash" />}
      <span
        data-chip={player.id}
        className={cn(
          'flex max-w-40 items-center gap-1.5 rounded-full py-0.5 pr-2.5 text-xs shadow-md',
          wet ? 'bob pl-0.5' : 'pl-2',
          active ? 'chip-active bg-primary text-primary-foreground' : 'bg-moss-950/75 text-ivory',
          !player.connected && 'opacity-40 grayscale',
        )}
        style={{ animationDelay: `${-player.level * 0.7}s` }}
      >
        <span className={cn('leading-none', wet ? 'swim-ring text-sm' : 'py-px text-base')}>{player.emoji}</span>
        <span className="truncate font-semibold">{player.name}</span>
        <span className="shrink-0 opacity-80">{player.sipsTotal} 🍺</span>
      </span>
    </motion.span>
  )
}
