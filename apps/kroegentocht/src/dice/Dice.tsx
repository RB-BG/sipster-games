// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useRef } from 'react'
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import type { Die } from '@/engine/types'
import { cn } from '@/lib/utils'
import type { AnimRequest } from '@/store/gameStore'
import { FACE_TRANSFORMS, PIP_LAYOUT, restingRotation, rollTarget } from './rollAnim'

const ROLL_MS = 800
const LANDINGS = [0, 0.35, 0.7, 0.85, 1]
/** Wanneer de steen de tafel raakt, voor het geluid. */
export const LAND_MS = ROLL_MS * LANDINGS[2]

interface DiceProps {
  /** Wat er ligt (loopt één animatie achter); bepaalt ook het aantal stenen. */
  values: Die[]
  anim: AnimRequest | null
  size?: number
  /** Een verse 1 of 2 die één worp blijft liggen (Mexxen). */
  held?: boolean[]
  dieLabel?: (value: Die, held: boolean) => string
}

/**
 * Eén of twee 2.5D-dobbelstenen. De tuimeling is cosmetisch en landt altijd op de
 * uitkomst van de host; de store bepaalt wanneer die uitkomst bekend is.
 */
export default function Dice({ values, anim, size = 68, held = [], dieLabel }: DiceProps) {
  return (
    <div className="flex justify-center gap-2">
      {values.map((value, i) => (
        <div
          key={i}
          role={dieLabel && 'img'}
          aria-label={dieLabel?.(value, held[i] ?? false)}
          className={cn('rounded-2xl p-2 transition-colors', held[i] && 'bg-glow/25 ring-2 ring-glow')}
        >
          <Cube index={i} value={value} anim={anim} size={size} />
        </div>
      ))}
    </div>
  )
}

function Cube({ index, value, anim, size }: { index: number; value: Die; anim: AnimRequest | null; size: number }) {
  const reduced = useReducedMotion() ?? false
  const cube = useAnimationControls()
  const hop = useAnimationControls()
  const shadow = useAnimationControls()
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
    if (reduced) return
    // Opgegooid, stuitert één keer na; de schaduw krimpt mee.
    const arc = { duration: ROLL_MS / 1000, times: LANDINGS, ease: 'easeInOut' as const }
    void hop.start({ y: [0, -size * 0.8, 0, -size * 0.16, 0], transition: arc })
    void shadow.start({ scale: [1, 0.5, 1, 0.9, 1], opacity: [0.5, 0.2, 0.5, 0.4, 0.5], transition: arc })
  }, [anim, cube, hop, shadow, index, reduced, size])

  return (
    <div className="relative">
    <motion.div className="dice-shadow" animate={shadow} initial={{ opacity: 0.5 }} />
    <motion.div className="die-wrap relative" animate={hop}>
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
    </motion.div>
    </div>
  )
}
