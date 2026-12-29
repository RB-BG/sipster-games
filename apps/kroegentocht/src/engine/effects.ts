// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { earn, has, oncePerPub } from './charms'
import type { Cause, Fact, GameId, PlayerState, RunState, SipEntry, SubStates } from './types'

/** Wat een speler overal met zich meedraagt. */
export interface Statuses {
  /** Waterstelsel uit Vijveren; 0 = droog. */
  water: number
  ridder: boolean
  deler: boolean
  /** Drinkt mee met deze speler. */
  maatjeVan: string | null
  duim: boolean
  vraag: boolean
}

const THUMB = 11
const QUESTION = 12

export function statusesOf({ games, rules }: Pick<RunState, 'games' | 'rules'>, playerId: string): Statuses {
  return {
    water: games?.vijveren.players.find((p) => p.id === playerId)?.level ?? 0,
    ridder: games?.mexxen.ridderId === playerId,
    // Fuck the Dealer wijst bij de start al een deler aan, ook als je er nooit komt.
    deler: rules.pubs.includes('dealer') && games?.dealer.dealerId === playerId,
    maatjeVan: games?.kingsen.mate?.mateId === playerId ? games.kingsen.mate.withId : null,
    duim: hasRole(games, playerId, THUMB),
    vraag: hasRole(games, playerId, QUESTION),
  }
}

function hasRole(games: SubStates | null, playerId: string, rank: number): boolean {
  return games?.kingsen.game.activeRules.some((r) => r.rank === rank && r.byPlayerId === playerId) ?? false
}

interface EffectSips {
  playerId: string
  amount: number
  cause: Cause
  byId: string
}

/**
 * Doorsijpelen: elke status luistert naar feiten uit alle kroegen behalve die waar
 * hij vandaan komt (daar regelt het spel zelf het drinken). De uitkomst wordt alleen
 * geboekt en levert nooit nieuwe feiten op, dus kettingreacties kunnen niet bestaan.
 */
export function effectsFor(run: RunState, game: GameId, facts: Fact[]): EffectSips[] {
  return facts.flatMap((fact) =>
    run.players.flatMap((player) => {
      const status = statusesOf(run, player.id)
      const hits: EffectSips[] = []
      const add = (amount: number, cause: Cause) =>
        hits.push({ playerId: player.id, amount, cause, byId: fact.byId })

      const ownLucky = fact.byId === player.id && has(player, 'vijf')
      const value = fact.t === 'card' ? fact.card.rank : fact.value
      if (game !== 'vijveren' && status.water > 0 && fact.t !== 'double' && value === 5 && !ownLucky) {
        add(status.water, { kind: 'water', level: status.water })
      }
      if (game !== 'mexxen' && status.ridder && fact.t === 'double') {
        add(fact.value * (run.games!.mexxen.ridderDubbel ? 2 : 1), { kind: 'ridder', value: fact.value })
      }
      const isAce = (fact.t === 'die' && value === 1) || (fact.t === 'card' && value === 14)
      if (game !== 'dealer' && status.deler && isAce) add(1, { kind: 'deler' })
      return hits
    }),
  )
}

/** Doorsijpelen, inclusief het maatje. */
const SEEPED: Cause['kind'][] = ['water', 'ridder', 'deler', 'maatje']

/**
 * Boekt slokken: rondje, charms, plafond, munten. De enige plek waar een speler
 * slokken krijgt.
 */
