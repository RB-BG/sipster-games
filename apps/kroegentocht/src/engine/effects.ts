// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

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

export function statusesOf(games: SubStates | null, playerId: string): Statuses {
  return {
    water: games?.vijveren.players.find((p) => p.id === playerId)?.level ?? 0,
    ridder: games?.mexxen.ridderId === playerId,
    deler: games?.dealer.dealerId === playerId,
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
      const status = statusesOf(run.games, player.id)
      const hits: EffectSips[] = []
      const add = (amount: number, cause: Cause) =>
        hits.push({ playerId: player.id, amount, cause, byId: fact.byId })

      const value = fact.t === 'card' ? fact.card.rank : fact.value
      if (game !== 'vijveren' && status.water > 0 && fact.t !== 'double' && value === 5) {
        add(status.water, { kind: 'water', level: status.water })
      }
      if (game !== 'mexxen' && status.ridder && fact.t === 'double') {
        add(fact.value, { kind: 'ridder', value: fact.value })
      }
      const isAce = (fact.t === 'die' && value === 1) || (fact.t === 'card' && value === 14)
      if (game !== 'dealer' && status.deler && isAce) add(1, { kind: 'deler' })
      return hits
    }),
  )
}

/** Boekt slokken tot het plafond. De enige plek waar een speler slokken krijgt. */
export function bookSips(
  draft: RunState,
  entry: { playerId: string; amount: number; cause: Cause; byId: string | null },
): void {
  const player = draft.players.find((p) => p.id === entry.playerId) as PlayerState
  // Wie weg is, drinkt niet mee.
  if (!player.connected) return
  const room = Math.max(0, draft.rules.plafond - roundSips(draft.sips, player.id))
  const amount = Math.min(entry.amount, room)
  const byId = entry.byId === player.id ? null : entry.byId
  draft.sips.push({ playerId: player.id, amount, lost: entry.amount - amount, cause: entry.cause, byId })
  player.sipsTotal += amount
  const dealer = draft.players.find((p) => p.id === byId)
  if (dealer) dealer.sipsDealt += amount
}

/** Het maatje drinkt 1 slok mee met wie in deze zet dronk (`from` = eerste slok van de zet). */
export function bookMate(draft: RunState, from: number): void {
  const mate = draft.games!.kingsen.mate
  if (!mate || !draft.sips.slice(from).some((s) => s.playerId === mate.withId && s.amount > 0)) return
  bookSips(draft, { playerId: mate.mateId, amount: 1, cause: { kind: 'maatje' }, byId: mate.withId })
}

/** Boete voor een gebroken Kingsen-regel; nogmaals tikken haalt hem weer weg. */
export function toggleFine(draft: RunState, playerId: string): void {
  const i = draft.sips.findIndex((s) => s.playerId === playerId && s.cause.kind === 'regel')
  if (i < 0) {
    bookSips(draft, { playerId, amount: 1, cause: { kind: 'regel' }, byId: null })
    return
  }
  const [removed] = draft.sips.splice(i, 1)
  draft.players.find((p) => p.id === playerId)!.sipsTotal -= removed.amount
}

export function roundSips(sips: SipEntry[], playerId: string): number {
  return sips.reduce((sum, s) => (s.playerId === playerId ? sum + s.amount : sum), 0)
}

/** Afrekening per speler: slokken met dezelfde oorzaak samengeteld, grootste eerst. */
export function sipsByCause(sips: SipEntry[], playerId: string): Pick<SipEntry, 'cause' | 'amount' | 'lost'>[] {
  const lines = new Map<string, Pick<SipEntry, 'cause' | 'amount' | 'lost'>>()
  for (const { playerId: id, cause, amount, lost } of sips) {
    if (id !== playerId) continue
    const key = JSON.stringify(cause)
    const line = lines.get(key) ?? { cause, amount: 0, lost: 0 }
    lines.set(key, { cause, amount: line.amount + amount, lost: line.lost + lost })
  }
  return [...lines.values()].sort((a, b) => b.amount - a.amount)
}
