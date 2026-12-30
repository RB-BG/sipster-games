// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Suit } from '@/engine/types'

const SUIT_NL: Record<Suit, string> = { hearts: 'Harten', diamonds: 'Ruiten', clubs: 'Klaver', spades: 'Schoppen' }
const SUIT_EN: Record<Suit, string> = { hearts: 'Hearts', diamonds: 'Diamonds', clubs: 'Clubs', spades: 'Spades' }

/**
 * Alle UI-teksten centraal. Geen i18n-lib: `nl` is de bron, `type Strings` is
 * afgeleid uit `nl` en dwingt elke andere taal af tot dezelfde keys en
 * functie-signaturen. Bewust géén `as const`, anders zouden de teksten
 * letterlijke types worden en kon geen enkele vertaling het type halen.
 */
export const nl = {
  appName: 'Paardenrace',
  tagline: 'Het kaart-borrelspel, op je telefoon',
  /** Korte kreten van de effectenlaag. */
  fx: {
    opening: 'Naar de finish!',
    heavy: (name: string, sips: string) => `${name}: ${sips}!`,
    winner: (horse: string) => `${horse} wint!`,
  },
  createTable: 'Maak een tafel',
  joinTable: 'Doe mee',
  hotseat: 'Speel op één telefoon',

  // Setup
  players: 'Spelers',
  addPlayer: '+ speler',
  removePlayer: 'weg',
  startGame: 'Start het potje',
  playerNamePlaceholder: 'Naam',

  // Baan
  suitName: (suit: Suit) => SUIT_NL[suit],
  race: (n: number) => `race ${n}`,
  halfwayLabel: 'halverwege',
  finishLabel: 'finish',
  horseAt: (horse: string, position: number) => `${horse}, vak ${position}`,
  dealing: 'kaart wordt gedraaid…',
  raceReady: 'Klaar voor de start!',
  moved: (horse: string, delta: number) =>
    delta > 0 ? `${horse} gaat een vak vooruit` : `Baankaart! ${horse} gaat een vak terug`,
  horseWins: (horse: string) => `🏆 ${horse} wint de race!`,
  flipCard: 'Draai de volgende kaart',
  flipSide: 'Draai de baankaart om',
  hostFlips: 'De host draait de kaarten…',

  // Inzetten
  betPrompt: (name: string) => `${name}, kies je paard en je inzet`,
  sips: (n: number) => (n === 1 ? '1 slok' : `${n} slokken`),
  less: 'minder',
  more: 'meer',
  placeBet: 'Zet in',

  // Halverwege
  doublePrompt: (name: string, horse: string) => `Halverwege! ${name}, verdubbel je op ${horse}?`,
  doubleYes: 'Verdubbelen',
  doubleNo: 'Laten staan',
  atStake: (win: number, lose: number) => `winst: deel ${win} uit, verlies: drink ${lose}`,

  // Uitslag
  givePrompt: (name: string, n: number) =>
    `${name}, deel nog ${n === 1 ? '1 slok' : `${n} slokken`} uit`,
  giveAll: 'alles',
  nextRace: 'Nieuwe race',
  finishGame: 'Eindstand',
  waitingFor: (names: string) => `Wachten op ${names}…`,
  skipWaiting: 'Niet langer wachten, sla over',

  // Einde
  finalTitle: 'Eindstand',
  backHome: 'Terug naar start',

  // Lobby & netwerk
  lobbyTitle: 'Tafel',
  roomCodeLabel: 'tafelcode',
  scanToJoin: 'Scan om mee te doen',
  copyLink: 'Kopieer link',
  copied: 'Gekopieerd!',
  shareLink: 'Deel link',
  leaveTable: 'Verlaat tafel',
  closeTable: 'Sluit tafel',
  waitingForPlayers: 'Wachten op spelers…',
  reconnecting: 'opnieuw verbinden…',
  // Slokken-scorebord op de chips.
  scoreLegend: 'deze race / totaal 🍺',
  waitForHost: 'De host gaat verder…',
  needMorePlayers: 'Wachten op minstens één medespeler…',
  connectionLost: 'Verbinding kwijt; opnieuw verbinden…',
  tableGone: 'De tafel is gesloten',
  soundOn: 'geluid aan',
  soundOff: 'geluid uit',
  stopGame: 'Stop het potje',
  yourName: 'Jouw naam',
  codePlaceholder: 'Code (bv. ABCD)',
  makeTable: 'Maak tafel',
  joinNow: 'Doe mee',
  connecting: 'Verbinden…',
  rulesTitle: 'Regels',
  rulesExplainTitle: 'Hoe werkt Paardenrace?',
  rulesExplain: [
    [
      'Inzetten',
      'De vier azen zijn de paarden. Kies een kleur en zet slokken in. Meerdere spelers mogen op hetzelfde paard wedden.',
    ],
    [
      'De race',
      'Per omgedraaide kaart gaat het paard van die kleur een vak vooruit. Zijn alle paarden een vak voorbij, dan gaat de baankaart van dat vak om en moet het paard van die kleur een vak terug.',
    ],
    [
      'Halverwege',
      'Zodra het eerste paard halverwege is, stopt de race even. Iedereen kiest: inzet verdubbelen of laten staan. Van paard wisselen mag niet.',
    ],
    [
      'De finish',
      'Won jouw paard? Deel twee keer je inzet uit. Won een ander paard? Drink je inzet. Heb je verdubbeld, dan telt je inzet dubbel, bij winst en bij verlies.',
    ],
  ] as [string, string][],
  ruleLabels: {
    maxInzet: 'Hoogste inzet',
  },
  net: {
    hostFailed: 'Tafel maken lukt niet; check je internet en probeer opnieuw',
    joinFailed: 'Meedoen lukt niet; klopt de code?',
    tableClosed: 'De tafel is gesloten of onbereikbaar',
  },

  // Fouten
  errors: {
    WRONG_PHASE: 'Dat kan nu niet',
    NOT_YOUR_TURN: 'Dat mag alleen de host',
    NOT_ENOUGH_PLAYERS: 'Minstens twee spelers nodig',
    ALREADY_JOINED: 'Die speler doet al mee',
    UNKNOWN_PLAYER: 'Onbekende speler',
    ALREADY_CHOSEN: 'Je hebt al gekozen',
    PENDING_INPUT: 'Er moeten nog slokken worden uitgedeeld',
    NOT_PENDING: 'Er staat niets open',
    INVALID_RULES: 'Ongeldige instellingen',
    INVALID_BET: 'Ongeldige inzet',
    INVALID_AMOUNT: 'Ongeldig aantal slokken',
    INVALID_TARGET: 'Kies een medespeler',
    GAME_FULL: 'De tafel zit vol',
    MALFORMED: 'Onbegrijpelijk bericht ontvangen',
  } as Record<string, string>,
}

