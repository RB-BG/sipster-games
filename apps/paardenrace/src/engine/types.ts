// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Card, Suit } from '@sipster/core/cards/types'

export type { Card, Rank, Suit } from '@sipster/core/cards/types'

/** halfway = de race ligt stil en iedereen kiest of de inzet verdubbelt. */
export type GamePhase = 'lobby' | 'betting' | 'racing' | 'halfway' | 'payout' | 'ended'

/** Vak waarop een paard wint. */
export const FINISH = 8
/** Vak waarop het eerste paard de verdubbel-keuze opent. */
export const HALFWAY = 4
/** Baankaarten: één per vak tussen start en finish. */
export const SIDE_CARDS = FINISH - 1

export interface RuleConfig {
  /** Hoogste inzet per race, in slokken. */
  maxInzet: number
}

export const DEFAULT_RULES: RuleConfig = {
  maxInzet: 5,
}

export interface PlayerProfile {
  id: string
  name: string
  emoji: string
}

export interface Bet {
  suit: Suit
  /** De oorspronkelijke inzet, vóór verdubbelen. */
  sips: number
  /** null = nog niet gekozen. */
  doubled: boolean | null
}

export interface PlayerState extends PlayerProfile {
  connected: boolean
  /** null = nog niet ingezet, of deze race overgeslagen (zie sitsOut). */
  bet: Bet | null
  /** Deze race door de host overgeslagen bij het inzetten. */
  sitsOut: boolean
  /** Slokken die deze winnaar nog moet uitdelen. */
  toGive: number
  /** Slokken deze race. */
  raceSips: number
  /** Slokken dit hele potje. */
  sipsTotal: number
}

/** De laatste stap op de baan, voor de tekst onder de kaart. */
export interface Move {
  suit: Suit
  delta: 1 | -1
}

export interface GameState {
  /** Monotoon oplopend, voor snapshot-ordering bij guests. */
  version: number
  phase: GamePhase
  rules: RuleConfig
  hostId: string
  players: PlayerState[]
  /** Hoeveelste race van dit potje (1-gebaseerd). */
  race: number
  /**
   * Geschudde kaarten zonder azen (alleen op de host gevuld): de eerste
   * SIDE_CARDS zijn de baankaarten, daarna komt de trekstapel.
   */
  deck: Card[]
  drawIndex: number
  /** De al omgedraaide baankaarten, op volgorde van vak. */
  side: Card[]
  /** De volgende kaart die omgaat is een baankaart. */
  sideDue: boolean
  horses: Record<Suit, number>
  /** De verdubbel-keuze is deze race al geweest. */
  halfwayDone: boolean
  lastMove: Move | null
  winner: Suit | null
}

export type Command =
  | { t: 'ADD_PLAYER'; profile: PlayerProfile }
  | { t: 'REMOVE_PLAYER'; playerId: string }
  | { t: 'SET_RULES'; rules: RuleConfig }
  | { t: 'START_GAME' }
  | { t: 'PLACE_BET'; playerId: string; suit: Suit; sips: number }
  /** De host draait de volgende kaart om (trekstapel of baankaart). */
  | { t: 'FLIP_CARD' }
  | { t: 'CHOOSE_DOUBLE'; playerId: string; double: boolean }
  | { t: 'GIVE_SIPS'; playerId: string; targetPlayerId: string; amount: number }
  | { t: 'SET_CONNECTED'; playerId: string; connected: boolean }
  /**
   * Host slaat de medespelers over op wie de tafel wacht. Niet beperkt tot offline
   * spelers: een hard weggevallen telefoon wordt pas laat (of niet) als weg gemeld.
   */
  | { t: 'SKIP_WAITING' }
  | { t: 'NEXT_RACE' }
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
  | 'ALREADY_CHOSEN'
  | 'PENDING_INPUT'
  | 'NOT_PENDING'
  | 'INVALID_RULES'
  | 'INVALID_BET'
  | 'INVALID_AMOUNT'
  | 'INVALID_TARGET'
  | 'GAME_FULL'
  /** Bericht van buiten met een onverwachte vorm; komt nooit uit de engine zelf. */
  | 'MALFORMED'
