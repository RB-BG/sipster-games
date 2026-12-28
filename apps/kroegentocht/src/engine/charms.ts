// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { CharmId, PlayerState } from './types'

export type CharmGroup = 'kans' | 'bescherming' | 'streek' | 'motor'

interface Charm {
  group: CharmGroup
  icon: string
  price: number
  /** Eenmalig: na gebruik is hij op. `target` = je kiest een slachtoffer. */
  use?: 'target' | 'table'
}

export const CHARMS: Record<CharmId, Charm> = {
  // Kans
  steen: { group: 'kans', icon: '🎲', price: 5 },
  spiek: { group: 'kans', icon: '🔍', price: 3 },
  vijf: { group: 'kans', icon: '🍀', price: 4 },
  tijd: { group: 'kans', icon: '⏳', price: 3 },
  // Bescherming
  bitterbal: { group: 'bescherming', icon: '🧆', price: 7 },
  zwemband: { group: 'bescherming', icon: '🛟', price: 5 },
  harnas: { group: 'bescherming', icon: '🦾', price: 3 },
  paraplu: { group: 'bescherming', icon: '☂️', price: 3 },
  // Sabotage
  rondje: { group: 'streek', icon: '🍻', price: 5, use: 'target' },
  zwaan: { group: 'streek', icon: '🦢', price: 4, use: 'target' },
  duw: { group: 'streek', icon: '👋', price: 4, use: 'target' },
  barman: { group: 'streek', icon: '🫗', price: 3, use: 'table' },
  // Motor
  statiegeld: { group: 'motor', icon: '♻️', price: 4 },
  fooi: { group: 'motor', icon: '🫙', price: 5 },
  bob: { group: 'motor', icon: '🚗', price: 4 },
  ketting: { group: 'motor', icon: '⛓️', price: 4 },
}
export const CHARM_IDS = Object.keys(CHARMS) as CharmId[]

export const has = (player: PlayerState | undefined, charm: CharmId): boolean =>
  player?.charms.includes(charm) ?? false

/** Een charm die één keer per kroeg werkt; zegt of dit die ene keer is. */
export function oncePerPub(used: string[], player: PlayerState, charm: CharmId): boolean {
  const key = `${player.id}:${charm}`
  if (!has(player, charm) || used.includes(key)) return false
  used.push(key)
  return true
}

export function earn(player: PlayerState, coins: number): void {
  player.coins += coins
  player.earned += coins
}