/**
 * Engelse vertaling. De structuur en functie-signaturen kloppen (het type
 * dwingt dat af); de toon is een eerste opzet die een native speler mag
 * nalezen.
 */
const en: Strings = {
  appName: 'Paardenrace',
  tagline: 'The card drinking game, on your phone',
  fx: {
    opening: 'To the finish!',
    heavy: (name, sips) => `${name}: ${sips}!`,
    winner: (horse) => `${horse} wins!`,
  },
  createTable: 'Create a table',
  joinTable: 'Join',
  hotseat: 'Play on one phone',

  players: 'Players',
  addPlayer: '+ player',
  removePlayer: 'remove',
  startGame: 'Start the game',
  playerNamePlaceholder: 'Name',

  suitName: (suit) => SUIT_EN[suit],
  race: (n) => `race ${n}`,
  halfwayLabel: 'halfway',
  finishLabel: 'finish',
  horseAt: (horse, position) => `${horse}, square ${position}`,
  dealing: 'flipping the card…',
  raceReady: 'Ready to race!',
  moved: (horse, delta) =>
    delta > 0 ? `${horse} moves one square ahead` : `Track card! ${horse} drops back one square`,
  horseWins: (horse) => `🏆 ${horse} wins the race!`,
  flipCard: 'Flip the next card',
  flipSide: 'Flip the track card',
  hostFlips: 'The host is flipping the cards…',

  betPrompt: (name) => `${name}, pick your horse and your bet`,
  sips: (n) => (n === 1 ? '1 sip' : `${n} sips`),
  less: 'less',
  more: 'more',
  placeBet: 'Place bet',

  doublePrompt: (name, horse) => `Halfway! ${name}, double down on ${horse}?`,
  doubleYes: 'Double',
  doubleNo: 'Keep it',
  atStake: (win, lose) => `win: give ${win}, lose: drink ${lose}`,

  givePrompt: (name, n) => `${name}, give out ${n === 1 ? '1 more sip' : `${n} more sips`}`,
  giveAll: 'all',
  nextRace: 'New race',
  finishGame: 'Final score',
  waitingFor: (names) => `Waiting for ${names}…`,
  skipWaiting: 'Stop waiting, skip them',

  finalTitle: 'Final score',
  backHome: 'Back to start',

  lobbyTitle: 'Table',
  roomCodeLabel: 'table code',
  scanToJoin: 'Scan to join',
  copyLink: 'Copy link',
  copied: 'Copied!',
  shareLink: 'Share link',
  leaveTable: 'Leave table',
  closeTable: 'Close table',
  waitingForPlayers: 'Waiting for players…',
  reconnecting: 'reconnecting…',
  scoreLegend: 'this race / total 🍺',
  waitForHost: 'The host continues…',
  needMorePlayers: 'Waiting for at least one other player…',
  connectionLost: 'Connection lost; reconnecting…',
  tableGone: 'The table has closed',
  soundOn: 'sound on',
  soundOff: 'sound off',
  stopGame: 'Stop the game',
  yourName: 'Your name',
  codePlaceholder: 'Code (e.g. ABCD)',
  makeTable: 'Create table',
  joinNow: 'Join',
  connecting: 'Connecting…',
  rulesTitle: 'Rules',
  rulesExplainTitle: 'How does Paardenrace work?',
  rulesExplain: [
    [
      'Betting',
      'The four aces are the horses. Pick a suit and bet sips. Several players may back the same horse.',
    ],
    [
      'The race',
      'Each flipped card moves the horse of that suit one square ahead. Once all horses have passed a square, its track card is flipped and the horse of that suit drops back one square.',
    ],
    [
      'Halfway',
      'When the first horse is halfway, the race pauses. Everyone chooses: double the bet or keep it. You cannot switch horses.',
    ],
    [
      'The finish',
      'Did your horse win? Give out twice your bet. Did another horse win? Drink your bet. If you doubled, your bet counts double, win or lose.',
    ],
  ],
  ruleLabels: {
    maxInzet: 'Highest bet',
  },
  net: {
    hostFailed: 'Could not create the table; check your internet and try again',
    joinFailed: 'Could not join; is the code correct?',
    tableClosed: 'The table is closed or unreachable',
  },

  errors: {
    WRONG_PHASE: 'That is not possible right now',
    NOT_YOUR_TURN: 'Only the host can do that',
    NOT_ENOUGH_PLAYERS: 'At least two players needed',
    ALREADY_JOINED: 'That player is already in',
    UNKNOWN_PLAYER: 'Unknown player',
    ALREADY_CHOSEN: 'You already chose',
    PENDING_INPUT: 'There are still sips to give out',
    NOT_PENDING: 'Nothing is open',
    INVALID_RULES: 'Invalid settings',
    INVALID_BET: 'Invalid bet',
    INVALID_AMOUNT: 'Invalid number of sips',
    INVALID_TARGET: 'Pick another player',
    GAME_FULL: 'The table is full',
    MALFORMED: 'Received an unreadable message',
  },
}

/** Het contract dat elke taal moet implementeren; afgeleid uit het Nederlands. */
export type Strings = typeof nl

/** Ondersteunde talen. Uitbreiden = hier een code toevoegen en `locales` aanvullen. */
export type Locale = 'nl' | 'en'

/** Alle talen, per code. Het type dwingt af dat elke taal volledig is. */
export const locales: Record<Locale, Strings> = {
  nl,
  en,
}
