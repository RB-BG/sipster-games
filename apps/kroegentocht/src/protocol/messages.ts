// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Anim, ErrorCode, Move, PlayerProfile, RuleConfig, RunState, ShopAction } from '@/engine/types'

/** Hoog dit op bij incompatibele wijzigingen; clients met een andere versie weigeren. */
export const PROTOCOL_VERSION = 4

/** Guest -> host (de host stuurt zijn eigen intents door dezelfde loop, loopback). */
export type Intent =
  | { t: 'JOIN'; profile: PlayerProfile }
  | { t: 'LEAVE' }
  | { t: 'SET_RULES'; rules: RuleConfig }
  | { t: 'START_GAME' }
  | { t: 'PLAY'; step: number; move: Move }
  /** Host-only: niet langer op de klok (of een speler) wachten. */
  | { t: 'SKIP'; step: number }
  /** Host-only: boete voor een gebroken Kingsen-regel. */
  | { t: 'FINE'; targetId: string; step: number }
  | { t: 'SHOP'; step: number; action: ShopAction }
  | { t: 'PAUSE' }
  | { t: 'RESUME' }
  | { t: 'END_GAME' }
  | { t: 'REQUEST_SYNC' }

/**
 * Host -> clients. Na elke mutatie krijgt iedere speler zijn eigen volledige weergave:
 * geen delta's betekent geen desync en triviale reconnect. ANIM is transient; de
 * uitkomst staat ook al in de bijbehorende STATE.
 */
export type GameEvent =
  | { t: 'STATE'; state: RunState }
  | { t: 'ANIM'; anim: Anim }
  | { t: 'ERROR'; code: ErrorCode }
