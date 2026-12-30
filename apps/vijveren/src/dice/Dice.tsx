// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useRef } from 'react'
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import type { DicePair, Die } from '@/engine/types'
import { FACE_TRANSFORMS, PIP_LAYOUT, restingRotation, rollTarget } from './rollAnim'

export interface RollRequest {
  /** Nieuw id triggert een nieuwe worp. */
  id: number
  /** Authoritative uitkomst. */
  dice: DicePair
  animSeed: number
}

const DIE_SIZE = 64
const ROLL_MS = 800
const LANDINGS = [0, 0.35, 0.7, 0.85, 1]

/**
 * Twee 2.5D-dobbelstenen (CSS-3D-kubussen). De tuimeling is cosmetisch en landt altijd
 * op de authoritative waarde; via de gedeelde animSeed ziet elk toestel dezelfde worp.
 */
export default function Dice({
  roll,
  initial,
  onSettled,
}: {
  roll: RollRequest | null
  /** Wat er ligt voordat dit toestel een worp zag (bv. na een reconnect). */
  initial: DicePair
  onSettled: () => void
}) {
  const reduced = useReducedMotion() ?? false

  useEffect(() => {
    if (!roll) return
    // Bewust een timer en geen animatie-callback: het spel loopt zo ook door in
    // een verborgen tab, waar requestAnimationFrame stilvalt.
    const timer = window.setTimeout(onSettled, reduced ? 0 : ROLL_MS)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll?.id])

  return (
    <div className="flex justify-center gap-6">
      <Cube index={0} roll={roll} initial={initial[0]} reduced={reduced} />
      <Cube index={1} roll={roll} initial={initial[1]} reduced={reduced} />
    </div>
  )
}

function Cube({
  index,
  roll,
  initial,
  reduced,
}: {
  index: 0 | 1
  roll: RollRequest | null
  initial: Die
  reduced: boolean
}) {
  const cube = useAnimationControls()
  const hop = useAnimationControls()
  const shadow = useAnimationControls()
  const start = restingRotation(initial)
  const rot = useRef(start)

  useEffect(() => {
    if (!roll) return
    rot.current = rollTarget(rot.current, roll.dice[index], roll.animSeed, index)
    void cube.start({
      rotateX: rot.current.x,
      rotateY: rot.current.y,
      transition: reduced ? { duration: 0 } : { duration: ROLL_MS / 1000, ease: [0.15, 0.85, 0.25, 1] },
    })
    if (!reduced) {
      // Opgegooid, stuitert één keer na; de schaduw krimpt mee.
      const arc = { duration: ROLL_MS / 1000, times: LANDINGS, ease: 'easeInOut' as const }
      void hop.start({ y: [0, -DIE_SIZE * 0.8, 0, -DIE_SIZE * 0.16, 0], transition: arc })
      void shadow.start({ scale: [1, 0.5, 1, 0.9, 1], opacity: [0.5, 0.2, 0.5, 0.4, 0.5], transition: arc })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll?.id])

  return (
    <div className="relative">
      <motion.div className="dice-shadow" animate={shadow} initial={{ opacity: 0.5 }} />
      <motion.div className="die-wrap relative" animate={hop}>
        <motion.div
          className="dice-cube"
          style={{ width: DIE_SIZE, height: DIE_SIZE }}
          initial={{ rotateX: start.x, rotateY: start.y }}
          animate={cube}
        >
          {FACE_TRANSFORMS.map((face) => (
            <span
              key={face.value}
              className="dice-face"
              style={{ transform: `${face.transform} translateZ(${DIE_SIZE / 2}px)` }}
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
