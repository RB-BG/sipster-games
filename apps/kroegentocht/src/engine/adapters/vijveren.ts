// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createGame, reduce } from '@sipster/vijveren/engine/reducer'
import { DEFAULT_RULES, type GameState } from '@sipster/vijveren/engine/types'
import type { Fact } from '../types'
import { afterTurn, type Adapter } from './types'

/**
 * Voorsprong per beurt. Met één beurt per bezoek komt anders bijna niemand in het
 * water, en juist die status moet door de andere kroegen sijpelen.
 */
export const HEAD_START = 1

function headStart(state: GameState, playerId: string): GameState {
  return { ...state, turn: { playerId, points: HEAD_START } }
}

export const vijveren: Adapter<GameState> = {
  create(players, rng) {
    let state = createGame(players[0], DEFAULT_RULES)
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return reduce(state, { t: 'START_GAME' }, rng).state
  },

  beginVisit: (state, order) => ({
    state: { ...headStart(state, order[0]), lastOutcome: null },
    remaining: order,
  }),

  actor: (state, remaining) => (remaining.length > 0 ? state.turn!.playerId : null),

  play(state, remaining, playerId, move, rng) {
    if (move.t !== 'ROLL') return 'INVALID_MOVE'
    const result = reduce(state, { t: 'ROLL', playerId }, rng)
    if (result.error) return 'INVALID_MOVE'

    const { dice, points, drinks } = result.state.lastOutcome!
    const facts: Fact[] = dice.map((value) => ({ t: 'die', value, byId: playerId }))
    if (dice[0] === dice[1]) facts.push({ t: 'double', value: dice[0], byId: playerId })
    const event = result.events.find((e) => e.t === 'DICE_ROLLED')!
    const left = points === 0 ? afterTurn(remaining, playerId, state.players) : remaining
    return {
      state: points === 0 && left.length > 0 ? headStart(result.state, left[0]) : result.state,
      remaining: left,
      anim: { kind: 'dice', dice: dice.map((value) => ({ value, rolled: true })), seed: event.animSeed },
      facts,
      sips: drinks.map((d) => ({ playerId: d.playerId, amount: d.sips, byId: playerId })),
    }
  },

  // Punten duwen je dieper het water in, en daar drink je ook in andere kroegen om.
  luck: (_, { state }) => -(state.lastOutcome?.points ?? 0),

  autoMove: () => ({ t: 'ROLL' }),

  setConnected: (state, playerId, connected, rng) =>
    reduce(state, { t: 'SET_CONNECTED', playerId, connected }, rng).state,

  hide: (state) => state,
}
