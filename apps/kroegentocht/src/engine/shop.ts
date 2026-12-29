// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { CHARMS, CHARM_IDS, earn, has } from './charms'
import { roundSips } from './effects'
import type { RunSource } from './rng'
import { ROUNDS_PER_STAGE } from './types'
import type { CharmId, ErrorCode, GameId, PlayerState, RuleConfig, RunState, ShopAction } from './types'

export const START_COINS = 3
export const CHARM_SLOTS = 4
const OFFER_SIZE = 3
/** Sparen loont, maar niet eindeloos. */
const INTEREST = { per: 5, max: 2 }
const MAX_LEVEL = 5
/** De winkel is open na deze kroegen van elke straat: halverwege en aan het eind. */
const OPEN_AFTER = [3, ROUNDS_PER_STAGE]

/** Hoeveel kroegen nog tot de winkel; 0 = hij is na deze kroeg open. */
export function pubsUntilShop(round: number): number {
  const pub = ((Math.max(1, round) - 1) % ROUNDS_PER_STAGE) + 1
  return OPEN_AFTER.find((n) => n >= pub)! - pub
}

export const sellPrice = (charm: CharmId): number => Math.floor(CHARMS[charm].price / 2)
/** Elke keer verversen kost 1 munt meer; na elke kroeg begint het weer bij 1. */
export const rerollPrice = (player: PlayerState): number => player.rerolls + 1

/** Het bezoek is klaar: fooien, en als de winkel open is rente en een vers aanbod. Streken van de vorige keer zijn uitgewerkt. */
export function closePub(draft: RunState, rng: RunSource): void {
  draft.phase = 'settle'
  const open = pubsUntilShop(draft.round) === 0
  draft.hexes = []
  draft.news = []
  for (const player of draft.players) {
    player.ready = false
    player.rerolls = 0
    if (player.connected) {
      if (open) earn(player, Math.min(INTEREST.max, Math.floor(player.coins / INTEREST.per)))
      if (has(player, 'fooi')) earn(player, 1)
      if (has(player, 'bob') && roundSips(draft.sips, player.id) === 0) earn(player, 2)
    }
    player.offer = open ? drawOffer(draft, player, rng) : []
  }
}

/** Een charm die op deze route nooit iets kan doen, ligt niet in de winkel. */
function isUseful(charm: CharmId, { pubs, house, klok }: RuleConfig): boolean {
  const visits = (...ids: GameId[]) => ids.some((id) => pubs.includes(id))
  const ridder = visits('mexxen') && house.mexxen.ridder
  switch (charm) {
    case 'tijd':
      return klok
    case 'steen':
      return visits('mexxen', 'kaputt', 'vijveren')
    case 'spiek':
      return visits('dealer', 'bussen')
    case 'zwemband':
    case 'duw':
      return visits('vijveren')
    case 'harnas':
      return ridder
    case 'barman':
    case 'statiegeld':
      return visits('kaputt')
    case 'ketting':
      return ridder || visits('vijveren', 'dealer', 'kingsen')
    default:
      return true
  }
}

function drawOffer(draft: RunState, player: PlayerState, rng: RunSource): CharmId[] {
  const pool = CHARM_IDS.filter((id) => !has(player, id) && isUseful(id, draft.rules))
  const offer: CharmId[] = []
  while (offer.length < OFFER_SIZE && pool.length > 0) offer.push(...pool.splice(rng.pick(pool.length), 1))
  return offer
}

/** Op wie deze streek nu kan. */
export function targetsFor(state: RunState, playerId: string, charm: CharmId): string[] {
  const levels = new Map(state.games!.vijveren.players.map((p) => [p.id, p.level]))
  return state.players
    .filter((p) => p.id !== playerId && p.connected && (charm !== 'duw' || levels.get(p.id)! < MAX_LEVEL))
    .map((p) => p.id)
}

export function shop(draft: RunState, playerId: string, action: ShopAction, rng: RunSource): ErrorCode | null {
  const player = draft.players.find((p) => p.id === playerId)!
  switch (action.t) {
    case 'BUY': {
      if (!player.offer.includes(action.charm)) return 'INVALID_MOVE'
      if (player.charms.length >= CHARM_SLOTS) return 'NO_SLOT'
      const { price } = CHARMS[action.charm]
      if (player.coins < price) return 'NO_COINS'
      player.coins -= price
      player.charms.push(action.charm)
      player.offer = player.offer.filter((id) => id !== action.charm)
      return null
    }

    case 'SELL':
      if (!has(player, action.charm)) return 'INVALID_MOVE'
      player.charms = player.charms.filter((id) => id !== action.charm)
      player.coins += sellPrice(action.charm)
      return null

    case 'REROLL':
      // De prijs reist mee, zodat een dubbele tik niet twee keer betaalt.
      if (action.price !== rerollPrice(player)) return 'STALE_STEP'
      if (player.coins < action.price) return 'NO_COINS'
      player.coins -= action.price
      player.rerolls++
      player.offer = drawOffer(draft, player, rng)
      return null

    case 'USE':
      return playCharm(draft, player, action.charm, action.targetId)

    case 'READY':
      player.ready = true
      return null
  }
}

function playCharm(draft: RunState, player: PlayerState, charm: CharmId, targetId: string | null): ErrorCode | null {
  const kind = CHARMS[charm]?.use
  if (!kind || !has(player, charm)) return 'INVALID_MOVE'
  const target = kind === 'target' ? draft.players.find((p) => p.id === targetId) : undefined
  if (kind === 'target' && (!target || !targetsFor(draft, player.id, charm).includes(target.id))) return 'INVALID_MOVE'

  player.charms = player.charms.filter((id) => id !== charm)
  const blocked = has(target, 'paraplu')
  draft.news.push({ charm, byId: player.id, targetId: target?.id ?? null, blocked })
  if (target && blocked) {
    target.charms = target.charms.filter((id) => id !== 'paraplu')
    return null
  }

  const games = draft.games!
  switch (charm) {
    case 'rondje':
    case 'zwaan':
      draft.hexes.push({ kind: charm, fromId: player.id, targetId: target!.id })
      break
    case 'duw': {
      const swimmers = games.vijveren.players
      const pushed = swimmers.find((p) => p.id === target!.id)!
      // Eén speler per stelsel, net als in Vijveren zelf: wie er zat, gaat naar de kant.
      const occupant = swimmers.find((p) => p.level === pushed.level + 1)
      if (occupant) occupant.level = 0
      pushed.level++
      break
    }
    case 'barman': {
      const { glasses, rules } = games.kaputt
      games.kaputt.glasses = glasses.map((sips) => Math.min(rules.maxSlokken, sips + 1))
      break
    }
  }
  return null
}
