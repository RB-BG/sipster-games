// Copyright © 2026 Sipster. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { AnimatePresence, motion } from 'framer-motion'
import Confetti from './Confetti'

export interface Sign {
  /** Een nieuw id laat het bord opnieuw inslaan. */
  id: number
  text: string
  party?: boolean
}

/** Neonbord dat in beeld knalt; null haalt het weer weg. */
export default function MomentSign({ sign }: { sign: Sign | null }) {
  return (
    <>
      {sign?.party && <Confetti key={sign.id} seed={sign.id} />}
      <div className="pointer-events-none fixed inset-x-0 top-[58%] z-40 flex justify-center px-6">
        <AnimatePresence>
          {sign && (
            <motion.div
              key={sign.id}
              data-moment
              className="fx-moment"
              initial={{ scale: 2.4, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: -3 }}
              exit={{ scale: 0.8, opacity: 0, y: -40 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            >
              {sign.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
