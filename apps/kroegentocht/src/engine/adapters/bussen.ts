// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { flatFlipOrder, PYRAMID_ROW_SIZES } from '@sipster/bussen/engine/pyramid'
import { createGame, reduce, type ReduceResult } from '@sipster/bussen/engine/reducer'
import type { AnswerChoice, GameState, PlayerState } from '@sipster/bussen/engine/types'
import type { RunSource } from '../rng'
import type { Card, Fact } from '../types'
import { randomTarget, sipDiff, type Adapter } from './types'

/** Alleen het voorspel. Zonder bluffen, want anders moet bij elke kaart iedereen kiezen. */
const RULES = { bluffen: false, metBus: false, busLengte: 5 }
/** Twee vragen of een half stuk piramide per bezoek: vier bezoeken voor een heel potje. */
const QUESTIONS_PER_VISIT = 2
const FIRST_PYRAMID_VISIT = PYRAMID_ROW_SIZES[0] + PYRAMID_ROW_SIZES[1]
const PYRAMID_SIZE = PYRAMID_ROW_SIZES.reduce((a, b) => a + b, 0)

export const CHOICES: [AnswerChoice, AnswerChoice][] = [
  ['rood', 'zwart'],
  ['hoger', 'lager'],
  ['binnen', 'buiten'],
  ['heb', 'niet'],
]

/** Wie de omgedraaide kaart in de hand heeft: die legt af en deelt uit. */
export function claimant(state: GameState): PlayerState | null {
  const rank = state.pyramid?.currentRank
  if (!rank) return null
  return state.players.find((p) => p.connected && p.hand.some((c) => c.rank === rank)) ?? null
}

/** Weggevallen spelers krijgen hun kaart wel, anders kloppen de volgende vragen niet. */
function skipAway(state: GameState, remaining: string[], rng: RunSource) {
  let left = remaining
  while (left.length > 0 && !state.players.find((p) => p.id === left[0])!.connected) {
    state = reduce(state, { t: 'FORFEIT_TURN' }, rng).state
    left = left.slice(1)
  }
  return { state, remaining: left }
}

export const bussen: Adapter<'bussen'> = {
  create(players, house, rng) {
    let state = createGame(players[0], { ...RULES, standaardSlokken: house.slokken })
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return reduce(state, { t: 'START_GAME' }, rng).state
  },

  beginVisit(state, order, _house, rng) {
    let next = structuredClone(state)
    if (next.pyramid && next.pyramid.flipIndex >= PYRAMID_SIZE) {
      next = reduce({ ...next, phase: 'lobby', pyramid: null }, { t: 'START_GAME' }, rng).state
    }
    if (next.phase === 'questions') {
      // Bussen loopt zelf de tafel rond; de volgorde aan tafel bepaalt dus wie begint.
      const first = next.players.findIndex((p) => p.id === order[0])
      next.players = [...next.players.slice(first), ...next.players.slice(0, first)]
      next.turn!.playerId = order[0]
      const seats = next.players.map((p) => p.id)
      return skipAway(next, Array.from({ length: QUESTIONS_PER_VISIT }, () => seats).flat(), rng)
    }
    const pyramid = next.pyramid!
    pyramid.currentRank = null
    const end = pyramid.flipIndex < FIRST_PYRAMID_VISIT ? FIRST_PYRAMID_VISIT : PYRAMID_SIZE
    const remaining = Array.from({ length: end - pyramid.flipIndex }, (_, i) => order[i % order.length])
    return { state: next, remaining }
  },

  actor: (state, remaining) =>
    state.pendingGive?.playerId ?? claimant(state)?.id ?? remaining[0] ?? null,

  play(state, remaining, playerId, move, _house, rng) {
    let result: ReduceResult
    let card: Card | null = null
    let seed = 0
    let left = remaining

    if (state.phase === 'questions') {
      if (move.t === 'ANSWER') result = reduce(state, { t: 'ANSWER', playerId, choice: move.choice }, rng)
      else if (move.t === 'GIVE') result = reduce(state, { t: 'GIVE_SIPS', playerId, targetPlayerId: move.targetId }, rng)
      else return 'INVALID_MOVE'
      const dealt = result.events.find((e) => e.t === 'CARD_DEALT')
      if (dealt) ({ card, animSeed: seed } = dealt)
      // Goed geraden: eerst nog uitdelen.
      if (!result.error && !result.state.pendingGive) left = remaining.slice(1)
    } else if (claimant(state)) {
      if (move.t !== 'GIVE') return 'INVALID_MOVE'
      const held = claimant(state)!.hand.find((c) => c.rank === state.pyramid!.currentRank)!
      const claimed = reduce(state, { t: 'PLAY_CARD', playerId, card: held }, rng)
      if (claimed.error) return 'INVALID_MOVE'
      result = reduce(claimed.state, { t: 'GIVE_SIPS', playerId, targetPlayerId: move.targetId }, rng)
    } else {
      if (move.t !== 'FLIP') return 'INVALID_MOVE'
      result = reduce(state, { t: 'FLIP_PYRAMID', playerId }, rng)
      const flipped = result.events.find((e) => e.t === 'CARD_FLIPPED')
      if (flipped) ({ card, animSeed: seed } = flipped)
      left = remaining.slice(1)
    }
    if (result.error) return 'INVALID_MOVE'

    const sips = sipDiff(state, result.state).map((s) => ({ ...s, byId: s.playerId === playerId ? null : playerId }))
    // Het logboek groeit anders een hele avond door, en gaat bij elke zet over de lijn.
    const next = { ...result.state, sipsLog: [] }
    const facts: Fact[] = card ? [{ t: 'card', card, byId: playerId }] : []
    return {
      ...(state.phase === 'questions' && left !== remaining ? skipAway(next, left, rng) : { state: next, remaining: left }),
      anim: card ? { kind: 'card', card, seed } : null,
      facts,
      sips,
    }
  },

  nextCard(state) {
    // Alleen bij hoger/lager en binnen/buiten zegt hoog of laag iets.
    const question = state.pendingGive ? null : state.turn?.questionIndex
    return question === 1 || question === 2 ? (state.deck[state.drawIndex] ?? null) : null
  },

  autoMove(state, playerId, rng) {
    if (state.pendingGive || claimant(state)) {
      return { t: 'GIVE', targetId: randomTarget(state.players, playerId, rng) }
    }
    if (state.phase === 'questions') return { t: 'ANSWER', choice: CHOICES[state.turn!.questionIndex][rng.pick(2)] }
    return { t: 'FLIP' }
  },

  setConnected: (state, playerId, connected, rng) =>
    reduce(state, { t: 'SET_CONNECTED', playerId, connected }, rng).state,

  hide(state) {
    if (!state.pyramid) return { ...state, deck: [] }
    // Dichte piramidekaarten mogen er niet als echte kaart in zitten.
    const open = new Set(flatFlipOrder(state.pyramid.rows).slice(0, state.pyramid.flipIndex).map((c) => c.card))
    const rows = state.pyramid.rows.map((row) =>
      row.map((card): Card => (open.has(card) ? card : { suit: 'spades', rank: 2 })),
    )
    return { ...state, deck: [], pyramid: { ...state.pyramid, rows } }
  },
}
