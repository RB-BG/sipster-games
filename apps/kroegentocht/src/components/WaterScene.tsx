// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

/** Decor per laag, van de rietkant tot de diepzee. Puur sier: ligt achter de tekst en de spelers. */
export default function WaterScene({ level }: { level: number }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {SCENES[level]}
    </div>
  )
}

const PROP = 'absolute bottom-0 left-[60%] h-9 w-24 -translate-x-1/2'

function Fish({ className, color }: { className: string; color: string }) {
  return (
    <svg viewBox="0 0 24 12" className={`fish ${className}`} fill={color}>
      <path d="M2 6C6 0 13 0 17 5L23 1V11L17 7C13 12 6 12 2 6Z" />
      <circle cx="6" cy="5" r="1" fill="#04122b" />
    </svg>
  )
}

function Bubbles() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="bubble"
          style={{ left: `${50 + i * 7}%`, animationDelay: `${-i * 1.7}s`, scale: String(1 - i * 0.2) }}
        />
      ))}
    </>
  )
}

const SCENES = [
  // Riet en lisdodden op de kant.
  <svg key="shore" viewBox="0 0 96 36" className={PROP}>
    <g className="sway" fill="none" stroke="#a5bd5a" strokeWidth="1.6" strokeLinecap="round">
      <path d="M20 36Q19 22 14 12M28 36Q28 20 31 8M40 36Q39 24 45 14M58 36Q58 22 54 10M68 36Q69 24 75 15M80 36Q80 28 84 21" />
      <path d="M31 14V5M54 16V7M75 20V12" stroke="#5a3215" strokeWidth="4.5" />
    </g>
  </svg>,
  // Lelies.
  <svg key="pond" viewBox="0 0 96 36" className={PROP}>
    <g className="drift">
      <path d="M26 24L43 19A18 7 0 1 1 36 17Z" fill="#8ccb6b" />
      <path d="M66 28L78 24A13 5 0 1 1 73 23Z" fill="#76b85c" />
      <g fill="#ffb3d1">
        <ellipse cx="21" cy="17" rx="3" ry="6" transform="rotate(-50 21 21)" />
        <ellipse cx="21" cy="17" rx="3" ry="6" transform="rotate(50 21 21)" />
        <ellipse cx="21" cy="16" rx="3.2" ry="6.5" fill="#ffd9e8" />
      </g>
      <circle cx="21" cy="20" r="2" fill="#ffd95c" />
    </g>
  </svg>,
  // Een school visjes.
  <div key="lake" className="swim-lane">
    <Fish className="top-2 w-6" color="#9fe3d6" />
    <Fish className="fish-2 top-5 w-4" color="#ffd48a" />
  </div>,
  // Stroming.
  <div key="river" className="swim-lane">
    <span className="stream top-2" />
    <span className="stream stream-2 top-5" />
    <span className="stream stream-3 top-7" />
  </div>,
  // Koraal, wier en een tropische vis.
  <div key="sea" className="absolute inset-0">
    <svg viewBox="0 0 96 36" className={PROP}>
      <path
        d="M22 36V24M22 31L15 25V19M22 28L29 22V16M22 24V14"
        fill="none"
        stroke="#ff8a7a"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        className="sway"
        d="M62 36Q57 29 62 23T62 9M71 36Q76 30 71 25T72 15"
        fill="none"
        stroke="#4fc79a"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
    <div className="swim-lane">
      <Fish className="fish-3 top-2 w-7" color="#ffb74d" />
    </div>
  </div>,
  // Een hengelvis met zijn lampje.
  <div key="ocean" className="absolute inset-0">
    <Bubbles />
    <svg viewBox="0 0 96 36" className={`${PROP} angler`}>
      <path d="M30 24C34 11 56 10 65 21L79 13V32L65 26C56 36 36 36 30 24Z" fill="#4659b5" />
      <path d="M30 24L45 25L42 28L39 25.5L36 28L34 25" fill="#e8f0ff" />
      <path d="M42 15Q36 3 26 9" fill="none" stroke="#7d8fe0" strokeWidth="1.5" />
      <circle cx="43" cy="19" r="2.6" fill="#fff" />
      <circle cx="42.3" cy="19" r="1.3" fill="#04122b" />
      <circle className="lure" cx="25" cy="10" r="3.5" fill="#fff3a8" />
    </svg>
  </div>,
]
