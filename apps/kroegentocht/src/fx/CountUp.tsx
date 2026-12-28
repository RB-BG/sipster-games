// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'

/** Telt op tot `value`; bij een latere wijziging (boete) loopt hij vanaf waar hij stond. */
export default function CountUp({
  value,
  delay,
  format,
}: {
  value: number
  delay: number
  format: (n: number) => string
}) {
  const [shown, setShown] = useState(delay > 0 ? 0 : value)
  useEffect(() => {
    if (shown === value) return
    const timer = window.setTimeout(() => setShown(shown + Math.sign(value - shown)), shown === 0 ? delay + 70 : 70)
    return () => window.clearTimeout(timer)
  }, [shown, value, delay])
  return format(shown)
}
