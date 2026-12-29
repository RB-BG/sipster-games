// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createGame, reduce } from '@sipster/vijveren/engine/reducer'
import type { GameState } from '@sipster/vijveren/engine/types'
import type { Fact } from '../types'
import { afterTurn, type Adapter } from './types'

function startTurn(state: GameState, playerId: string, points: number): GameState {
  return { ...state, turn: { playerId, points } }
}

export const vijveren: Adapter<'vijveren'> = {
  create(players, house, rng) {
    let state = createGame(players[0], { zelfMeedrinken: house.zelfMeedrinken })
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return reduce(state, { t: 'START_GAME' }, rng).state
  },

  beginVisit: (state, order, house) => ({
    state: { ...startTurn(state, order[0], house.voorsprong), lastOutcome: null },
    remaining: order,
  }),

  actor: (state, remaining) => (remaining.length > 0 ? state.turn!.playerId : null),

  play(state, remaining, playerId, move, house, rng) {
    if (move.t !== 'ROLL') return 'INVALID_MOVE'
    const result = reduce(state, { t: 'ROLL', playerId }, rng)
    if (result.error) return 'INVALID_MOVE'

    const { dice, points, drinks } = result.state.lastOutcome!
    const facts: Fact[] = dice.map((value) => ({ t: 'die', value, byId: playerId }))
    if (dice[0] === dice[1]) facts.push({ t: 'double', value: dice[0], byId: playerId })
    const event = result.events.find((e) => e.t === 'DICE_ROLLED')!
    const left = points === 0 ? afterTurn(remaining, playerId, state.players) : remaining
    return {
      state: points === 0 && left.length > 0 ? startTurn(result.state, left[0], house.voorsprong) : result.state,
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
