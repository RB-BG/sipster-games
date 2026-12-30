// Copyright © 2026 Sipster. PolyForm Noncommercial License 1.0.0 (see LICENSE).

/** Eén inslag bij een speler: een icoon dat naar zijn chip vliegt, met een label. */
export interface FxShot {
  playerId: string
  label: string
  icon?: string
  /** Wie het veroorzaakte; anders komt het uit het midden van de tafel. */
  byId?: string | null
}

/** Een gebeurtenis die een klapper in beeld verdient. */
export interface FxMoment {
  text: string
  /** party: confetti en fanfare. heavy: dreun. splash: rilling. honour: hoorn. */
  tone: 'party' | 'heavy' | 'splash' | 'honour' | 'plain'
}

export interface FxChange {
  shots: FxShot[]
  moment: FxMoment | null
}

/** Vanaf zoveel slokken in één zet is het een dreun. */
export const HEAVY_SIPS = 5

interface Drinker {
  id: string
  name: string
  sipsTotal: number
}

/** Wat iedereen er tussen twee weergaven bij dronk. */
export function sipGains<P extends Drinker>(before: P[], after: P[]): { player: P; amount: number }[] {
  return after.flatMap((player) => {
    const amount = player.sipsTotal - (before.find((p) => p.id === player.id)?.sipsTotal ?? player.sipsTotal)
    return amount > 0 ? [{ player, amount }] : []
  })
}

export function sipShots(before: Drinker[], after: Drinker[]): FxShot[] {
  return sipGains(before, after).map(({ player, amount }) => ({ playerId: player.id, label: `+${amount}` }))
}

/** Een dreun voor wie in één zet veel moet drinken. */
export function heavyMoment(
  before: Drinker[],
  after: Drinker[],
  describe: (name: string, amount: number) => string,
): FxMoment | null {
  const [worst] = sipGains(before, after).sort((a, b) => b.amount - a.amount)
  if (!worst || worst.amount < HEAVY_SIPS) return null
  return { text: `💥 ${describe(worst.player.name, worst.amount)}`, tone: 'heavy' }
}
