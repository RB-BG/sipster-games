// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Command, ErrorCode, GameState, RuleConfig } from './types'

/** Weert lobby-flooding; de bron raadt maximaal 6 aan. */
export const MAX_PLAYERS = 12

/** Grenzen per huisregel, gedeeld met de RulesEditor. */
export const RULE_LIMITS: Record<keyof RuleConfig, { min: number; max: number }> = {
  vullingenPerBeurt: { min: 1, max: 3 },
  maxSlokken: { min: 2, max: 10 },
}

function inRange(value: number, { min, max }: { min: number; max: number }): boolean {
  return Number.isInteger(value) && value >= min && value <= max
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
      if (!inRange(cmd.rules.vullingenPerBeurt, RULE_LIMITS.vullingenPerBeurt)) return 'INVALID_RULES'
      if (!inRange(cmd.rules.maxSlokken, RULE_LIMITS.maxSlokken)) return 'INVALID_RULES'
      return null

    case 'START_GAME':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      if (state.players.length < 2) return 'NOT_ENOUGH_PLAYERS'
      return null

    case 'ROLL':
      if (state.phase !== 'playing' || state.turn === null) return 'WRONG_PHASE'
      if (state.turn.playerId !== cmd.playerId) return 'NOT_YOUR_TURN'
      if (state.pending !== null) return 'PENDING_INPUT'
      return null

    case 'FILL_GLASS':
      if (state.phase !== 'playing') return 'WRONG_PHASE'
      if (state.pending?.kind !== 'fill') return 'NOT_PENDING'
      if (state.pending.playerId !== cmd.playerId) return 'NOT_YOUR_TURN'
      if (!inRange(cmd.amount, { min: 1, max: state.rules.maxSlokken })) return 'INVALID_AMOUNT'
      return null

    case 'DRINK_GLASS':
      if (state.phase !== 'playing') return 'WRONG_PHASE'
      if (state.pending?.kind !== 'drink') return 'NOT_PENDING'
      if (state.pending.playerId !== cmd.playerId) return 'NOT_YOUR_TURN'
      return null

    case 'SET_CONNECTED':
      if (!state.players.some((p) => p.id === cmd.playerId)) return 'UNKNOWN_PLAYER'
      return null

    case 'FORFEIT_TURN':
      if (state.phase !== 'playing' || state.turn === null) return 'WRONG_PHASE'
      return null

    case 'END_GAME':
      if (state.phase !== 'playing') return 'WRONG_PHASE'
      return null
  }
}
