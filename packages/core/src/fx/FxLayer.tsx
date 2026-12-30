// Copyright © 2026 Sipster. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { hapticDrink, hapticFanfare, hapticSlap } from '../lib/haptics'
import { playDrink, playFanfare, playHorn, playSlap } from '../lib/sound'
import type { FxChange, FxMoment, FxShot } from './changes'
import MomentSign, { type Sign } from './MomentSign'
import { bump, chipOf, shake } from './motion'

const FLY_MS = 430
const STAGGER_MS = 120
const HIT_MS = 750
const MOMENT_MS = 1300

interface Flight {
  key: number
  icon: string
  label: string
  from: [number, number]
  to: [number, number]
  landed: boolean
}

/**
 * Alles wat over het spel heen vliegt. Leest alleen de weergave en houdt niets tegen: tikken
 * gaan erdoorheen en de volgende zet hoeft niet op een effect te wachten. Zet hem buiten
 * <main>: die schudt, en dan zouden vaste lagen meeverspringen.
 */
export default function FxLayer<S>({
  view,
  animId = 0,
  diff,
}: {
  /** Wat er in beeld staat (viewState), zodat een effect nooit de uitslag verklapt. */
  view: S
  animId?: number
  /** Wat er tussen twee weergaven gebeurde; `animated` is of daar een nieuwe worp of kaart bij hoort. */
  diff: (before: S, after: S, animated: boolean) => FxChange
}) {
  const [flights, setFlights] = useState<Flight[]>([])
  const [sign, setSign] = useState<Sign | null>(null)
  const last = useRef({ view, animId })
  const counter = useRef(0)
  const timers = useRef(new Set<number>())

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((t) => window.clearTimeout(t))
  }, [])

  useEffect(() => {
    const before = last.current
    if (before.view === view) return
    last.current = { view, animId }
    const later = (ms: number, run: () => void) => {
      const timer = window.setTimeout(() => {
        timers.current.delete(timer)
        run()
      }, ms)
      timers.current.add(timer)
    }

    const { shots, moment } = diff(before.view, view, animId !== before.animId)
    if (moment) {
      const id = ++counter.current
      later(0, () => {
        setSign({ id, text: moment.text, party: moment.tone === 'party' })
        cheer(moment)
      })
      later(MOMENT_MS, () => setSign((now) => (now?.id === id ? null : now)))
    }

    shots.forEach((shot, i) => {
      const key = ++counter.current
      later(i * STAGGER_MS, () => {
        const flight = launch(shot, key)
        if (flight) setFlights((all) => [...all, flight])
      })
      later(i * STAGGER_MS + FLY_MS, () => {
        // Elke volgende treffer klinkt een stapje hoger.
        playDrink(i * 2)
        hapticDrink()
        bump(chipOf(shot.playerId))
        setFlights((all) => all.map((f) => (f.key === key ? { ...f, landed: true } : f)))
      })
      later(i * STAGGER_MS + FLY_MS + HIT_MS, () => setFlights((all) => all.filter((f) => f.key !== key)))
    })
  }, [view, animId, diff])

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
        {flights.map((f) =>
          f.landed ? (
            <motion.span
              key={`${f.key}-hit`}
              className="fx-hit"
              initial={{ x: f.to[0], y: f.to[1], scale: 0.5, opacity: 1 }}
              animate={{ y: f.to[1] + 44, scale: 1.25, opacity: [1, 1, 0] }}
              transition={{ duration: HIT_MS / 1000, ease: 'easeOut' }}
            >
              {f.label}
            </motion.span>
          ) : (
            <motion.span
              key={f.key}
              className="absolute top-0 left-0 text-3xl drop-shadow-lg"
              initial={{ x: f.from[0], y: f.from[1], scale: 0.4 }}
              animate={{
                x: [f.from[0], (f.from[0] + f.to[0]) / 2, f.to[0]],
                y: [f.from[1], Math.min(f.from[1], f.to[1]) - 50, f.to[1]],
                scale: [0.5, 1.5, 0.9],
                rotate: [0, -25, 15],
              }}
              transition={{ duration: FLY_MS / 1000, ease: 'easeIn' }}
            >
              {f.icon}
            </motion.span>
          ),
        )}
      </div>
      <MomentSign sign={sign} />
    </>
  )
}

function cheer({ tone }: FxMoment): void {
  switch (tone) {
    case 'party':
      playFanfare()
      hapticFanfare()
      shake(6)
      break
    case 'heavy':
      playSlap()
      hapticSlap()
      shake(12)
      break
    case 'honour':
      playHorn()
      break
    case 'splash':
      shake(5)
      break
  }
}

function centerOf(el: Element): [number, number] {
  const { left, top, width, height } = el.getBoundingClientRect()
  return [left + width / 2 - 16, top + height / 2 - 18]
}

/** Van de veroorzaker, of uit het midden van de tafel, naar wie er drinkt. */
function launch({ playerId, label, icon = '🍺', byId }: FxShot, key: number): Flight | null {
  const target = chipOf(playerId)
  if (!target) return null
  const source = byId && byId !== playerId ? chipOf(byId) : null
  return {
    key,
    icon,
    label,
    from: source ? centerOf(source) : [window.innerWidth / 2 - 16, window.innerHeight * 0.5],
    to: centerOf(target),
    landed: false,
  }
}
