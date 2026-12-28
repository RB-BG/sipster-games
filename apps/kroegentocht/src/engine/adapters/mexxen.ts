// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createGame, reduce } from '@sipster/mexxen/engine/reducer'
import { is31, scoreRank } from '@sipster/mexxen/engine/score'
import { DEFAULT_RULES, type Command, type GameState } from '@sipster/mexxen/engine/types'
import type { Fact, Move } from '../types'
import type { Adapter, BaseSips } from './types'

/** Kortere beurten dan het losse spel (3), voor het tempo. */
const MAX_THROWS = 2
const RULES = { ...DEFAULT_RULES, ridder: true }

export const mexxen: Adapter<GameState> = {
  create(players, rng) {
    let state = createGame(players[0], RULES)
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return state
  },

  beginVisit(state, order, rng) {
    const next = structuredClone(
      reduce(state, { t: state.phase === 'lobby' ? 'START_GAME' : 'NEXT_ROUND' }, rng).state,
    )
    // De verliezer begint, behalve als die weg is.
    const starter = next.players.find((p) => p.id === next.turn!.playerId)
    if (!starter?.connected) next.turn!.playerId = order[0]
    // De tempo-limiet van het spel zelf houdt alle beurten kort.
    next.round.tempoLimit = MAX_THROWS
    next.turn!.maxThrows = MAX_THROWS
    return { state: next, remaining: [] }
  },

  actor(state) {
    if (state.phase === 'playing') return state.turn!.playerId
    if (state.phase === 'tiebreak') {
      const { playerIds, rolls } = state.tiebreak!
      return playerIds.find((id) => rolls[id] === null) ?? null
    }
    return null
  },

  play(state, remaining, playerId, move, rng) {
    const command = toCommand(state, playerId, move)
    if (!command) return 'INVALID_MOVE'
    const result = reduce(state, command, rng)
    if (result.error) return 'INVALID_MOVE'

    let next = result.state
    let anim = null
    const facts: Fact[] = []
    for (const event of result.events) {
      if (event.t === 'TIEBREAK_ROLLED') {
        anim = { kind: 'dice' as const, dice: [{ value: event.value, rolled: true }], seed: event.animSeed }
        facts.push({ t: 'die', value: event.value, byId: playerId })
      }
      if (event.t === 'DICE_ROLLED') {
        const dice = ([0, 1] as const).map((id) => {
          const i = event.dieIds.indexOf(id)
          return i < 0
            ? { value: state.turn!.dice![id].value, rolled: false }
            : { value: event.values[i], rolled: true }
        })
        anim = { kind: 'dice' as const, dice, seed: event.animSeed }
        for (const value of event.values) facts.push({ t: 'die', value, byId: playerId })
        if (dice[0].value === dice[1].value) {
          facts.push({ t: 'double', value: dice[0].value, byId: playerId })
          // Dubbel 1 is te zeldzaam voor zulke korte bezoeken: zonder ridder telt elke dubbel.
          if (next.ridderId === null) next = { ...next, ridderId: playerId }
        }
      }
    }

    const sips: BaseSips[] = next.sipsLog.slice(state.sipsLog.length).map((entry) => {
      const isRidder = entry.reason === 'ridder'
      const byId = isRidder || entry.reason === 'gekregen31' ? playerId : null
      return { playerId: entry.playerId, amount: entry.amount, byId, ...(isRidder && { ridder: entry.amount }) }
    })
    // Het logboek groeit anders een hele avond door, en gaat bij elke zet over de lijn.
    if (next.phase === 'roundEnd') next = { ...next, sipsLog: [] }
    return { state: next, remaining, anim, facts, sips }
  },

  luck(before, { anim }) {
    if (anim?.kind !== 'dice') return 0
    const [a, b] = anim.dice.map((d) => d.value)
    // In de kamp drinkt de hoogste.
    if (before.phase === 'tiebreak') return -a
    // 31 is slokken uitdelen en nog eens gooien; alleen mex is beter.
    return is31(a, b) ? 900 : scoreRank(a, b)
  },

  autoMove(state, playerId) {
    const turn = state.turn
    if (turn?.pending31) {
      const others = state.players.filter((p) => p.id !== playerId)
      return { t: 'GIVE', targetId: (others.find((p) => p.connected) ?? others[0]).id }
    }
    if (state.phase === 'tiebreak' || !turn?.dice) return { t: 'ROLL' }
    return is31(turn.dice[0].value, turn.dice[1].value) ? { t: 'ROLL' } : { t: 'STAND' }
  },

  setConnected: (state, playerId, connected, rng) =>
    reduce(state, { t: 'SET_CONNECTED', playerId, connected }, rng).state,

  hide: (state) => state,
}

function toCommand(state: GameState, playerId: string, move: Move): Command | null {
  switch (move.t) {
    case 'ROLL':
      return { t: state.phase === 'tiebreak' ? 'TIEBREAK_ROLL' : 'ROLL', playerId }
    case 'HOLD':
      return { t: move.hold ? 'HOLD_DIE' : 'PICKUP_DIE', playerId, dieId: move.dieId }
    case 'STAND':
      return { t: 'END_TURN', playerId }
    case 'GIVE':
      return { t: 'GIVE_SIPS_31', playerId, targetPlayerId: move.targetId }
    default:
      return null
  }
}

