// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Die, ErrorCode, GameState, PlayerProfile, RuleConfig } from '@/engine/types'

/** Hoog dit op bij incompatibele wijzigingen; clients met een andere versie weigeren. */
export const PROTOCOL_VERSION = 1

/** Guest -> host (de host stuurt zijn eigen intents door dezelfde loop, loopback). */
export type Intent =
  | { t: 'JOIN'; profile: PlayerProfile }
  | { t: 'LEAVE' }
  | { t: 'SET_RULES'; rules: RuleConfig }
  | { t: 'START_GAME' }
  | { t: 'ROLL' }
  | { t: 'FILL_GLASS'; amount: number }
  | { t: 'DRINK_GLASS' }
  /** Host-only: sla de beurt van de (weggevallen) actieve speler over. */
  | { t: 'FORFEIT_TURN' }
  | { t: 'END_GAME' }
  | { t: 'REQUEST_SYNC' }

/**
 * Host -> clients. Na elke mutatie gaat de volledige GameState mee (klein object):
 * geen delta's betekent geen desync en triviale reconnect. Het ROLL_EVENT-bericht
 * is transient (puur voor de gelijktijdige worp-animatie); de nieuwe waarden staan
 * ook al in de bijbehorende STATE.
 */
export type GameEvent =
  | { t: 'STATE'; state: GameState }
  | { t: 'ROLL_EVENT'; animId: string; value: Die; animSeed: number }
  | { t: 'ERROR'; code: ErrorCode }
