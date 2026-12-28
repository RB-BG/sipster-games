// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { RANKS } from './deck'
import type { Command, ErrorCode, GameState, Hint, Rank, RuleConfig } from './types'

/** Meer stoelen dan dit is geen kringetje meer; weert ook lobby-flooding. */
export const MAX_PLAYERS = 12
export const MAX_SIPS = 20
export const MAX_MISSERS = 6

/** Na een hint moet de tweede gok in de aangegeven richting liggen. */
export function fitsHint(hint: Hint | null, rank: Rank): boolean {
  if (hint === null) return true
  return hint.direction === 'higher' ? rank > hint.guess : rank < hint.guess
}

function within(value: number, max: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= max
}

function validRules(rules: RuleConfig): boolean {
  return (
    within(rules.eersteGok, MAX_SIPS) &&
    within(rules.tweedeGok, MAX_SIPS) &&
    within(rules.missers, MAX_MISSERS)
  )
}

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
      return validRules(cmd.rules) ? null : 'INVALID_RULES'

    case 'START_GAME':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      if (state.players.length < 2) return 'NOT_ENOUGH_PLAYERS'
      return null

    case 'GUESS':
      if (state.phase !== 'guessing') return 'WRONG_PHASE'
      if (state.guesserId !== cmd.playerId) return 'NOT_YOUR_TURN'
      if (cmd.turn !== state.table.length) return 'STALE_GUESS'
      if (!RANKS.includes(cmd.rank) || !fitsHint(state.hint, cmd.rank)) return 'INVALID_GUESS'
      return null

    case 'SET_CONNECTED':
      if (!state.players.some((p) => p.id === cmd.playerId)) return 'UNKNOWN_PLAYER'
      return null

    case 'SKIP_TURN':
    case 'END_GAME':
      return state.phase === 'guessing' ? null : 'WRONG_PHASE'
  }
}
