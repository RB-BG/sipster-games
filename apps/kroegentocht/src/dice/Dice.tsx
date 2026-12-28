// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useRef } from 'react'
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import type { Die } from '@/engine/types'
import { cn } from '@/lib/utils'
import type { AnimRequest } from '@/store/gameStore'
import { FACE_TRANSFORMS, PIP_LAYOUT, restingRotation, rollTarget } from './rollAnim'

const ROLL_MS = 800

interface DiceProps {
  /** Wat er ligt (loopt één animatie achter); bepaalt ook het aantal stenen. */
  values: Die[]
  anim: AnimRequest | null
  size?: number
  /** Vastliggende stenen (Mexxen). */
  held?: boolean[]
  onDieClick?: (index: 0 | 1) => void
  dieLabel?: (value: Die, held: boolean) => string
}

/**
 * Eén of twee 2.5D-dobbelstenen. De tuimeling is cosmetisch en landt altijd op de
 * uitkomst van de host; de store bepaalt wanneer die uitkomst bekend is.
 */
export default function Dice({ values, anim, size = 68, held = [], onDieClick, dieLabel }: DiceProps) {
  return (
    <div className="flex justify-center gap-6">
      {values.map((value, i) => {
        const cube = <Cube index={i} value={value} anim={anim} size={size} />
        if (!onDieClick) return <div key={i}>{cube}</div>
        return (
          <button
            key={i}
            type="button"
            aria-pressed={held[i] ?? false}
            aria-label={dieLabel?.(value, held[i] ?? false)}
            onClick={() => onDieClick(i as 0 | 1)}
            className={cn('rounded-2xl p-2 transition-colors', held[i] && 'bg-glow/25 ring-2 ring-glow')}
          >
            {cube}
          </button>
        )
      })}
    </div>
  )
}

function Cube({ index, value, anim, size }: { index: number; value: Die; anim: AnimRequest | null; size: number }) {
  const reduced = useReducedMotion() ?? false
  const cube = useAnimationControls()
  const start = restingRotation(value)
  const rot = useRef(start)
  // Een worp van vóór dit scherm (vorige kroeg, reconnect) speelt niet opnieuw af.
  const seen = useRef(anim?.id)

  useEffect(() => {
    if (!anim || anim.id === seen.current || anim.anim.kind !== 'dice') return
    seen.current = anim.id
    const die = anim.anim.dice[index]
    if (!die?.rolled) return
    rot.current = rollTarget(rot.current, die.value, anim.anim.seed, index)
    void cube.start({
      rotateX: rot.current.x,
      rotateY: rot.current.y,
      transition: reduced ? { duration: 0 } : { duration: ROLL_MS / 1000, ease: [0.15, 0.85, 0.25, 1] },
    })
  }, [anim, cube, index, reduced])

  return (
    <div className="die-wrap">
      <motion.div
        className="dice-cube"
        style={{ width: size, height: size }}
        initial={{ rotateX: start.x, rotateY: start.y }}
        animate={cube}
      >
        {FACE_TRANSFORMS.map((face) => (
          <span
            key={face.value}
            className="dice-face"
            style={{ transform: `${face.transform} translateZ(${size / 2}px)` }}
          >
            {PIP_LAYOUT[face.value].map(([x, y], i) => (
              <span key={i} className="dice-pip" style={{ left: `${x}%`, top: `${y}%` }} />
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  )
}
