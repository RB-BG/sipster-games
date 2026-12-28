// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createGame, reduce } from '@sipster/kaputt/engine/reducer'
import type { Command, GameState } from '@sipster/kaputt/engine/types'
import type { Fact, Move } from '../types'
import { sipDiff, afterTurn, type Adapter } from './types'

const RULES = { vullingenPerBeurt: 1, maxSlokken: 5 }
/** Wie te laat kiest, schenkt een gemiddeld glas in. */
const AUTO_FILL = 3

export const kaputt: Adapter<GameState> = {
  create(players, rng) {
    let state = createGame(players[0], RULES)
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return reduce(state, { t: 'START_GAME' }, rng).state
  },

  beginVisit: (state, order) => ({
    state: { ...state, turn: { playerId: order[0], fills: 0 }, pending: null },
    remaining: order,
  }),

  actor: (state, remaining) => (remaining.length > 0 ? state.turn!.playerId : null),

  play(state, remaining, playerId, move, rng) {
    const command = toCommand(playerId, move)
    if (!command) return 'INVALID_MOVE'
    const result = reduce(state, command, rng)
    if (result.error) return 'INVALID_MOVE'

    let anim = null
    const facts: Fact[] = []
    let left = remaining
    for (const event of result.events) {
      if (event.t === 'DIE_ROLLED') {
        anim = { kind: 'dice' as const, dice: [{ value: event.value, rolled: true }], seed: event.animSeed }
        facts.push({ t: 'die', value: event.value, byId: playerId })
      }
      // Eén vulling per beurt: na het inschenken is de volgende aan zet.
      if (event.t === 'GLASS_FILLED') left = afterTurn(remaining, playerId, state.players)
    }
    const sips = sipDiff(state, result.state).map((s) => ({ ...s, byId: null }))
    const next =
      left !== remaining && left.length > 0
        ? { ...result.state, turn: { playerId: left[0], fills: 0 } }
        : result.state
    return { state: next, remaining: left, anim, facts, sips }
  },

  luck: (_, { state }) => (state.pending?.kind === 'fill' ? 1 : 0),

  autoMove(state) {
    if (state.pending?.kind === 'fill') return { t: 'FILL', amount: AUTO_FILL }
    return state.pending ? { t: 'DRINK' } : { t: 'ROLL' }
  },

  setConnected: (state, playerId, connected, rng) =>
    reduce(state, { t: 'SET_CONNECTED', playerId, connected }, rng).state,

  hide: (state) => state,
}

function toCommand(playerId: string, move: Move): Command | null {
  switch (move.t) {
    case 'ROLL':
      return { t: 'ROLL', playerId }
    case 'FILL':
      return { t: 'FILL_GLASS', playerId, amount: move.amount }
    case 'DRINK':
      return { t: 'DRINK_GLASS', playerId }
    default:
      return null
  }
}
