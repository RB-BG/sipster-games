// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

const MOTES: Partial<Record<string, string>> = {
  bussen: 'twinkle',
  dealer: 'twinkle',
  winkel: 'twinkle',
  paardenrace: 'dust',
}

/** Zet het licht, de textuur en de deeltjes van een kroeg (of de winkel) aan; null is de straat. */
export function lightUp(place: string | null): void {
  const { dataset } = document.documentElement
  if (place) dataset.game = place
  else delete dataset.game
  const motes = place && MOTES[place]
  if (motes) dataset.motes = motes
  else delete dataset.motes
}
