// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SIP_ICON } from '@/components/sipIcon'
import type { RunState, SipEntry, Suit } from '@/engine/types'
import { hapticDrink, hapticFanfare, hapticSlap } from '@/lib/haptics'
import { playBluff, playDrink, playFanfare, playSlap } from '@/lib/sound'
import type { AnimRequest } from '@/store/gameStore'
import { useStrings } from '@/store/localeStore'
import Confetti from './Confetti'
import { momentOf, type Moment } from './moments'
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
 * gaan erdoorheen en de volgende zet hoeft niet op een effect te wachten.
 */
export default function FxLayer({ state, anim }: { state: RunState; anim: AnimRequest | null }) {
  const strings = useStrings()
  const [flights, setFlights] = useState<Flight[]>([])
  const [shown, setShown] = useState<{ key: number; moment: Moment } | null>(null)
  const last = useRef({ state, animId: anim?.id ?? 0 })
  const counter = useRef(0)
  const timers = useRef(new Set<number>())

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((t) => window.clearTimeout(t))
  }, [])

  useEffect(() => {
    const before = last.current
    if (before.state === state) return
    last.current = { state, animId: anim?.id ?? 0 }
    const later = (ms: number, run: () => void) => {
      const timer = window.setTimeout(() => {
        timers.current.delete(timer)
        run()
      }, ms)
      timers.current.add(timer)
    }

    const moment = momentOf(before.state, state, anim && anim.id !== before.animId ? anim.anim : null)
    if (moment) {
      const key = ++counter.current
      later(0, () => {
        setShown({ key, moment })
        cheer(moment)
      })
      later(MOMENT_MS, () => setShown((now) => (now?.key === key ? null : now)))
    }

    if (before.state.round !== state.round || state.phase !== 'playing') return
    const fresh = state.sips.slice(before.state.sips.length).filter((s) => s.amount > 0 || s.saved > 0)
    fresh.forEach((entry, i) => {
      const key = ++counter.current
      later(i * STAGGER_MS, () => {
        const flight = launch(entry, key, entry.amount > 0 ? `+${entry.amount}` : strings.fx.blocked)
        if (flight) setFlights((all) => [...all, flight])
      })
      later(i * STAGGER_MS + FLY_MS, () => {
        // Elke volgende treffer klinkt een stapje hoger.
        playDrink(i * 2)
        hapticDrink()
        bump(chipOf(entry.playerId))
        setFlights((all) => all.map((f) => (f.key === key ? { ...f, landed: true } : f)))
      })
      later(i * STAGGER_MS + FLY_MS + HIT_MS, () => setFlights((all) => all.filter((f) => f.key !== key)))
    })
  }, [state, anim, strings])

  const nameOf = (id: string) => state.players.find((p) => p.id === id)?.name ?? ''
  const party = shown && (shown.moment.kind === 'mex' || shown.moment.kind === 'winner')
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
      {party && <Confetti key={shown.key} seed={shown.key} />}
      <div className="pointer-events-none fixed inset-x-0 top-[58%] z-40 flex justify-center px-6">
        <AnimatePresence>
          {shown && (
            <motion.div
              key={shown.key}
              data-moment={shown.moment.kind}
              className="fx-moment"
              initial={{ scale: 2.4, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: -3 }}
              exit={{ scale: 0.8, opacity: 0, y: -40 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            >
              {describe(shown.moment)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )

  function describe(moment: Moment): string {
    const fx = strings.fx
    switch (moment.kind) {
      case 'mex':
        return `🎲 ${fx.mex}`
      case 'winner':
        return `🏁 ${fx.winner(strings.suitName(moment.suit as Suit))}`
      case 'heavy':
        return `💥 ${fx.heavy(nameOf(moment.playerId), strings.sips(moment.amount))}`
      case 'ridder':
        return `🛡️ ${fx.ridder(nameOf(moment.playerId))}`
      case 'water':
        return `🌊 ${fx.water(nameOf(moment.playerId), strings.levels[moment.level])}`
      case 'empty':
        return `🍺 ${fx.empty}`
      case 'deler':
        return `🎩 ${fx.deler(nameOf(moment.playerId))}`
      case 'chain':
        return `⛓️ ${fx.chain(moment.count)}`
    }
  }
}

function cheer(moment: Moment): void {
  switch (moment.kind) {
    case 'mex':
    case 'winner':
      playFanfare()
      hapticFanfare()
      shake(6)
      break
    case 'heavy':
      playSlap()
      hapticSlap()
      shake(12)
      break
    case 'ridder':
    case 'deler':
      playBluff()
      break
    case 'water':
      shake(5)
      break
  }
}

function centerOf(el: Element): [number, number] {
  const { left, top, width, height } = el.getBoundingClientRect()
  return [left + width / 2 - 16, top + height / 2 - 18]
}

/** Van de veroorzaker, of uit het midden van de tafel, naar wie er drinkt. */
function launch(entry: SipEntry, key: number, label: string): Flight | null {
  const target = chipOf(entry.playerId)
  if (!target) return null
  const source = entry.byId && entry.byId !== entry.playerId ? chipOf(entry.byId) : null
  return {
    key,
    icon: SIP_ICON[entry.cause.kind],
    label,
    from: source ? centerOf(source) : [window.innerWidth / 2 - 16, window.innerHeight * 0.5],
    to: centerOf(target),
    landed: false,
  }
}
