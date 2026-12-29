// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { isWaitingFor, stake } from '@sipster/paardenrace/engine/bets'
import { SUITS } from '@sipster/paardenrace/engine/deck'
import { createGame, reduce } from '@sipster/paardenrace/engine/reducer'
import type { Command, GameState } from '@sipster/paardenrace/engine/types'
import type { Move } from '../types'
import { afterTurn, randomTarget, sipDiff, type Adapter } from './types'

/** Ruim genoeg voor elk bezoek: dat stopt bij een baankaart of de finish, niet bij een aantal. */
const MAX_FLIPS = 48

export const paardenrace: Adapter<'paardenrace'> = {
  create(players, house, rng) {
    let state = createGame(players[0], { maxInzet: house.maxInzet })
    for (const profile of players.slice(1)) state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    return reduce(state, { t: 'START_GAME' }, rng).state
  },

  beginVisit(state, order, _house, rng) {
    let next = state.phase === 'payout' ? reduce(state, { t: 'NEXT_RACE' }, rng).state : state
    if (next.phase === 'betting') {
      // Wie er nu niet is, wedt deze race niet mee.
      next = { ...next, players: next.players.map((p) => ({ ...p, sitsOut: !p.connected })) }
    }
    const remaining = Array.from({ length: MAX_FLIPS }, (_, i) => order[i % order.length])
    return { state: next, remaining }
  },

  // Inzetten, verdubbelen en uitdelen gaan voor; `remaining` telt alleen de kaarten.
  actor: (state, remaining) =>
    state.players.find((p) => isWaitingFor(state, p))?.id ??
    (state.phase === 'racing' ? (remaining[0] ?? null) : null),

  play(state, remaining, playerId, move, house, rng) {
    const command = toCommand(state, playerId, move)
    if (!command) return 'INVALID_MOVE'
    const result = reduce(state, command, rng)
    if (result.error) return 'INVALID_MOVE'

    const next = result.state
    const flipped = result.events.find((e) => e.t === 'CARD_FLIPPED')
    // De omgedraaide baankaart is het einde van dit bezoek.
    const isSideCard = next.side.length > state.side.length
    const byId = move.t === 'GIVE' ? playerId : null
    // Wie inzette op het paard dat door de baankaart achteruit gaat.
    const setback = isSideCard && house.baankaart > 0
      ? state.players
          .filter((p) => p.bet?.suit === flipped!.card.suit)
          .map((p) => ({ playerId: p.id, amount: house.baankaart, byId: playerId }))
      : []
    return {
      state: next,
      remaining: isSideCard ? [] : flipped ? afterTurn(remaining, playerId, state.players) : remaining,
      anim: flipped ? { kind: 'card', card: flipped.card, seed: flipped.animSeed } : null,
      facts: flipped ? [{ t: 'card', card: flipped.card, byId: playerId }] : [],
      sips: [...sipDiff(state, next).map((s) => ({ ...s, byId })), ...setback],
    }
  },

  autoMove(state, playerId, rng) {
    switch (state.phase) {
      case 'betting':
        return { t: 'BET', suit: SUITS[rng.pick(SUITS.length)], sips: 1 }
      case 'halfway':
        return { t: 'DOUBLE', double: false }
      case 'payout':
        return { t: 'GIVE', targetId: randomTarget(state.players, playerId, rng) }
      default:
        return { t: 'FLIP' }
    }
  },

  setConnected: (state, playerId, connected, rng) =>
    reduce(state, { t: 'SET_CONNECTED', playerId, connected }, rng).state,

  hide: (state) => ({ ...state, deck: [] }),
}

function toCommand(state: GameState, playerId: string, move: Move): Command | null {
  switch (move.t) {
    case 'BET':
      return { t: 'PLACE_BET', playerId, suit: move.suit, sips: move.sips }
    case 'FLIP':
      return { t: 'FLIP_CARD' }
    case 'DOUBLE':
      return { t: 'CHOOSE_DOUBLE', playerId, double: move.double }
    case 'GIVE': {
      const giver = state.players.find((p) => p.id === playerId)
      if (!giver?.bet) return null
      return { t: 'GIVE_SIPS', playerId, targetPlayerId: move.targetId, amount: portion(giver.bet, giver.toGive) }
    }
    default:
      return null
  }
}

/** De winst (twee keer de inzet) gaat in twee keer weg: per slok tikken duurt te lang. */
export function portion(bet: Parameters<typeof stake>[0], toGive: number): number {
  return Math.min(toGive, stake(bet))
}
