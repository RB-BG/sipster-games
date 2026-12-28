// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

export type Die = 1 | 2 | 3 | 4 | 5 | 6
export type DicePair = [Die, Die]

/** 0 = op de kant, daarna vijver, meer, rivier, zee, oceaan. Het nummer is ook de slokken per punt. */
export type Level = 0 | 1 | 2 | 3 | 4 | 5
export const MAX_LEVEL = 5
/** Punten in één beurt om een waterstelsel verder te komen. */
export const POINTS_PER_LEVEL = 3

export type GamePhase = 'lobby' | 'playing' | 'ended'

export interface RuleConfig {
  /** Drinkt de gooier in het water ook bij de eigen punten? */
  zelfMeedrinken: boolean
}

export const DEFAULT_RULES: RuleConfig = {
  zelfMeedrinken: true,
}

export interface PlayerProfile {
  id: string
  name: string
  emoji: string
}

export interface PlayerState extends PlayerProfile {
  connected: boolean
  level: Level
  /** Slokken die deze speler dit hele potje dronk. */
  sipsTotal: number
  /** Hoe vaak deze speler uit de oceaan is geklommen. */
  laps: number
}

/** Wie aan zet is, met de punten van deze beurt; null buiten de speel-fase. */
export type TurnState = { playerId: string; points: number } | null

/** Alles wat de laatste worp veroorzaakte, zodat elk toestel hetzelfde verslag toont. */
export interface RollOutcome {
  playerId: string
  dice: DicePair
  points: number
  drinks: { playerId: string; sips: number }[]
  /** Nieuw waterstelsel van de gooier (0 = uit de oceaan geklommen), of null zonder verplaatsing. */
  movedTo: Level | null
  /** Wie daardoor zijn plek kwijtraakte. */
  oustedId: string | null
}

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
  turn: TurnState
  lastOutcome: RollOutcome | null
}

/** Wat een speler wil doen; de reducer valideert en voert uit. */
export type Command =
  | { t: 'ADD_PLAYER'; profile: PlayerProfile }
  | { t: 'REMOVE_PLAYER'; playerId: string }
  | { t: 'SET_RULES'; rules: RuleConfig }
  | { t: 'START_GAME' }
  | { t: 'ROLL'; playerId: string }
  | { t: 'SET_CONNECTED'; playerId: string; connected: boolean }
  /** Host slaat de (weggevallen) actieve speler over. */
  | { t: 'FORFEIT_TURN' }
  | { t: 'END_GAME' }

/** Transiente gebeurtenissen voor animatie; state is al bijgewerkt. */
export type EngineEvent =
  | { t: 'DICE_ROLLED'; dice: DicePair; animSeed: number }
  | { t: 'PHASE_CHANGED'; phase: GamePhase }

export type ErrorCode =
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'NOT_ENOUGH_PLAYERS'
  | 'ALREADY_JOINED'
  | 'UNKNOWN_PLAYER'
  | 'INVALID_RULES'
  | 'GAME_FULL'
  /** Bericht van buiten met een onverwachte vorm; komt nooit uit de engine zelf. */
  | 'MALFORMED'
