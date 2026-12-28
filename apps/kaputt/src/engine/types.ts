// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

export type Die = 1 | 2 | 3 | 4 | 5 | 6

/** Zes glazen: elk oog van de dobbelsteen wijst er precies één aan. */
export const GLASS_COUNT = 6

export type GamePhase = 'lobby' | 'playing' | 'ended'

export interface RuleConfig {
  /** Aantal glazen dat je moet vullen voordat je beurt voorbij is. */
  vullingenPerBeurt: number
  /** Maximaal aantal slokken in één glas. */
  maxSlokken: number
}

export const DEFAULT_RULES: RuleConfig = {
  vullingenPerBeurt: 2,
  maxSlokken: 5,
}

export interface PlayerProfile {
  id: string
  name: string
  emoji: string
}

export interface PlayerState extends PlayerProfile {
  connected: boolean
  /** Slokken die deze speler dit hele potje dronk. */
  sipsTotal: number
  /** Aantal leeggedronken glazen. */
  glassesDrunk: number
}

/** Wat de actieve speler na een worp nog moet doen; blokkeert de volgende worp. */
export type Pending = { kind: 'fill' | 'drink'; playerId: string; die: Die } | null

/** Wie aan zet is en hoeveel glazen die deze beurt al vulde; null buiten de speel-fase. */
export type TurnState = { playerId: string; fills: number } | null

export interface GameState {
  /** Monotoon oplopend, voor snapshot-ordering bij guests. */
  version: number
  phase: GamePhase
  rules: RuleConfig
  hostId: string
  /** Volgorde in de array = speelvolgorde (met de klok mee). */
  players: PlayerState[]
  /** Aantal keren dat de beurt de tafel rond is (1-gebaseerd). */
  round: number
  /** Slokken per glas, van links naar rechts; 0 = leeg. Glas n staat op index n - 1. */
  glasses: number[]
  turn: TurnState
  lastRoll: Die | null
  pending: Pending
}

/** Wat een speler wil doen; de reducer valideert en voert uit. */
export type Command =
  | { t: 'ADD_PLAYER'; profile: PlayerProfile }
  | { t: 'REMOVE_PLAYER'; playerId: string }
  | { t: 'SET_RULES'; rules: RuleConfig }
  | { t: 'START_GAME' }
  | { t: 'ROLL'; playerId: string }
  /** Leeg glas gegooid: vul het met `amount` slokken. */
  | { t: 'FILL_GLASS'; playerId: string; amount: number }
  /** Vol glas gegooid: bevestig dat het leeg is. */
  | { t: 'DRINK_GLASS'; playerId: string }
  | { t: 'SET_CONNECTED'; playerId: string; connected: boolean }
  /** Host slaat de (weggevallen) actieve speler over. */
  | { t: 'FORFEIT_TURN' }
  | { t: 'END_GAME' }

/** Transiente gebeurtenissen voor animatie; state is al bijgewerkt. */
export type EngineEvent =
  | { t: 'DIE_ROLLED'; value: Die; animSeed: number }
  | { t: 'GLASS_FILLED'; playerId: string; die: Die; amount: number }
  | { t: 'GLASS_DRUNK'; playerId: string; die: Die; amount: number }
  | { t: 'PHASE_CHANGED'; phase: GamePhase }

export type ErrorCode =
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'NOT_ENOUGH_PLAYERS'
  | 'ALREADY_JOINED'
  | 'UNKNOWN_PLAYER'
  | 'PENDING_INPUT'
  | 'NOT_PENDING'
  | 'INVALID_RULES'
  | 'INVALID_AMOUNT'
  | 'GAME_FULL'
  /** Bericht van buiten met een onverwachte vorm; komt nooit uit de engine zelf. */
  | 'MALFORMED'
