// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { AnswerChoice, GameState as BussenState } from '@sipster/bussen/engine/types'
import type { Card, Rank, Suit } from '@sipster/core/cards/types'
import type { GameState as DealerState } from '@sipster/dealer/engine/types'
import type { GameState as KaputtState } from '@sipster/kaputt/engine/types'
import type { GameState as KingsenGame } from '@sipster/kingsen/engine/types'
import type { Die, GameState as MexxenState } from '@sipster/mexxen/engine/types'
import type { GameState as PaardenraceState } from '@sipster/paardenrace/engine/types'
import type { GameState as VijverenState } from '@sipster/vijveren/engine/types'
import { DEFAULT_HOUSE, type HouseRules } from './house'

export type { Card, Rank, Suit } from '@sipster/core/cards/types'
export type { Die, DieId } from '@sipster/mexxen/engine/types'
export type { AnswerChoice, BussenState, DealerState, KaputtState, MexxenState, PaardenraceState, VijverenState }

/** Kingsen laat opdrachten aan de tafel over; hier moeten ze in slokken eindigen. */
export interface KingsenState {
  game: KingsenGame
  /** De gedraaide kaart die nog uitgevoerd moet worden. */
  task: { rank: Rank; playerId: string } | null
  /** Uit de laatste 8: wie met wie meedrinkt. */
  mate: { mateId: string; withId: string } | null
}

/** De kroegen; elk bezoek speelt één korte ronde van het echte spel. */
export type GameId = 'mexxen' | 'kaputt' | 'vijveren' | 'dealer' | 'kingsen' | 'paardenrace' | 'bussen'
export const GAME_IDS: GameId[] = ['mexxen', 'kaputt', 'vijveren', 'dealer', 'kingsen', 'paardenrace', 'bussen']

/** De volledige stand per spel. Blijft tussen bezoeken staan. */
export interface SubStates {
  mexxen: MexxenState
  kaputt: KaputtState
  vijveren: VijverenState
  dealer: DealerState
  kingsen: KingsenState
  paardenrace: PaardenraceState
  bussen: BussenState
}

export type RunPhase = 'lobby' | 'intro' | 'playing' | 'settle' | 'ended'

export interface RuleConfig {
  /** Meer dan dit drinkt niemand in één ronde; de rest vervalt. */
  plafond: number
  /** Uit = geen tijdsdruk; alleen wie weg is, wordt automatisch gespeeld. */
  klok: boolean
  /** De kroegen op de route; minstens MIN_PUBS. */
  pubs: GameId[]
  house: HouseRules
}

/** Met één kroeg kan er niets doorsijpelen. */
export const MIN_PUBS = 2

export const DEFAULT_RULES: RuleConfig = { plafond: 8, klok: true, pubs: GAME_IDS, house: DEFAULT_HOUSE }

/** Na zoveel rondes gaat de klok een tandje sneller. */
export const ROUNDS_PER_STAGE = 5

export type CharmId =
  | 'steen'
  | 'spiek'
  | 'vijf'
  | 'tijd'
  | 'bitterbal'
  | 'zwemband'
  | 'harnas'
  | 'paraplu'
  | 'rondje'
  | 'zwaan'
  | 'duw'
  | 'barman'
  | 'statiegeld'
  | 'fooi'
  | 'bob'
  | 'ketting'

/** Een streek die de hele volgende kroeg geldt. */
export interface Hex {
  /** rondje = target drinkt in plaats van from; zwaan = target drinkt met from mee. */
  kind: 'rondje' | 'zwaan'
  fromId: string
  targetId: string
}

/** Een gebruikte charm, zodat iedereen weet wie de schuldige is. */
export interface News {
  charm: CharmId
  byId: string
  targetId: string | null
  /** Tegengehouden door een paraplu. */
  blocked: boolean
}

export type ShopAction =
  | { t: 'BUY'; charm: CharmId }
  | { t: 'SELL'; charm: CharmId }
  | { t: 'REROLL'; price: number }
  | { t: 'USE'; charm: CharmId; targetId: string | null }
  /** Klaar met winkelen; alleen een seintje aan de host. */
  | { t: 'READY' }

export interface PlayerProfile {
  id: string
  name: string
  emoji: string
}

export interface PlayerState extends PlayerProfile {
  connected: boolean
  /** Geboekte slokken deze hele tocht. */
  sipsTotal: number
  /** Slokken die anderen door deze speler dronken. */
  sipsDealt: number
  coins: number
  /** Munten verdiend sinds deze kroeg begon. */
  earned: number
  charms: CharmId[]
  /** Aanbod in de nachtwinkel; anderen krijgen het niet te zien. */
  offer: CharmId[]
  rerolls: number
  ready: boolean
}

/** Waarom iemand drinkt. Zonder uitleg voelt doorsijpelen als willekeur. */
export type Cause =
  | { kind: 'game'; game: GameId }
  /** Uit Vijveren: iemand gooide of draaide een 5 in een andere kroeg. */
  | { kind: 'water'; level: number }
  /** Uit Mexxen: dubbel gegooid; value = het aantal ogen. */
  | { kind: 'ridder'; value: number }
  /** Uit Fuck the Dealer: een 1 of een aas in een andere kroeg. */
  | { kind: 'deler' }
  /** Uit Kingsen: het maatje drinkt mee. */
  | { kind: 'maatje' }
  /** Uit Kingsen: een regel gebroken, of te laat bij de duim- of vraagmeester. */
  | { kind: 'regel' }
  /** Streken uit de nachtwinkel. */
  | { kind: 'rondje' }
  | { kind: 'zwaan' }

