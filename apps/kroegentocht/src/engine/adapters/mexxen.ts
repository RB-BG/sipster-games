// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createGame, reduce } from '@sipster/mexxen/engine/reducer'
import { is31, scoreRank } from '@sipster/mexxen/engine/score'
import { DEFAULT_RULES, type Command, type GameState } from '@sipster/mexxen/engine/types'
import type { Fact, Move } from '../types'
import type { Adapter, BaseSips } from './types'

/**
 * Iedereen maakt zijn worpen vol. Alleen met de tempo-regel mag de eerste eerder stoppen:
 * daarmee bepaalt die het aantal worpen voor de rest.
 */
export function canStand({ rules, turn, players }: GameState): boolean {
  if (!rules.tempo || !turn?.dice || turn.pending31 || players.some((p) => p.hasPlayedThisRound)) return false
  return !is31(turn.dice[0].value, turn.dice[1].value)
}

export const mexxen: Adapter<'mexxen'> = {
  create(players, house, rng) {
    let state = createGame(players[0], {
      ...DEFAULT_RULES,
      standaardSlokken: house.slokken,
      tempo: house.tempo,
      omgekeerdeMex: house.omgekeerdeMex,
      ridder: house.ridder,
      dubbeleRidder: house.dubbeleRidder,
      tiebreakHoogsteVerliest: house.kampHoogste,
    })
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return state
  },

  beginVisit(state, order, house, rng) {
    const next = structuredClone(
      reduce(state, { t: state.phase === 'lobby' ? 'START_GAME' : 'NEXT_ROUND' }, rng).state,
    )
    // De verliezer begint, behalve als die weg is.
    const starter = next.players.find((p) => p.id === next.turn!.playerId)
    if (!starter?.connected) next.turn!.playerId = order[0]
    // De tempo-limiet van het spel zelf houdt alle beurten kort; met de tempo-regel zet de eerste hem.
    if (!house.tempo) next.round.tempoLimit = house.worpen
    next.turn!.maxThrows = house.worpen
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

  play(state, remaining, playerId, move, house, rng) {
    const command = toCommand(state, playerId, move)
    if (!command || (move.t === 'STAND' && !canStand(state))) return 'INVALID_MOVE'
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
      if (event.t === 'FLIPPED_65') {
        anim = { kind: 'dice' as const, dice: event.values.map((value) => ({ value, rolled: true })), seed: rng.seed() }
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
          if (house.ridder && next.ridderId === null) next = { ...next, ridderId: playerId }
        }
      }
    }

    // Een dubbele ridder drinkt twee keer het aantal ogen.
    const eyes = facts.find((f) => f.t === 'double')?.value
    const sips: BaseSips[] = next.sipsLog.slice(state.sipsLog.length).map((entry) => {
      const isRidder = entry.reason === 'ridder'
      const byId = isRidder || entry.reason === 'gekregen31' ? playerId : null
      return { playerId: entry.playerId, amount: entry.amount, byId, ...(isRidder && { ridder: eyes ?? entry.amount }) }
    })
    // Het logboek groeit anders een hele avond door, en gaat bij elke zet over de lijn.
    if (next.phase === 'roundEnd') next = { ...next, sipsLog: [] }
    return { state: next, remaining, anim, facts, sips }
  },

  luck(before, { anim }) {
    if (anim?.kind !== 'dice') return 0
    const [a, b] = anim.dice.map((d) => d.value)
    if (before.phase === 'tiebreak') return before.rules.tiebreakHoogsteVerliest ? -a : a
    // 31 is slokken uitdelen en nog eens gooien; alleen mex is beter.
    return is31(a, b) ? 900 : scoreRank(a, b)
  },

  autoMove(state, playerId) {
    const turn = state.turn
    if (turn?.pending31) {
      const others = state.players.filter((p) => p.id !== playerId)
      return { t: 'GIVE', targetId: (others.find((p) => p.connected) ?? others[0]).id }
    }
    // Na de laatste worp ligt er alleen nog iets open als het een 65 is die om mag.
    return turn && turn.throwsUsed >= turn.maxThrows ? { t: 'TURN65' } : { t: 'ROLL' }
  },

  setConnected: (state, playerId, connected, rng) =>
    reduce(state, { t: 'SET_CONNECTED', playerId, connected }, rng).state,

  hide: (state) => state,
}

function toCommand(state: GameState, playerId: string, move: Move): Command | null {
  switch (move.t) {
    case 'ROLL':
      return { t: state.phase === 'tiebreak' ? 'TIEBREAK_ROLL' : 'ROLL', playerId }
    case 'STAND':
      return { t: 'END_TURN', playerId }
    case 'TURN65':
      return { t: 'FLIP_65', playerId }
    case 'GIVE':
      return { t: 'GIVE_SIPS_31', playerId, targetPlayerId: move.targetId }
    default:
      return null
  }
}

