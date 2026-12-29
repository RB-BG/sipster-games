// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { RunSource } from '../rng'
import type { HouseRules } from '../house'
import type { Anim, Card, ErrorCode, Fact, GameId, Move, PlayerProfile, SubStates } from '../types'

/** Slokken die het spel zelf uitdeelt, nog zonder plafond. */
export interface BaseSips {
  playerId: string
  amount: number
  byId: string | null
  /** Mexxen kent de ridder zelf; die krijgt dan de juiste uitleg. */
  ridder?: number
}

export interface PlayResult<S> {
  state: S
  remaining: string[]
  anim: Anim | null
  facts: Fact[]
  sips: BaseSips[]
}

/**
 * Speelt een echt spel in korte bezoeken. Draait altijd de originele reducer: een
 * adapter mag de sub-state alleen tussen beurten bijstellen, nooit regels nabouwen.
 * `house` = de huisregels van deze kroeg.
 */
export interface Adapter<G extends GameId, S = SubStates[G]> {
  create(players: PlayerProfile[], house: HouseRules[G], rng: RunSource): S
  /** `order` = verbonden spelers, vanaf wie deze ronde begint. */
  beginVisit(state: S, order: string[], house: HouseRules[G], rng: RunSource): { state: S; remaining: string[] }
  /** Wie nu moet; null = het bezoek is klaar. */
  actor(state: S, remaining: string[]): string | null
  play(
    state: S,
    remaining: string[],
    playerId: string,
    move: Move,
    house: HouseRules[G],
    rng: RunSource,
  ): PlayResult<S> | ErrorCode
  /** Geldige zet voor wie de klok liet aflopen. */
  autoMove(state: S, playerId: string, rng: RunSource): Move
  /** Hoe goed een worp uitpakt voor de gooier, om twee worpen te vergelijken (geladen steen). */
  luck?(before: S, result: PlayResult<S>): number
  /** De kaart waar deze speler nu op gokt (spiekbriefje). */
  nextCard?(state: S): Card | null
  /** Wat de tafel nu in het echt doet, krijgt geen klok. */
  untimed?(state: S): boolean
  setConnected(state: S, playerId: string, connected: boolean, rng: RunSource): S
  /** Zonder geheimen, voor deze speler. */
  hide(state: S, playerId: string): S
}

/** Slachtoffer voor wie niet op tijd kiest: liever niet iemand die weg is. */
export function randomTarget(
  players: { id: string; connected: boolean }[],
  playerId: string,
  rng: RunSource,
): string {
  const others = players.filter((p) => p.id !== playerId)
  const present = others.filter((p) => p.connected)
  const pool = present.length > 0 ? present : others
  return pool[rng.pick(pool.length)].id
}

/** Slokken per speler die er tussen twee sub-states bij kwamen. */
export function sipDiff(
  before: { players: { id: string; sipsTotal: number }[] },
  after: { players: { id: string; sipsTotal: number }[] },
): { playerId: string; amount: number }[] {
  return after.players.flatMap((p, i) => {
    const amount = p.sipsTotal - before.players[i].sipsTotal
    return amount > 0 ? [{ playerId: p.id, amount }] : []
  })
}

/**
 * Wie na deze speler nog moet, zonder wie intussen weg is. De adapter volgt deze lijst
 * en niet de beurtvolgorde van het spel zelf, anders blijft een bezoek hangen zodra
 * iemand halverwege wegvalt.
 */
export function afterTurn(
  remaining: string[],
  playerId: string,
  players: { id: string; connected: boolean }[],
): string[] {
  const i = remaining.indexOf(playerId)
  const connected = new Set(players.filter((p) => p.connected).map((p) => p.id))
  return remaining.filter((id, j) => j !== i && connected.has(id))
}
