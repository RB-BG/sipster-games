// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { RollSource } from './rng'
import { scoreRoll } from './score'
import type {
  Command,
  DicePair,
  EngineEvent,
  ErrorCode,
  GameState,
  Level,
  PlayerProfile,
  PlayerState,
  RollOutcome,
} from './types'
import { DEFAULT_RULES, MAX_LEVEL, POINTS_PER_LEVEL } from './types'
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
    round: 0,
    turn: null,
    lastOutcome: null,
  }
}

/**
 * De enige plek waar GameState verandert. Puur gegeven de RollSource:
 * met scripted worpen is elke uitkomst deterministisch testbaar.
 * Bij een validatiefout blijft de state onaangeroerd.
 */
export function reduce(state: GameState, cmd: Command, rng: RollSource): ReduceResult {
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
      draft.phase = 'playing'
      draft.round = 1
      draft.turn = { playerId: draft.players[0].id, points: 0 }
      events.push({ t: 'PHASE_CHANGED', phase: 'playing' })
      break

    case 'ROLL':
      roll(draft, events, rng)
      break

    case 'SET_CONNECTED':
      playerById(draft, cmd.playerId).connected = cmd.connected
      break

    case 'FORFEIT_TURN':
      advanceTurn(draft)
      break

    case 'END_GAME':
      draft.phase = 'ended'
      draft.turn = null
      events.push({ t: 'PHASE_CHANGED', phase: 'ended' })
      break
  }

  return { state: draft, events }
}

function newPlayer(profile: PlayerProfile): PlayerState {
  return { ...profile, connected: true, level: 0, sipsTotal: 0, laps: 0 }
}

function roll(draft: GameState, events: EngineEvent[], rng: RollSource): void {
  const turn = draft.turn!
  const dice: DicePair = [rng.roll(), rng.roll()]
  const points = scoreRoll(dice)
  const outcome: RollOutcome = {
    playerId: turn.playerId,
    dice,
    points,
    // Eerst drinken op de stand van vóór de worp, daarna pas verplaatsen.
    drinks: points > 0 ? serveDrinks(draft, points) : [],
    movedTo: null,
    oustedId: null,
  }
  draft.lastOutcome = outcome
  events.push({ t: 'DICE_ROLLED', dice, animSeed: rng.seed() })

  if (points === 0) {
    advanceTurn(draft)
    return
  }
  turn.points += points
  // Een worp levert hooguit 3 punten op, dus nooit twee stelsels tegelijk.
  if (turn.points >= POINTS_PER_LEVEL) {
    turn.points -= POINTS_PER_LEVEL
    moveUp(draft, outcome)
  }
}

function serveDrinks(draft: GameState, points: number): RollOutcome['drinks'] {
  const drinks: RollOutcome['drinks'] = []
  for (const player of draft.players) {
    if (player.level === 0 || !player.connected) continue
    if (player.id === draft.turn!.playerId && !draft.rules.zelfMeedrinken) continue
    const sips = player.level * points
    player.sipsTotal += sips
    drinks.push({ playerId: player.id, sips })
  }
  return drinks
}

/** Een stelsel verder; na de oceaan terug op de kant. Wie er al zat, moet eruit. */
function moveUp(draft: GameState, outcome: RollOutcome): void {
  const player = playerById(draft, outcome.playerId)
  if (player.level === MAX_LEVEL) {
    player.level = 0
    player.laps++
  } else {
    const target = (player.level + 1) as Level
    const occupant = draft.players.find((p) => p.level === target)
    if (occupant) {
      occupant.level = 0
      outcome.oustedId = occupant.id
    }
    player.level = target
  }
  outcome.movedTo = player.level
}

/** Volgende verbonden speler met de klok mee; niemand verbonden = beurt blijft staan. */
function advanceTurn(draft: GameState): void {
  const players = draft.players
  const n = players.length
  const idx = players.findIndex((p) => p.id === draft.turn!.playerId)
  for (let step = 1; step <= n; step++) {
    const candidate = players[(idx + step) % n]
    if (candidate.connected) {
      if (idx + step >= n) draft.round++
      draft.turn = { playerId: candidate.id, points: 0 }
      return
    }
  }
}

function playerById(draft: GameState, id: string): PlayerState {
  return draft.players.find((p) => p.id === id) as PlayerState
}
