// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Bet, GameState, PlayerState } from './types'

/** De inzet na eventueel verdubbelen. */
export function stake(bet: Bet): number {
  return bet.doubled ? bet.sips * 2 : bet.sips
}

/** Wat een speler uitdeelt als het eigen paard wint. */
export function winnings(bet: Bet): number {
  return stake(bet) * 2
}

/** Moet deze speler nu nog iets kiezen of uitdelen? */
export function isWaitingFor(state: GameState, player: PlayerState): boolean {
  switch (state.phase) {
    case 'betting':
      return player.bet === null && !player.sitsOut
    case 'halfway':
      return player.bet !== null && player.bet.doubled === null
    case 'payout':
      return player.toGive > 0
    default:
      return false
  }
}
