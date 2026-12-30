// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Rank } from '@/engine/types'

/** Kaartnamen zoals je ze hardop zegt; cijfers blijven cijfers. */
const RANK_NL: Partial<Record<Rank, string>> = { 11: 'boer', 12: 'vrouw', 13: 'heer', 14: 'aas' }
const RANK_EN: Partial<Record<Rank, string>> = { 11: 'jack', 12: 'queen', 13: 'king', 14: 'ace' }

/**
 * Alle UI-teksten centraal. Geen i18n-lib: `nl` is de bron, `type Strings` is
 * afgeleid uit `nl` en dwingt elke andere taal af tot dezelfde keys en
 * functie-signaturen. Bewust géén `as const`, anders zouden de teksten
 * letterlijke types worden en kon geen enkele vertaling het type halen.
 */
export const nl = {
  appName: 'Fuck the Dealer',
  tagline: 'Het kaart-borrelspel, op je telefoon',
  /** Korte kreten van de effectenlaag. */
  fx: {
    opening: 'Raad de kaart!',
    heavy: (name: string, sips: string) => `${name}: ${sips}!`,
    deler: (name: string) => `${name} is nu de deler`,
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

  // Spel
  rankName: (rank: Rank) => RANK_NL[rank] ?? String(rank),
  cardsLeft: (n: number) => (n === 1 ? 'nog 1 kaart' : `nog ${n} kaarten`),
  dealing: 'kaart wordt gedraaid…',
  dealerBadge: 'deler',
  missStreak: (n: number, max: number) => `missers op rij: ${n} van ${max}`,
  sips: (n: number) => (n === 1 ? '1 slok' : `${n} slokken`),
  firstRight: (name: string) => `In één keer goed, ${name}!`,
  secondRight: (name: string) => `${name} heeft het in twee keer.`,
  missed: (name: string) => `Mis, ${name}!`,
  drinks: (name: string, sips: string) => `${name} drinkt ${sips}`,
  newDealer: (name: string) => `${name} is de nieuwe deler`,
  kickoff: (name: string) => `${name} deelt. Raad de bovenste kaart.`,

  // Raden
  guessPrompt: (name: string) => `${name}, welke kaart ligt boven?`,
  hintPrompt: (name: string, direction: string, guess: string) =>
    `${name}: ${direction === 'higher' ? 'hoger' : 'lager'} dan ${guess}! Laatste kans`,
  hintInfo: (name: string, direction: string, guess: string) =>
    `${name} gokte ${guess}: ${direction === 'higher' ? 'hoger' : 'lager'}`,
  pickCard: 'Tik een kaart aan',
  confirmGuess: (rank: string) => `Gok ${rank}`,
  playedOf: (rank: string, n: number) => `${rank}, ${n} van 4 gespeeld`,
  waitingForGuess: (name: string) => `${name} is aan het raden…`,
  youDeal: 'Jij deelt. Alleen jij ziet deze kaart:',
  skipTurn: 'Sla deze speler over',
  endGame: 'Stop en toon de eindstand',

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
  rulesExplainTitle: 'Hoe werkt Fuck the Dealer?',
  rulesExplain: [
    [
      'Raden',
      'De deler kijkt naar de bovenste kaart. Jij raadt de waarde. Zit je ernaast, dan hoor je hoger of lager en mag je nog één keer.',
    ],
    [
      'Drinken',
      'In één keer goed: de deler drinkt 10. In twee keer goed: de deler drinkt 5. Twee keer mis: jij drinkt het verschil tussen je tweede gok en de kaart.',
    ],
    [
      'Nieuwe deler',
      'Hebben drie spelers op rij het mis, dan gaat de stapel door naar de volgende deler. Een goede gok zet die teller weer op nul.',
    ],
    [
      'De tafel',
      'Alle gespeelde kaarten blijven open liggen. Hoe verder in het spel, hoe makkelijker het raden, en hoe slechter je af bent als deler.',
    ],
  ] as [string, string][],
  ruleLabels: {
    eersteGok: 'In één keer goed: deler drinkt',
    tweedeGok: 'In twee keer goed: deler drinkt',
    missers: 'Missers op rij tot nieuwe deler',
  },
  net: {
    hostFailed: 'Tafel maken lukt niet; check je internet en probeer opnieuw',
    joinFailed: 'Meedoen lukt niet; klopt de code?',
    tableClosed: 'De tafel is gesloten of onbereikbaar',
  },

  // Fouten
  errors: {
    WRONG_PHASE: 'Dat kan nu niet',
    NOT_YOUR_TURN: 'Jij bent niet aan de beurt',
    NOT_ENOUGH_PLAYERS: 'Minstens twee spelers nodig',
    ALREADY_JOINED: 'Die speler doet al mee',
    UNKNOWN_PLAYER: 'Onbekende speler',
    STALE_GUESS: 'Die kaart is al gespeeld',
    INVALID_GUESS: 'Die gok past niet bij de hint',
    INVALID_RULES: 'Ongeldige instellingen',
    HOST_ONLY: 'Dat mag alleen de host',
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
  appName: 'Fuck the Dealer',
  tagline: 'The card drinking game, on your phone',
  fx: {
    opening: 'Guess the card!',
    heavy: (name, sips) => `${name}: ${sips}!`,
    deler: (name) => `${name} is the dealer now`,
  },
  createTable: 'Create a table',
  joinTable: 'Join',
  hotseat: 'Play on one phone',

  players: 'Players',
  addPlayer: '+ player',
  removePlayer: 'remove',
  startGame: 'Start the game',
  playerNamePlaceholder: 'Name',

  rankName: (rank) => RANK_EN[rank] ?? String(rank),
  cardsLeft: (n) => (n === 1 ? '1 card left' : `${n} cards left`),
  dealing: 'flipping the card…',
  dealerBadge: 'dealer',
  missStreak: (n, max) => `misses in a row: ${n} of ${max}`,
  sips: (n) => (n === 1 ? '1 sip' : `${n} sips`),
  firstRight: (name) => `Right first time, ${name}!`,
  secondRight: (name) => `${name} got it on the second try.`,
  missed: (name) => `Wrong, ${name}!`,
  drinks: (name, sips) => `${name} drinks ${sips}`,
  newDealer: (name) => `${name} is the new dealer`,
  kickoff: (name) => `${name} deals. Guess the top card.`,

  guessPrompt: (name) => `${name}, what is the top card?`,
  hintPrompt: (name, direction, guess) => `${name}: ${direction} than ${guess}! Last chance`,
  hintInfo: (name, direction, guess) => `${name} guessed ${guess}: ${direction}`,
  pickCard: 'Tap a card',
  confirmGuess: (rank) => `Guess ${rank}`,
  playedOf: (rank, n) => `${rank}, ${n} of 4 played`,
  waitingForGuess: (name) => `${name} is guessing…`,
  youDeal: 'You deal. Only you can see this card:',
  skipTurn: 'Skip this player',
  endGame: 'Stop and show the final score',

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
  rulesExplainTitle: 'How does Fuck the Dealer work?',
  rulesExplain: [
    [
      'Guessing',
      'The dealer looks at the top card. You guess its value. If you are wrong, you hear higher or lower and get one more try.',
    ],
    [
      'Drinking',
      'Right first time: the dealer drinks 10. Right second time: the dealer drinks 5. Wrong twice: you drink the difference between your second guess and the card.',
    ],
    [
      'New dealer',
      'When three players in a row get it wrong, the deck moves to the next dealer. A right guess resets that count.',
    ],
    [
      'The table',
      'All played cards stay face up. The longer the game runs, the easier the guessing, and the worse it gets for the dealer.',
    ],
  ],
  ruleLabels: {
    eersteGok: 'Right first time: dealer drinks',
    tweedeGok: 'Right second time: dealer drinks',
    missers: 'Misses in a row until new dealer',
  },
  net: {
    hostFailed: 'Could not create the table; check your internet and try again',
    joinFailed: 'Could not join; is the code correct?',
    tableClosed: 'The table is closed or unreachable',
  },

  errors: {
    WRONG_PHASE: 'That is not possible right now',
    NOT_YOUR_TURN: 'It is not your turn',
    NOT_ENOUGH_PLAYERS: 'At least two players needed',
    ALREADY_JOINED: 'That player is already in',
    UNKNOWN_PLAYER: 'Unknown player',
    STALE_GUESS: 'That card has already been played',
    INVALID_GUESS: 'That guess does not match the hint',
    INVALID_RULES: 'Invalid settings',
    HOST_ONLY: 'Only the host can do that',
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
