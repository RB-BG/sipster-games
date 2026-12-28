// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect } from 'react'
import { playTick } from '@/lib/sound'

const PANIC_MS = 3000

/** De laatste drie seconden: rode gloed voor iedereen, getik voor wie aan zet is. */
export default function ClockFx({ ms, ticking }: { ms: number; ticking: boolean }) {
  useEffect(() => {
    if (!ticking) return
    const timers = [3, 2, 1].map((left) => window.setTimeout(() => playTick(3 - left), Math.max(0, ms - left * 1000)))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [ms, ticking])
  return <div className="clock-panic" style={{ animationDelay: `${Math.max(0, ms - PANIC_MS)}ms` }} aria-hidden />
}