export interface SipEntry {
  playerId: string
  /** Wat er echt gedronken wordt. */
  amount: number
  /** Wat boven het plafond uitkwam en dus vervalt. */
  lost: number
  /** Wat een charm tegenhield. */
  saved: number
  cause: Cause
  /** Wie het veroorzaakte, als dat een ander is. */
  byId: string | null
}

/** Neutrale gebeurtenis uit een spel, waar de statussen uit alle andere spellen op reageren. */
export type Fact =
  | { t: 'die'; value: Die; byId: string }
  | { t: 'double'; value: Die; byId: string }
  | { t: 'card'; card: Card; byId: string }

/** Wat er te zien is: stenen (met welke er rolden) of een kaart. */
export type Anim =
  | { kind: 'dice'; dice: { value: Die; rolled: boolean }[]; seed: number }
  | { kind: 'card'; card: Card; seed: number }

export interface Clock {
  ms: number
  /** Eerst de animatie af laten lopen, dan pas aftellen. */
  delay: number
}

export interface RunState {
  /** Monotoon oplopend, voor snapshot-ordering bij guests. */
  version: number
  phase: RunPhase
  rules: RuleConfig
  hostId: string
  /** Eén telefoon: extra tijd om door te geven. */
  hotseat: boolean
  /** Volgorde in de array = speelvolgorde. */
  players: PlayerState[]
  /** Volgnummer van de kroeg, 1-gebaseerd. */
  round: number
  current: GameId | null
  /** Geschudde zak met de volgende kroegen; alleen op de host gevuld. */
  bag: GameId[]
  games: SubStates | null
  /** Wie dit bezoek nog moet (spelers kunnen vaker voorkomen). */
  remaining: string[]
  /**
   * Telt op bij elke stap. Zetten en klok-aflopen dragen hem mee, zodat een late
   * tik of een oude klok nooit op de volgende beurt landt.
   */
  step: number
  /** null = niemand heeft haast (tussenscherm, pauze, of klok uit). */
  clock: Clock | null
  paused: boolean
  /** Alle slokken van deze ronde, met oorzaak. */
  sips: SipEntry[]
  /** Streken die deze kroeg gelden (of de volgende, tijdens de afrekening). */
  hexes: Hex[]
  news: News[]
  /** Charms die één keer per kroeg werken en al gebruikt zijn. */
  used: string[]
  /** Spiekbriefje: alleen zichtbaar voor wie aan zet is. */
  hint: 'low' | 'high' | null
}

/** Een zet binnen een kroeg; de adapter vertaalt hem naar het echte spel. */
export type Move =
  | { t: 'ROLL' }
  /** Mexxen: blijven staan, alleen voor wie met de tempo-regel het tempo bepaalt. */
  | { t: 'STAND' }
  /** Mexxen: 65 omdraaien naar 21. */
  | { t: 'TURN65' }
  | { t: 'GIVE'; targetId: string }
  | { t: 'FILL'; amount: number }
  | { t: 'DRINK' }
  | { t: 'GUESS'; rank: Rank }
  /** Volgende kaart: Kingsen, Paardenrace en de piramide van Bussen. */
  | { t: 'FLIP' }
  /** Kingsen: wie de opdracht verloor. Leeg = niemand. */
  | { t: 'LOSERS'; ids: string[] }
  /** Kingsen: nieuwe regel. Leeg = overslaan. */
  | { t: 'RULE'; text: string }
  | { t: 'BET'; suit: Suit; sips: number }
  | { t: 'DOUBLE'; double: boolean }
  | { t: 'ANSWER'; choice: AnswerChoice }

export type Command =
  | { t: 'ADD_PLAYER'; profile: PlayerProfile }
  | { t: 'REMOVE_PLAYER'; playerId: string }
  | { t: 'SET_RULES'; rules: RuleConfig }
  | { t: 'START_GAME'; hotseat: boolean }
  | { t: 'PLAY'; playerId: string; step: number; move: Move }
  /** De klok liep af, of de host slaat het wachten over. */
  | { t: 'TIMEOUT'; step: number }
  /** Afrekening: 1 slok voor wie een Kingsen-regel brak; nogmaals haalt hem weg. */
  | { t: 'FINE'; playerId: string; step: number }
  /** Nachtwinkel, tijdens de afrekening. */
  | { t: 'SHOP'; playerId: string; step: number; action: ShopAction }
  | { t: 'PAUSE' }
  | { t: 'RESUME' }
  | { t: 'SET_CONNECTED'; playerId: string; connected: boolean }
  | { t: 'END_GAME' }

/** Transiente gebeurtenissen voor animatie en geluid; state is al bijgewerkt. */
export type EngineEvent = { t: 'ANIM'; anim: Anim }

export type ErrorCode =
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'NOT_ENOUGH_PLAYERS'
  | 'ALREADY_JOINED'
  | 'UNKNOWN_PLAYER'
  /** Te laat: de beurt is al verder. */
  | 'STALE_STEP'
  | 'INVALID_MOVE'
  | 'INVALID_RULES'
  | 'GAME_FULL'
  | 'NO_COINS'
  /** Al vier charms. */
  | 'NO_SLOT'
  | 'HOST_ONLY'
  /** Bericht van buiten met een onverwachte vorm; komt nooit uit de engine zelf. */
  | 'MALFORMED'
