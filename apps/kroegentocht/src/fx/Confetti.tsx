// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import { mulberry32 } from '@/lib/seededRng'

const COLORS = ['#ffc65c', '#ff4d6d', '#5cd6ff', '#8be27a', '#f7f3ff']

/** Eén regen snippers, puur CSS. */
export default function Confetti({ seed }: { seed: number }) {
  const [pieces] = useState(() => {
    const next = mulberry32(seed)
    return Array.from({ length: 44 }, (_, i) => ({
      left: `${next() * 100}%`,
      background: COLORS[i % COLORS.length],
      animationDelay: `${next() * 0.35}s`,
      animationDuration: `${1.5 + next()}s`,
      '--drift': `${(next() - 0.5) * 160}px`,
      '--spin': `${360 + next() * 720}deg`,
    }))
  })
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      {pieces.map((style, i) => (
        <span key={i} className="confetti" style={style as React.CSSProperties} />
      ))}
    </div>
  )
}
