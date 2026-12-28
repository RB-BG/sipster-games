// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useStrings } from '@/store/localeStore'

/** Bij hoeveel slokken het glas visueel vol staat (puur cosmetisch). */
const FULL_AT = 15

/** Het glas in het midden, met de vier koningen ernaast. */
export default function CupMeter({ sips, kings }: { sips: number; kings: number }) {
  const strings = useStrings()
  return (
    <div role="img" aria-label={strings.kingsen.cup(strings.sips(sips), kings)} className="flex items-center gap-2">
      <div className="relative h-16 w-11 overflow-hidden rounded-t-md rounded-b-xl border-2 border-glow/70 bg-night-950/50">
        <div
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-beer to-beer-soft transition-[height] duration-500"
          style={{ height: `${Math.min(1, sips / FULL_AT) * 100}%` }}
        />
        <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-ivory [text-shadow:0_1px_3px_#000]">
          {sips}
        </span>
      </div>
      <div className="flex flex-col text-sm leading-none">
        {[3, 2, 1, 0].map((i) => (
          <span key={i} className={i < kings ? 'text-glow' : 'text-white/20'}>
            ♛
          </span>
        ))}
      </div>
    </div>
  )
}
