// Copyright © 2026 Sipster. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const OPEN_MS = 1900

/** Begin van een potje: de klapdeuren gaan open met één opdracht in neon. Tikken gaan erdoorheen. */
export default function Opening({ icon, title }: { icon: string; title: string }) {
  const reduced = useReducedMotion() ?? false
  const [open, setOpen] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(false), OPEN_MS)
    return () => window.clearTimeout(timer)
  }, [])
  if (!open || reduced) return null
  return (
    <div className="fx-opening" data-opening aria-hidden>
      <motion.span
        className="neon-ring text-6xl leading-none"
        initial={{ y: -120, rotate: -25, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.15 }}
      >
        {icon}
      </motion.span>
      <motion.p
        className="neon text-4xl font-black uppercase"
        initial={{ scale: 3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16, ease: 'easeIn', delay: 0.34 }}
      >
        {title}
      </motion.p>
      <div className="doors">
        <span />
        <span />
      </div>
    </div>
  )
}
