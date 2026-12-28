// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { isWaitingFor } from './bets'
import { SUITS } from './deck'
import type { Command, ErrorCode, GameState } from './types'

/** Meer stoelen dan dit is geen kringetje meer; weert ook lobby-flooding. */
export const MAX_PLAYERS = 12
export const MAX_INZET = 10

/**
 * Controleert of een command nu geldig is. Puur: geen state-mutatie.
 * Autorisatie (mag deze peer dit namens deze speler?) is de taak van de
 * host-loop, niet van de engine: hotseat kent geen peers.
 */
export function validateCommand(state: GameState, cmd: Command): ErrorCode | null {
  switch (cmd.t) {
    case 'ADD_PLAYER':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      if (state.players.some((p) => p.id === cmd.profile.id)) return 'ALREADY_JOINED'
      if (state.players.length >= MAX_PLAYERS) return 'GAME_FULL'
      return null

    case 'REMOVE_PLAYER':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      if (!state.players.some((p) => p.id === cmd.playerId)) return 'UNKNOWN_PLAYER'
      return null

    case 'SET_RULES':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      if (!Number.isInteger(cmd.rules.maxInzet)) return 'INVALID_RULES'
      if (cmd.rules.maxInzet < 1 || cmd.rules.maxInzet > MAX_INZET) return 'INVALID_RULES'
      return null

    case 'START_GAME':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      if (state.players.length < 2) return 'NOT_ENOUGH_PLAYERS'
      return null

    case 'PLACE_BET': {
      if (state.phase !== 'betting') return 'WRONG_PHASE'
      const player = state.players.find((p) => p.id === cmd.playerId)
      if (!player) return 'UNKNOWN_PLAYER'
      if (!isWaitingFor(state, player)) return 'ALREADY_CHOSEN'
      if (!SUITS.includes(cmd.suit)) return 'INVALID_BET'
      if (!Number.isInteger(cmd.sips)) return 'INVALID_BET'
      if (cmd.sips < 1 || cmd.sips > state.rules.maxInzet) return 'INVALID_BET'
      return null
    }

    case 'FLIP_CARD':
      return state.phase === 'racing' ? null : 'WRONG_PHASE'

    case 'CHOOSE_DOUBLE': {
      if (state.phase !== 'halfway') return 'WRONG_PHASE'
      const player = state.players.find((p) => p.id === cmd.playerId)
      if (!player) return 'UNKNOWN_PLAYER'
      if (!isWaitingFor(state, player)) return 'ALREADY_CHOSEN'
      return null
    }

    case 'GIVE_SIPS': {
      if (state.phase !== 'payout') return 'WRONG_PHASE'
      const giver = state.players.find((p) => p.id === cmd.playerId)
      if (!giver) return 'UNKNOWN_PLAYER'
      if (giver.toGive === 0) return 'NOT_PENDING'
      if (cmd.targetPlayerId === cmd.playerId) return 'INVALID_TARGET'
      if (!state.players.some((p) => p.id === cmd.targetPlayerId)) return 'INVALID_TARGET'
      if (!Number.isInteger(cmd.amount)) return 'INVALID_AMOUNT'
      if (cmd.amount < 1 || cmd.amount > giver.toGive) return 'INVALID_AMOUNT'
      return null
    }

    case 'SET_CONNECTED':
      if (!state.players.some((p) => p.id === cmd.playerId)) return 'UNKNOWN_PLAYER'
      return null

    case 'SKIP_WAITING':
      if (!state.players.some((p) => p.id !== state.hostId && isWaitingFor(state, p))) {
        return 'NOT_PENDING'
      }
      return null

    case 'NEXT_RACE':
      if (state.phase !== 'payout') return 'WRONG_PHASE'
      if (state.players.some((p) => p.connected && isWaitingFor(state, p))) return 'PENDING_INPUT'
      return null

    case 'END_GAME':
      if (state.phase === 'lobby' || state.phase === 'ended') return 'WRONG_PHASE'
      return null
  }
}
