// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { RANKS } from '@sipster/core/cards/deck'
import { createGame, reduce, viewFor } from '@sipster/dealer/engine/reducer'
import type { GameState } from '@sipster/dealer/engine/types'
import { fitsHint } from '@sipster/dealer/engine/validate'
import type { Adapter } from './types'
import { afterTurn, sipDiff } from './types'

/** Milder dan los (10 en 5): daar is een potje 52 kaarten, hier drink je ook elders. */
const RULES = { eersteGok: 6, tweedeGok: 3, missers: 3 }

export const dealer: Adapter<GameState> = {
  create(players, rng) {
    let state = createGame(players[0], RULES)
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return reduce(state, { t: 'START_GAME' }, rng).state
  },

  beginVisit(state, order, rng) {
    const next = structuredClone(state)
    if (next.phase === 'ended') {
      // Stapel op: opnieuw schudden, de deler blijft.
      next.phase = 'guessing'
      next.deck = rng.shuffle()
      next.table = []
    }
    if (!order.includes(next.dealerId!)) next.dealerId = order[0]
    const guessers = order.filter((id) => id !== next.dealerId)
    // Met z'n tweeën is één kaart geen ronde.
    const remaining = guessers.length === 1 ? [...guessers, ...guessers] : guessers
    next.guesserId = remaining[0] ?? null
    next.hint = null
    next.lastResult = null
    return { state: next, remaining }
  },

  actor: (state, remaining) =>
    state.phase === 'guessing' && remaining.length > 0 ? state.guesserId : null,

  play(state, remaining, playerId, move, rng) {
    if (move.t !== 'GUESS') return 'INVALID_MOVE'
    const command = { t: 'GUESS' as const, playerId, rank: move.rank, turn: state.table.length }
    const result = reduce(state, command, rng)
    if (result.error) return 'INVALID_MOVE'

    const flipped = result.events.find((e) => e.t === 'CARD_FLIPPED')
    // Alleen een hint: dezelfde speler raadt nog een keer.
    if (!flipped) return { state: result.state, remaining, anim: null, facts: [], sips: [] }

    const next = { ...result.state }
    // Een verse deler hoeft dit bezoek niet meer te raden.
    const left = afterTurn(remaining, playerId, state.players).filter((id) => id !== next.dealerId)
    if (left.length > 0 && next.phase === 'guessing') next.guesserId = left[0]
    return {
      state: next,
      remaining: left,
      anim: { kind: 'card', card: flipped.card, seed: flipped.animSeed },
      facts: [{ t: 'card', card: flipped.card, byId: playerId }],
      sips: sipDiff(state, next).map((s) => ({ ...s, byId: s.playerId === playerId ? null : playerId })),
    }
  },

  nextCard: (state) => state.deck[0] ?? null,

  autoMove(state) {
    // Het midden van wat nog kan.
    const options = RANKS.filter((rank) => fitsHint(state.hint, rank))
    return { t: 'GUESS', rank: options[Math.floor(options.length / 2)] }
  },

  setConnected: (state, playerId, connected, rng) =>
    reduce(state, { t: 'SET_CONNECTED', playerId, connected }, rng).state,

  hide: viewFor,
}
