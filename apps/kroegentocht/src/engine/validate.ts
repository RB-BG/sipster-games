// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { pubsUntilShop } from './shop'
import { currentActor, isRunning } from './reducer'
import { completeHouse, validHouse } from './house'
import { DEFAULT_RULES, GAME_IDS, MIN_PUBS } from './types'
import type { Command, ErrorCode, RuleConfig, RunState } from './types'

/** Meer spelers maakt één bezoek te lang. */
export const MAX_PLAYERS = 8
export const PLAFOND = { min: 3, max: 20 }

function validRules(rules: RuleConfig): boolean {
  return (
    Number.isInteger(rules.plafond) &&
    rules.plafond >= PLAFOND.min &&
    rules.plafond <= PLAFOND.max &&
    typeof rules.klok === 'boolean' &&
    Array.isArray(rules.pubs) &&
    rules.pubs.length >= MIN_PUBS &&
    new Set(rules.pubs).size === rules.pubs.length &&
    rules.pubs.every((id) => GAME_IDS.includes(id)) &&
    validHouse(rules.house)
  )
}

/** Regels uit de opslag, mogelijk van een oudere versie zonder route of huisregels. */
export function completeRules(raw: Partial<RuleConfig>): RuleConfig {
  const rules = { ...DEFAULT_RULES, ...raw, house: completeHouse(raw.house) }
  return validRules(rules) ? rules : DEFAULT_RULES
}

/**
 * Controleert of een command nu geldig is; de zet zelf keurt het onderliggende spel.
 * Autorisatie (mag deze peer dit namens deze speler?) is de taak van de host-loop.
 */
export function validateCommand(state: RunState, cmd: Command): ErrorCode | null {
  switch (cmd.t) {
    case 'ADD_PLAYER':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      if (state.players.some((p) => p.id === cmd.profile.id)) return 'ALREADY_JOINED'
      if (state.players.length >= MAX_PLAYERS) return 'GAME_FULL'
      return null

    case 'REMOVE_PLAYER':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      return state.players.some((p) => p.id === cmd.playerId) ? null : 'UNKNOWN_PLAYER'

    case 'SET_RULES':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      return validRules(cmd.rules) ? null : 'INVALID_RULES'

    case 'START_GAME':
      if (state.phase !== 'lobby') return 'WRONG_PHASE'
      return state.players.length < 2 ? 'NOT_ENOUGH_PLAYERS' : null

    case 'PLAY':
      if (state.phase !== 'playing' || state.paused) return 'WRONG_PHASE'
      if (cmd.step !== state.step) return 'STALE_STEP'
      return currentActor(state) === cmd.playerId ? null : 'NOT_YOUR_TURN'

    case 'TIMEOUT':
      if (!isRunning(state) || state.paused) return 'WRONG_PHASE'
      return cmd.step === state.step ? null : 'STALE_STEP'

    case 'FINE':
      if (state.phase !== 'settle' || state.paused || state.games!.kingsen.game.activeRules.length === 0) return 'WRONG_PHASE'
      if (cmd.step !== state.step) return 'STALE_STEP'
      return state.players.some((p) => p.id === cmd.playerId) ? null : 'UNKNOWN_PLAYER'

    case 'SHOP':
      if (state.phase !== 'settle' || state.paused || pubsUntilShop(state.round) > 0) return 'WRONG_PHASE'
      if (cmd.step !== state.step) return 'STALE_STEP'
      return state.players.some((p) => p.id === cmd.playerId) ? null : 'UNKNOWN_PLAYER'

    case 'PAUSE':
      return isRunning(state) && !state.paused ? null : 'WRONG_PHASE'

    case 'RESUME':
      return state.paused ? null : 'WRONG_PHASE'

    case 'SET_CONNECTED':
      return state.players.some((p) => p.id === cmd.playerId) ? null : 'UNKNOWN_PLAYER'

    case 'END_GAME':
      return isRunning(state) ? null : 'WRONG_PHASE'
  }
}
