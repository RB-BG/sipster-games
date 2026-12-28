// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { CharmId, PlayerState } from './types'

interface Charm {
  icon: string
  price: number
  /** Eenmalig: na gebruik is hij op. `target` = je kiest een slachtoffer. */
  use?: 'target' | 'table'
}

export const CHARMS: Record<CharmId, Charm> = {
  // Kans
  steen: { icon: '🎲', price: 5 },
  spiek: { icon: '🔍', price: 3 },
  vijf: { icon: '🍀', price: 4 },
  tijd: { icon: '⏳', price: 3 },
  // Bescherming
  bitterbal: { icon: '🧆', price: 7 },
  zwemband: { icon: '🛟', price: 5 },
  harnas: { icon: '🦾', price: 3 },
  paraplu: { icon: '☂️', price: 3 },
  // Sabotage
  rondje: { icon: '🍻', price: 5, use: 'target' },
  zwaan: { icon: '🦢', price: 4, use: 'target' },
  duw: { icon: '👋', price: 4, use: 'target' },
  barman: { icon: '🫗', price: 3, use: 'table' },
  // Motor
  statiegeld: { icon: '♻️', price: 4 },
  fooi: { icon: '🫙', price: 5 },
  bob: { icon: '🚗', price: 4 },
  ketting: { icon: '⛓️', price: 4 },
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
