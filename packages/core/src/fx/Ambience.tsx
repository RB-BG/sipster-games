// Copyright © 2026 Sipster. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import { mulberry32 } from '../lib/seededRng'

/** Zwevende deeltjes achter het spel; data-motes op <html> kiest de soort (zie fx.css). */
export default function Ambience() {
  const [motes] = useState(() => {
    const next = mulberry32(7)
    return Array.from({ length: 14 }, () => ({
      '--x': `${next() * 100}%`,
      '--y': `${next() * 100}%`,
      '--size': `${4 + next() * 9}px`,
      animationDuration: `${7 + next() * 9}s`,
      animationDelay: `${-next() * 16}s`,
    }))
  })
  return (
    <div className="pointer-events-none fixed inset-0 -z-1 overflow-hidden" aria-hidden>
      {motes.map((style, i) => (
        <span key={i} className="mote" style={style as React.CSSProperties} />
      ))}
    </div>
  )
}