export function bookSips(
  draft: RunState,
  entry: { playerId: string; amount: number; cause: Cause; byId: string | null },
): void {
  const player = draft.players.find((p) => p.id === entry.playerId) as PlayerState
  // Wie weg is, drinkt niet mee.
  if (!player.connected) return
  const { cause } = entry

  if (cause.kind === 'game') {
    const hex = draft.hexes.find((h) => h.kind === 'rondje' && h.fromId === player.id)
    if (hex && draft.players.find((p) => p.id === hex.targetId)!.connected) {
      bookSips(draft, { playerId: hex.targetId, amount: entry.amount, cause: { kind: 'rondje' }, byId: player.id })
      return
    }
  }

  const wanted = afterCharms(draft, player, entry.amount, cause)
  const room = Math.max(0, draft.rules.plafond - roundSips(draft.sips, player.id))
  const amount = Math.min(wanted, room)
  const byId = entry.byId === player.id ? null : entry.byId
  draft.sips.push({ playerId: player.id, amount, lost: wanted - amount, saved: entry.amount - wanted, cause, byId })
  player.sipsTotal += amount
  earn(player, amount)
  if (amount > 0 && SEEPED.includes(cause.kind) && has(player, 'ketting')) earn(player, 1)
  const dealer = draft.players.find((p) => p.id === byId)
  if (dealer) dealer.sipsDealt += amount
}

function afterCharms(draft: RunState, player: PlayerState, amount: number, cause: Cause): number {
  if (cause.kind === 'regel') return amount
  if (cause.kind === 'water' && has(player, 'zwemband')) amount = Math.floor(amount / 2)
  if (cause.kind === 'ridder' && has(player, 'harnas')) amount = Math.min(2, amount)
  if (amount > 0 && oncePerPub(draft.used, player, 'bitterbal')) amount--
  return amount
}

/**
 * Meedrinkers na een zet (`from` = eerste slok van die zet): het maatje 1 slok, de zwaan
 * evenveel. Alleen de slokken van de zet zelf tellen, dus meedrinken stapelt nooit door.
 */
export function bookFollowers(draft: RunState, from: number): void {
  const drunk = roundSipsPerPlayer(draft.sips.slice(from))
  const mate = draft.games!.kingsen.mate
  if (mate && drunk.has(mate.withId)) {
    bookSips(draft, { playerId: mate.mateId, amount: 1, cause: { kind: 'maatje' }, byId: mate.withId })
  }
  for (const { kind, fromId, targetId } of draft.hexes) {
    const amount = drunk.get(fromId)
    if (kind === 'zwaan' && amount) bookSips(draft, { playerId: targetId, amount, cause: { kind: 'zwaan' }, byId: fromId })
  }
}

function roundSipsPerPlayer(sips: SipEntry[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const { playerId, amount } of sips) {
    if (amount > 0) totals.set(playerId, (totals.get(playerId) ?? 0) + amount)
  }
  return totals
}

/** Boete voor een gebroken Kingsen-regel; nogmaals tikken haalt hem weer weg. */
export function toggleFine(draft: RunState, playerId: string): void {
  const i = draft.sips.findIndex((s) => s.playerId === playerId && s.cause.kind === 'regel')
  if (i < 0) {
    bookSips(draft, { playerId, amount: 1, cause: { kind: 'regel' }, byId: null })
    return
  }
  const [removed] = draft.sips.splice(i, 1)
  const player = draft.players.find((p) => p.id === playerId)!
  player.sipsTotal -= removed.amount
  player.earned -= removed.amount
  player.coins = Math.max(0, player.coins - removed.amount)
}

export function roundSips(sips: SipEntry[], playerId: string): number {
  return sips.reduce((sum, s) => (s.playerId === playerId ? sum + s.amount : sum), 0)
}

export type SipTotal = Pick<SipEntry, 'cause' | 'amount' | 'lost' | 'saved'>

/** Afrekening per speler: slokken met dezelfde oorzaak samengeteld, grootste eerst. */
export function sipsByCause(sips: SipEntry[], playerId: string): SipTotal[] {
  const lines = new Map<string, SipTotal>()
  for (const { playerId: id, cause, amount, lost, saved } of sips) {
    if (id !== playerId) continue
    const key = JSON.stringify(cause)
    const line = lines.get(key) ?? { cause, amount: 0, lost: 0, saved: 0 }
    lines.set(key, { cause, amount: line.amount + amount, lost: line.lost + lost, saved: line.saved + saved })
  }
  return [...lines.values()].sort((a, b) => b.amount - a.amount)
}
