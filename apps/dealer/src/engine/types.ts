// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Card, Rank } from '@sipster/core/cards/types'

export type { Card, Rank, Suit } from '@sipster/core/cards/types'

export type GamePhase = 'lobby' | 'guessing' | 'ended'

export interface RuleConfig {
  /** Slokken voor de deler als de eerste gok goed is. */
  eersteGok: number
  /** Slokken voor de deler als de tweede gok goed is. */
  tweedeGok: number
  /** Aantal missers op rij voordat de deler wisselt. */
  missers: number
}

export const DEFAULT_RULES: RuleConfig = {
  eersteGok: 10,
  tweedeGok: 5,
  missers: 3,
}

export interface PlayerProfile {
  id: string
  name: string
  emoji: string
}

export interface PlayerState extends PlayerProfile {
  connected: boolean
  sipsTotal: number
}

/** De eerste, foute gok en waar de kaart ligt ten opzichte daarvan. */
export interface Hint {
  guess: Rank
  direction: 'higher' | 'lower'
}

/** Afloop van de vorige beurt, voor de tekst naast de open kaart. */
export interface TurnResult {
  card: Card
  outcome: 'first' | 'second' | 'miss'
  guesserId: string
  drinkerId: string
  sips: number
  /** Gevuld als de deler door deze beurt wisselde. */
  newDealerId: string | null
}

export interface GameState {
  /** Monotoon oplopend, voor snapshot-ordering bij guests. */
  version: number
  phase: GamePhase
  rules: RuleConfig
  hostId: string
  /** Volgorde in de array = speelvolgorde (met de klok mee). */
  players: PlayerState[]
  /** De resterende stapel, bovenste kaart eerst. Alleen op de host gevuld. */
  deck: Card[]
  /** De bovenste kaart, alleen gevuld in de weergave van de deler (zie viewFor). */
  peek: Card | null
  dealerId: string | null
  guesserId: string | null
  /** null = eerste gok. */
  hint: Hint | null
  /** Missers op rij sinds de laatste goede gok of dealerwissel. */
  missStreak: number
  /** Alle gespeelde kaarten, open op tafel. */
  table: Card[]
  lastResult: TurnResult | null
}

export type Command =
  | { t: 'ADD_PLAYER'; profile: PlayerProfile }
  | { t: 'REMOVE_PLAYER'; playerId: string }
  | { t: 'SET_RULES'; rules: RuleConfig }
  | { t: 'START_GAME' }
  /**
   * `turn` = het aantal kaarten op tafel toen de speler gokte. Zo telt een late
   * of dubbele tik nooit als gok op de volgende kaart.
   */
  | { t: 'GUESS'; playerId: string; rank: Rank; turn: number }
  | { t: 'SET_CONNECTED'; playerId: string; connected: boolean }
  /** Host slaat de speler over die moet raden. */
  | { t: 'SKIP_TURN' }
  | { t: 'END_GAME' }

/** Transiente gebeurtenissen voor animatie en geluid; state is al bijgewerkt. */
export type EngineEvent =
  | { t: 'CARD_FLIPPED'; card: Card; animSeed: number }
  | { t: 'PHASE_CHANGED'; phase: GamePhase }

export type ErrorCode =
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'NOT_ENOUGH_PLAYERS'
  | 'ALREADY_JOINED'
  | 'UNKNOWN_PLAYER'
  | 'STALE_GUESS'
  | 'INVALID_GUESS'
  | 'INVALID_RULES'
  | 'GAME_FULL'
  | 'HOST_ONLY'
  /** Bericht van buiten met een onverwachte vorm; komt nooit uit de engine zelf. */
  | 'MALFORMED'
