// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

/**
 * Alle UI-teksten centraal. Geen i18n-lib: `nl` is de bron, `type Strings` is
 * afgeleid uit `nl` en dwingt elke andere taal af tot dezelfde keys en
 * functie-signaturen. Bewust géén `as const`, anders zouden de teksten
 * letterlijke types worden en kon geen enkele vertaling het type halen.
 */
export const nl = {
  appName: 'Vijveren',
  tagline: 'Van de vijver naar de oceaan',
  /** Korte kreten van de effectenlaag. */
  fx: {
    opening: 'Gooi een vijf!',
    heavy: (name: string, sips: string) => `${name}: ${sips}!`,
    water: (name: string, level: string) => `Plons! ${name}: ${level}`,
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
  loading: 'Laden…',
  levels: ['Kant', 'Vijver', 'Meer', 'Rivier', 'Zee', 'Oceaan'],
  sips: (n: number) => (n === 1 ? '1 slok' : `${n} slokken`),
  sipsPerPoint: (n: number) => (n === 1 ? '1 slok per punt' : `${n} slokken per punt`),
  pointsOf: (points: number, needed: number) => `${points} van ${needed} punten`,
  roll: 'Gooi',
  waitingForRoll: (name: string) => `${name} gooit…`,
  scored: (name: string, points: number) => `${name} scoort ${points === 1 ? '1 punt' : `${points} punten`}!`,
  missed: (name: string) => `${name} mist: beurt voorbij`,
  movedTo: (name: string, level: number) =>
    `${name} zit nu in ${['', 'de vijver', 'het meer', 'de rivier', 'de zee', 'de oceaan'][level]}.`,
  leftOcean: (name: string) => `${name} klimt uit de oceaan!`,
  ousted: (name: string) => `${name} moet eruit.`,

  // Einde
  finalTitle: 'Iedereen aan wal',
  laps: (n: number) => `${n}x uit de oceaan`,
  backHome: 'Terug naar start',
  close: 'Sluit',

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
  offline: 'offline',
  skipTurn: 'Sla beurt over',
  round: (n: number) => `ronde ${n}`,
  waitForHost: 'De host gaat verder…',
  needMorePlayers: 'Wachten op minstens één medespeler…',
  connectionLost: 'Verbinding kwijt; opnieuw verbinden…',
  tableGone: 'De tafel is gesloten',
  soundOn: 'geluid aan',
  soundOff: 'geluid uit',
  stopGame: 'Stop het potje',
  endGame: 'Rond het potje af',
  yourName: 'Jouw naam',
  codePlaceholder: 'Code (bv. ABCD)',
  makeTable: 'Maak tafel',
  joinNow: 'Doe mee',
  connecting: 'Verbinden…',
  rulesTitle: 'Regels',
  rulesExplainTitle: 'Hoe werkt Vijveren?',
  rulesExplain: [
    [
      'Punten',
      'Gooi twee dobbelstenen. Een 5, of samen 5, is 1 punt. Een 6 en een 4 is 2 punten. Dubbel 5 is 3 punten. Zolang je scoort, gooi je door. Mis je, dan vervallen je punten en is de volgende.',
    ],
    [
      'Het water in',
      'Iedereen begint op de kant. Bij 3 punten in één beurt ga je een waterstelsel verder: vijver, meer, rivier, zee, oceaan. Je plek houd je, ook na je beurt.',
    ],
    [
      'Drinken',
      'Bij elk punt dat iemand scoort, drink je als je in het water zit: 1 slok in de vijver, 2 in het meer, 3 in de rivier, 4 in de zee en 5 in de oceaan.',
    ],
    [
      'Eén per stelsel',
      'Komt iemand in jouw waterstelsel, dan drink je nog voor die worp en sta je daarna weer op de kant. Scoor je 3 punten in de oceaan, dan mag je er ook uit.',
    ],
  ] as [string, string][],
  ruleLabels: {
    zelfMeedrinken: 'Zelf drinken bij eigen punten',
  },
  net: {
    hostFailed: 'Tafel maken lukt niet; check je internet en proreed opnieuw',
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
    INVALID_RULES: 'Ongeldige instellingen',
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
  appName: 'Vijveren',
  tagline: 'From the pond to the ocean',
  fx: {
    opening: 'Roll a five!',
    heavy: (name, sips) => `${name}: ${sips}!`,
    water: (name, level) => `Splash! ${name}: ${level}`,
  },
  createTable: 'Create a table',
  joinTable: 'Join',
  hotseat: 'Play on one phone',

  players: 'Players',
  addPlayer: '+ player',
  removePlayer: 'remove',
  startGame: 'Start the game',
  playerNamePlaceholder: 'Name',

  loading: 'Loading…',
  levels: ['Shore', 'Pond', 'Lake', 'River', 'Sea', 'Ocean'],
  sips: (n) => (n === 1 ? '1 sip' : `${n} sips`),
  sipsPerPoint: (n) => (n === 1 ? '1 sip per point' : `${n} sips per point`),
  pointsOf: (points, needed) => `${points} of ${needed} points`,
  roll: 'Roll',
  waitingForRoll: (name) => `${name} is rolling…`,
  scored: (name, points) => `${name} scores ${points === 1 ? '1 point' : `${points} points`}!`,
  missed: (name) => `${name} misses: turn over`,
  movedTo: (name, level) =>
    `${name} is now in the ${['', 'pond', 'lake', 'river', 'sea', 'ocean'][level]}.`,
  leftOcean: (name) => `${name} climbs out of the ocean!`,
  ousted: (name) => `${name} is out.`,

  finalTitle: 'Everyone ashore',
  laps: (n) => `${n}x out of the ocean`,
  backHome: 'Back to start',
  close: 'Close',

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
  offline: 'offline',
  skipTurn: 'Skip turn',
  round: (n: number) => `round ${n}`,
  waitForHost: 'The host continues…',
  needMorePlayers: 'Waiting for at least one other player…',
  connectionLost: 'Connection lost; reconnecting…',
  tableGone: 'The table has closed',
  soundOn: 'sound on',
  soundOff: 'sound off',
  stopGame: 'Stop the game',
  endGame: 'End the game',
  yourName: 'Your name',
  codePlaceholder: 'Code (e.g. ABCD)',
  makeTable: 'Create table',
  joinNow: 'Join',
  connecting: 'Connecting…',
  rulesTitle: 'Rules',
  rulesExplainTitle: 'How does Vijveren work?',
  rulesExplain: [
    [
      'Points',
      'Roll two dice. A 5, or a total of 5, is 1 point. A 6 and a 4 is 2 points. Double 5 is 3 points. Keep rolling while you score. If you miss, your points are gone and the next player is up.',
    ],
    [
      'Into the water',
      'Everyone starts on the shore. With 3 points in one turn you move on to the next water: pond, lake, river, sea, ocean. You keep your spot after your turn.',
    ],
    [
      'Drinking',
      'For every point anyone scores, you drink if you are in the water: 1 sip in the pond, 2 in the lake, 3 in the river, 4 in the sea and 5 in the ocean.',
    ],
    [
      'One per water',
      'If someone enters your water, you still drink for that roll and then go back to the shore. Score 3 points in the ocean and you get out as well.',
    ],
  ],
  ruleLabels: {
    zelfMeedrinken: 'Drink on your own points',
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
    INVALID_RULES: 'Invalid settings',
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
