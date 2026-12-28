// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { isWaitingFor, stake, winnings } from './bets'
import type { DeckSource } from './deck'
import type {
  Command,
  EngineEvent,
  ErrorCode,
  GamePhase,
  GameState,
  PlayerProfile,
  PlayerState,
  Suit,
} from './types'
import { DEFAULT_RULES, FINISH, HALFWAY, SIDE_CARDS } from './types'
import { validateCommand } from './validate'

export interface ReduceResult {
  state: GameState
  events: EngineEvent[]
  error?: ErrorCode
}

const ACE = 14

export function createGame(host: PlayerProfile, rules = DEFAULT_RULES): GameState {
  return {
    version: 0,
    phase: 'lobby',
    rules,
    hostId: host.id,
    players: [newPlayer(host)],
    race: 0,
    deck: [],
    drawIndex: 0,
    side: [],
    sideDue: false,
    horses: startingLine(),
    halfwayDone: false,
    lastMove: null,
    winner: null,
  }
}

/**
 * De enige plek waar GameState verandert. Puur gegeven de DeckSource:
 * met een scripted deck is elke uitkomst deterministisch testbaar.
 * Bij een validatiefout blijft de state onaangeroerd.
 */
export function reduce(state: GameState, cmd: Command, rng: DeckSource): ReduceResult {
  const error = validateCommand(state, cmd)
  if (error) return { state, events: [], error }

  const draft = structuredClone(state)
  const events: EngineEvent[] = []
  draft.version++

  switch (cmd.t) {
    case 'ADD_PLAYER':
      draft.players.push(newPlayer(cmd.profile))
      break

    case 'REMOVE_PLAYER':
      draft.players = draft.players.filter((p) => p.id !== cmd.playerId)
      break

    case 'SET_RULES':
      draft.rules = cmd.rules
      break

    case 'START_GAME':
    case 'NEXT_RACE':
      startRace(draft, events, rng)
      break

    case 'PLACE_BET':
      playerById(draft, cmd.playerId).bet = { suit: cmd.suit, sips: cmd.sips, doubled: null }
      raceWhenReady(draft, events)
      break

    case 'FLIP_CARD':
      flipCard(draft, events, rng)
      break

    case 'CHOOSE_DOUBLE':
      playerById(draft, cmd.playerId).bet!.doubled = cmd.double
      raceWhenReady(draft, events)
      break

    case 'GIVE_SIPS':
      playerById(draft, cmd.playerId).toGive -= cmd.amount
      drink(playerById(draft, cmd.targetPlayerId), cmd.amount)
      break

    case 'SET_CONNECTED':
      playerById(draft, cmd.playerId).connected = cmd.connected
      break

    case 'SKIP_WAITING':
      for (const player of draft.players) {
        if (player.id === draft.hostId || !isWaitingFor(draft, player)) continue
        if (draft.phase === 'betting') player.sitsOut = true
        else if (draft.phase === 'halfway') player.bet!.doubled = false
        else player.toGive = 0
      }
      if (draft.phase !== 'payout') raceWhenReady(draft, events)
      break

    case 'END_GAME':
      setPhase(draft, events, 'ended')
      break
  }

  return { state: draft, events }
}

function newPlayer(profile: PlayerProfile): PlayerState {
  return {
    ...profile,
    connected: true,
    bet: null,
    sitsOut: false,
    toGive: 0,
    raceSips: 0,
    sipsTotal: 0,
  }
}

function startingLine(): Record<Suit, number> {
  return { hearts: 0, diamonds: 0, clubs: 0, spades: 0 }
}

function startRace(draft: GameState, events: EngineEvent[], rng: DeckSource): void {
  draft.race++
  draft.deck = rng.shuffle().filter((c) => c.rank !== ACE)
  draft.drawIndex = SIDE_CARDS
  draft.side = []
  draft.sideDue = false
  draft.horses = startingLine()
  draft.halfwayDone = false
  draft.lastMove = null
  draft.winner = null
  for (const player of draft.players) {
    player.bet = null
    player.sitsOut = false
    player.toGive = 0
    player.raceSips = 0
  }
  setPhase(draft, events, 'betting')
}

/** Heeft iedereen gekozen (inzet of verdubbelen), dan rijden de paarden (verder). */
function raceWhenReady(draft: GameState, events: EngineEvent[]): void {
  if (draft.players.some((p) => isWaitingFor(draft, p))) return
  setPhase(draft, events, 'racing')
}

function flipCard(draft: GameState, events: EngineEvent[], rng: DeckSource): void {
  if (draft.sideDue) {
    const card = draft.deck[draft.side.length]
    events.push({ t: 'CARD_FLIPPED', card, animSeed: rng.seed() })
    draft.side.push(card)
    draft.sideDue = false
    // Elk paard is dit vak al voorbij, dus terug kan altijd zonder onder 0 te komen.
    draft.horses[card.suit]--
    draft.lastMove = { suit: card.suit, delta: -1 }
    return
  }

  const card = draft.deck[draft.drawIndex++]
  events.push({ t: 'CARD_FLIPPED', card, animSeed: rng.seed() })
  const position = ++draft.horses[card.suit]
  draft.lastMove = { suit: card.suit, delta: 1 }

  if (position >= FINISH) {
    finishRace(draft, events, card.suit)
    return
  }
  draft.sideDue = Math.min(...Object.values(draft.horses)) > draft.side.length
  if (position === HALFWAY && !draft.halfwayDone) {
    draft.halfwayDone = true
    setPhase(draft, events, 'halfway')
  }
}

function finishRace(draft: GameState, events: EngineEvent[], winner: Suit): void {
  draft.winner = winner
  for (const player of draft.players) {
    if (!player.bet) continue
    if (player.bet.suit === winner) player.toGive = winnings(player.bet)
    else drink(player, stake(player.bet))
  }
  setPhase(draft, events, 'payout')
}

function drink(player: PlayerState, sips: number): void {
  player.raceSips += sips
  player.sipsTotal += sips
}

function setPhase(draft: GameState, events: EngineEvent[], phase: GamePhase): void {
  draft.phase = phase
  events.push({ t: 'PHASE_CHANGED', phase })
}

function playerById(draft: GameState, id: string): PlayerState {
  return draft.players.find((p) => p.id === id) as PlayerState
}
