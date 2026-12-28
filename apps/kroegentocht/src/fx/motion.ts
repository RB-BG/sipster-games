// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

/** Directe tikken op bestaande elementen: geen React-state, dus geen extra renders. */
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function shake(strength = 8): void {
  if (calm()) return
  const steps = [0, -1, 0.8, -0.6, 0.4, -0.2, 0]
  document
    .querySelector('main')
    ?.animate(
      steps.map((s, i) => ({ transform: `translate(${s * strength}px, ${(i % 2 ? 1 : -1) * s * strength * 0.5}px)` })),
      { duration: 380, easing: 'ease-out' },
    )
}

export function bump(el: Element | null): void {
  if (calm()) return
  el?.animate([{ scale: 1 }, { scale: 1.28, rotate: '-5deg' }, { scale: 0.94, rotate: '3deg' }, { scale: 1 }], {
    duration: 320,
    easing: 'ease-out',
  })
}

export function chipOf(playerId: string): Element | null {
  return document.querySelector(`[data-chip="${CSS.escape(playerId)}"]`)
}
