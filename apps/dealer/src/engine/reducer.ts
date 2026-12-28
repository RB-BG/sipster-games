// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { DeckSource } from './deck'
import type {
  Command,
  EngineEvent,
  ErrorCode,
  GamePhase,
  GameState,
  PlayerProfile,
  PlayerState,
  Rank,
  TurnResult,
} from './types'
import { DEFAULT_RULES } from './types'
import { validateCommand } from './validate'

export interface ReduceResult {
  state: GameState
  events: EngineEvent[]
  error?: ErrorCode
}

export function createGame(host: PlayerProfile, rules = DEFAULT_RULES): GameState {
  return {
    version: 0,
    phase: 'lobby',
    rules,
    hostId: host.id,
    players: [newPlayer(host)],
    deck: [],
    peek: null,
    dealerId: null,
    guesserId: null,
    hint: null,
    missStreak: 0,
    table: [],
    lastResult: null,
  }
}

/**
 * De state zoals één speler hem mag zien: zonder stapel, en met de bovenste
 * kaart alleen voor de deler. Alles wat de host-loop verlaat gaat hierdoorheen,
 * anders leest een speler met devtools de kaart uit.
 */
export function viewFor(state: GameState, playerId: string): GameState {
  const isDealer = state.phase === 'guessing' && state.dealerId === playerId
  return { ...structuredClone(state), deck: [], peek: isDealer ? { ...state.deck[0] } : null }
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
      draft.deck = rng.shuffle()
      draft.dealerId = draft.players[0].id
      draft.guesserId = nextPlayerId(draft, draft.dealerId)
      setPhase(draft, events, 'guessing')
      break

    case 'GUESS':
      guess(draft, events, rng, cmd.rank)
      break

    case 'SET_CONNECTED':
      draft.players.find((p) => p.id === cmd.playerId)!.connected = cmd.connected
      break

    case 'SKIP_TURN':
      // De hint is al bekend: een verse kaart, anders raadt de volgende met voorkennis.
      if (draft.hint) draft.deck.push(draft.deck.shift()!)
      draft.hint = null
      draft.guesserId = nextPlayerId(draft, draft.guesserId!)
      break

    case 'END_GAME':
      setPhase(draft, events, 'ended')
      break
  }

  return { state: draft, events }
}

function newPlayer(profile: PlayerProfile): PlayerState {
  return { ...profile, connected: true, sipsTotal: 0 }
}

function guess(draft: GameState, events: EngineEvent[], rng: DeckSource, rank: Rank): void {
  const card = draft.deck[0]
  const correct = rank === card.rank

  if (!correct && draft.hint === null) {
    draft.hint = { guess: rank, direction: card.rank > rank ? 'higher' : 'lower' }
    return
  }

  const guesserId = draft.guesserId!
  const dealerId = draft.dealerId!
  let result: TurnResult
  if (correct) {
    const first = draft.hint === null
    draft.missStreak = 0
    result = {
      card,
      outcome: first ? 'first' : 'second',
      guesserId,
      drinkerId: dealerId,
      sips: first ? draft.rules.eersteGok : draft.rules.tweedeGok,
      newDealerId: null,
    }
  } else {
    draft.missStreak++
    result = {
      card,
      outcome: 'miss',
      guesserId,
      drinkerId: guesserId,
      sips: Math.abs(rank - card.rank),
      newDealerId: null,
    }
  }
  draft.players.find((p) => p.id === result.drinkerId)!.sipsTotal += result.sips

  draft.deck.shift()
  draft.table.push(card)
  draft.hint = null
  events.push({ t: 'CARD_FLIPPED', card, animSeed: rng.seed() })

  if (draft.deck.length === 0) {
    draft.lastResult = result
    setPhase(draft, events, 'ended')
    return
  }

  if (draft.missStreak >= draft.rules.missers) {
    draft.missStreak = 0
    draft.dealerId = nextPlayerId(draft, dealerId)
    draft.guesserId = nextPlayerId(draft, draft.dealerId)
    result.newDealerId = draft.dealerId
  } else {
    draft.guesserId = nextPlayerId(draft, guesserId)
  }
  draft.lastResult = result
}

/**
 * De volgende verbonden speler na `fromId`, de deler zelf nooit. Is verder
 * iedereen weg, dan telt verbonden niet mee: er moet altijd iemand aan de beurt zijn.
 */
function nextPlayerId(draft: GameState, fromId: string): string {
  const { players, dealerId } = draft
  const start = players.findIndex((p) => p.id === fromId)
  const order = [...players.slice(start + 1), ...players.slice(0, start + 1)].filter(
    (p) => p.id !== dealerId,
  )
  return (order.find((p) => p.connected) ?? order[0]).id
}

function setPhase(draft: GameState, events: EngineEvent[], phase: GamePhase): void {
  draft.phase = phase
  if (phase === 'ended') {
    draft.guesserId = null
    draft.hint = null
  }
  events.push({ t: 'PHASE_CHANGED', phase })
}
