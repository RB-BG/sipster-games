// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

/**
 * Alle UI-teksten centraal. Geen i18n-lib: `nl` is de bron, `type Strings` is
 * afgeleid uit `nl` en dwingt elke andere taal af tot dezelfde keys en
 * functie-signaturen. Bewust géén `as const`, anders zouden de teksten
 * letterlijke types worden en kon geen enkele vertaling het type halen.
 */
export const nl = {
  appName: 'Kaputt Machen',
  tagline: 'Zes glazen, één dobbelsteen, op je telefoon',
  /** Korte kreten van de effectenlaag. */
  fx: {
    opening: 'Ontwijk de volle!',
    heavy: (name: string, sips: string) => `${name}: ${sips}!`,
    empty: 'Glas leeg!',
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
  glassesTitle: 'De zes glazen',
  sips: (n: number) => (n === 1 ? '1 slok' : `${n} slokken`),
  glassLabel: (glass: number, sips: number) =>
    sips === 0 ? `Glas ${glass}: leeg` : `Glas ${glass}: ${sips === 1 ? '1 slok' : `${sips} slokken`}`,
  tableSummary: (full: number, sips: number) =>
    full === 0 ? 'Alle glazen zijn leeg' : `${full} van 6 vol, ${sips === 1 ? '1 slok' : `${sips} slokken`} op tafel`,
  fillProgress: (done: number, needed: number) => `${done} van ${needed} gevuld`,
  roll: 'Gooi',
  fillPrompt: (glass: number) => `Glas ${glass} is leeg: vul het`,
  fill: 'Schenk in',
  less: 'minder',
  more: 'meer',
  drinkPrompt: (glass: number, sips: number) =>
    `Glas ${glass} is vol: drink ${sips === 1 ? '1 slok' : `${sips} slokken`}`,
  drinkDone: 'Leeg!',
  waitingForRoll: (name: string) => `${name} gooit…`,
  waitingForFill: (name: string, glass: number) => `${name} vult glas ${glass}…`,
  waitingForDrink: (name: string, glass: number, sips: number) =>
    `${name} drinkt glas ${glass} leeg (${sips === 1 ? '1 slok' : `${sips} slokken`})…`,

  // Einde
  finalTitle: 'Helemaal kaputt',
  glassesDrunk: (n: number) => (n === 1 ? '1 glas' : `${n} glazen`),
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
  rulesExplainTitle: 'Hoe werkt Kaputt Machen?',
  rulesExplain: [
    [
      'De glazen',
      'Er staan zes lege glazen op een rij, genummerd van 1 tot en met 6. Om de beurt gooi je de dobbelsteen; het aantal ogen wijst een glas aan.',
    ],
    [
      'Leeg glas? Vullen',
      'Is het glas leeg, dan vul je het. Je kiest zelf met hoeveel slokken. Je beurt is pas voorbij als je genoeg glazen hebt gevuld (standaard twee).',
    ],
    [
      'Vol glas? Drinken',
      'Is het glas al vol, dan drink je het helemaal leeg en gooi je opnieuw. Hoe voller de tafel, hoe langer je beurt duurt.',
    ],
    [
      'Einde',
      'Een echt einde is er niet: jullie stoppen wanneer jullie willen. Daarna zie je wie het meest gedronken heeft.',
    ],
  ] as [string, string][],
  ruleLabels: {
    vullingenPerBeurt: 'Glazen vullen per beurt',
    maxSlokken: 'Maximaal slokken per glas',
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
    PENDING_INPUT: 'Handel eerst je worp af',
    NOT_PENDING: 'Er staat niets open',
    INVALID_RULES: 'Ongeldige instellingen',
    INVALID_AMOUNT: 'Ongeldig aantal slokken',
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
  appName: 'Kaputt Machen',
  tagline: 'Six glasses, one die, on your phone',
  fx: {
    opening: 'Dodge the full ones!',
    heavy: (name, sips) => `${name}: ${sips}!`,
    empty: 'Glass empty!',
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
  glassesTitle: 'The six glasses',
  sips: (n) => (n === 1 ? '1 sip' : `${n} sips`),
  glassLabel: (glass, sips) =>
    sips === 0 ? `Glass ${glass}: empty` : `Glass ${glass}: ${sips === 1 ? '1 sip' : `${sips} sips`}`,
  tableSummary: (full, sips) =>
    full === 0 ? 'All glasses are empty' : `${full} of 6 full, ${sips === 1 ? '1 sip' : `${sips} sips`} on the table`,
  fillProgress: (done, needed) => `${done} of ${needed} filled`,
  roll: 'Roll',
  fillPrompt: (glass) => `Glass ${glass} is empty: fill it`,
  fill: 'Pour',
  less: 'less',
  more: 'more',
  drinkPrompt: (glass, sips) => `Glass ${glass} is full: drink ${sips === 1 ? '1 sip' : `${sips} sips`}`,
  drinkDone: 'Empty!',
  waitingForRoll: (name) => `${name} is rolling…`,
  waitingForFill: (name, glass) => `${name} is filling glass ${glass}…`,
  waitingForDrink: (name, glass, sips) =>
    `${name} is downing glass ${glass} (${sips === 1 ? '1 sip' : `${sips} sips`})…`,

  finalTitle: 'Totally kaputt',
  glassesDrunk: (n) => (n === 1 ? '1 glass' : `${n} glasses`),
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
  rulesExplainTitle: 'How does Kaputt Machen work?',
  rulesExplain: [
    [
      'The glasses',
      'Six empty glasses stand in a row, numbered 1 to 6. Take turns rolling the die; the number points at a glass.',
    ],
    [
      'Empty glass? Fill it',
      'If the glass is empty, you fill it. You choose how many sips. Your turn only ends once you have filled enough glasses (two by default).',
    ],
    [
      'Full glass? Drink it',
      'If the glass is already full, you drink all of it and roll again. The fuller the table, the longer your turn.',
    ],
    [
      'The end',
      'There is no real end: stop whenever you like. After that you see who drank the most.',
    ],
  ],
  ruleLabels: {
    vullingenPerBeurt: 'Glasses to fill per turn',
    maxSlokken: 'Maximum sips per glass',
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
    PENDING_INPUT: 'Finish your roll first',
    NOT_PENDING: 'Nothing is open',
    INVALID_RULES: 'Invalid settings',
    INVALID_AMOUNT: 'Invalid number of sips',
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
