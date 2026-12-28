// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useStrings } from '@/store/localeStore'
import { cn } from '@/lib/utils'

// Binnenkant van het glas in viewBox-eenheden: bodem en rand van het bier.
const BOTTOM = 92
const RIM = 14

interface BeerGlassProps {
  number: number
  /** Slokken in het glas; 0 = leeg. */
  sips: number
  /** Bij dit aantal staat het glas tot de rand vol. */
  max: number
  /** Voorbeeld van de vulling die de speler nu instelt, nog niet ingeschonken. */
  preview?: number
  /** Het glas dat de steen aanwijst. */
  highlight?: 'fill' | 'drink'
}

/** Eén van de zes glazen: het bierniveau én het getal tonen hoeveel slokken erin zitten. */
export default function BeerGlass({ number, sips, max, preview = 0, highlight }: BeerGlassProps) {
  const strings = useStrings()
  const shown = sips || preview
  const level = Math.min(1, shown / max) * (BOTTOM - RIM)
  const clipId = `glas-${number}`

  return (
    <div
      role="img"
      aria-label={strings.glassLabel(number, sips)}
      data-sips={sips}
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-0.5 py-1.5 transition-colors',
        highlight === 'fill' && 'bg-beer/15 ring-2 ring-beer',
        highlight === 'drink' && 'bg-signal/20 ring-2 ring-signal',
      )}
    >
      <svg viewBox="0 0 64 100" className="w-full max-w-16" aria-hidden>
        <clipPath id={clipId}>
          <path d="M7 6 L13 92 H51 L57 6 Z" />
        </clipPath>
        <path d="M7 6 L13 92 H51 L57 6 Z" className="fill-ivory/8" />
        <g clipPath={`url(#${clipId})`} opacity={sips > 0 ? 1 : 0.45}>
          <g
            className="transition-transform duration-500 ease-out"
            style={{ transform: `translateY(${BOTTOM - level}px)` }}
          >
            <rect x="0" y="0" width="64" height="100" className="fill-beer" />
            {shown > 0 && <rect x="0" y="-1" width="64" height="8" className="fill-ivory" />}
          </g>
        </g>
        <path
          d="M5 4 L11.5 95 H52.5 L59 4"
          fill="none"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          className={sips > 0 ? 'stroke-ivory' : 'stroke-ivory/45'}
        />
        {shown > 0 && (
          <text
            x="32"
            y="82"
            textAnchor="middle"
            className={cn('text-[30px] font-extrabold', sips > 0 ? 'fill-brick-950' : 'fill-ivory')}
          >
            {shown}
          </text>
        )}
      </svg>
      <span
        className={cn(
          'text-xs font-bold',
          highlight ? 'text-ivory' : sips > 0 ? 'text-beer-soft' : 'text-muted-foreground',
        )}
      >
        {number}
      </span>
    </div>
  )
}
