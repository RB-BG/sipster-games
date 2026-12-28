// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { RollSource } from './rng'
import type { Command, EngineEvent, ErrorCode, GameState, PlayerProfile, PlayerState } from './types'
import { DEFAULT_RULES, GLASS_COUNT } from './types'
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
    glasses: emptyGlasses(),
    turn: null,
    lastRoll: null,
    pending: null,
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
      draft.glasses = emptyGlasses()
      draft.turn = { playerId: draft.players[0].id, fills: 0 }
      events.push({ t: 'PHASE_CHANGED', phase: 'playing' })
      break

    case 'ROLL':
      roll(draft, events, rng)
      break

    case 'FILL_GLASS':
      fillGlass(draft, events, cmd.amount)
      break

    case 'DRINK_GLASS':
      drinkGlass(draft, events)
      break

    case 'SET_CONNECTED':
      playerById(draft, cmd.playerId).connected = cmd.connected
      break

    case 'FORFEIT_TURN':
      // Een glas dat nog leeg moest, blijft gewoon vol op tafel staan.
      advanceTurn(draft)
      break

    case 'END_GAME':
      draft.phase = 'ended'
      draft.turn = null
      draft.pending = null
      events.push({ t: 'PHASE_CHANGED', phase: 'ended' })
      break
  }

  return { state: draft, events }
}

function newPlayer(profile: PlayerProfile): PlayerState {
  return { ...profile, connected: true, sipsTotal: 0, glassesDrunk: 0 }
}

function emptyGlasses(): number[] {
  return Array<number>(GLASS_COUNT).fill(0)
}

function roll(draft: GameState, events: EngineEvent[], rng: RollSource): void {
  const value = rng.roll()
  draft.lastRoll = value
  draft.pending = {
    kind: draft.glasses[value - 1] > 0 ? 'drink' : 'fill',
    playerId: draft.turn!.playerId,
    die: value,
  }
  events.push({ t: 'DIE_ROLLED', value, animSeed: rng.seed() })
}

function fillGlass(draft: GameState, events: EngineEvent[], amount: number): void {
  const { playerId, die } = draft.pending!
  draft.glasses[die - 1] = amount
  draft.pending = null
  events.push({ t: 'GLASS_FILLED', playerId, die, amount })

  draft.turn!.fills++
  if (draft.turn!.fills >= draft.rules.vullingenPerBeurt) advanceTurn(draft)
}

/** Leegdrinken telt niet als vulling: dezelfde speler gooit door. */
function drinkGlass(draft: GameState, events: EngineEvent[]): void {
  const { playerId, die } = draft.pending!
  const amount = draft.glasses[die - 1]
  const player = playerById(draft, playerId)
  player.sipsTotal += amount
  player.glassesDrunk++
  draft.glasses[die - 1] = 0
  draft.pending = null
  events.push({ t: 'GLASS_DRUNK', playerId, die, amount })
}

/** Volgende verbonden speler met de klok mee; niemand verbonden = beurt blijft staan. */
function advanceTurn(draft: GameState): void {
  draft.pending = null
  const players = draft.players
  const n = players.length
  const idx = players.findIndex((p) => p.id === draft.turn!.playerId)
  for (let step = 1; step <= n; step++) {
    const candidate = players[(idx + step) % n]
    if (candidate.connected) {
      if (idx + step >= n) draft.round++
      draft.turn = { playerId: candidate.id, fills: 0 }
      return
    }
  }
}

function playerById(draft: GameState, id: string): PlayerState {
  return draft.players.find((p) => p.id === id) as PlayerState
}
