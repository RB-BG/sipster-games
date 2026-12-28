// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Cause, GameId, Rank } from '@/engine/types'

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
  appName: 'Kroegentocht',
  tagline: 'Alle borrelspellen in één avond, op je telefoon',
  createTable: 'Maak een tafel',
  joinTable: 'Doe mee',
  hotseat: 'Speel op één telefoon',

  // Setup
  players: 'Spelers',
  addPlayer: '+ speler',
  removePlayer: 'weg',
  startGame: 'Start de tocht',
  playerNamePlaceholder: 'Naam',

  // Spel
  loading: 'even zoeken naar de kroeg…',
  rankName: (rank: Rank) => RANK_NL[rank] ?? String(rank),
  sips: (n: number) => (n === 1 ? '1 slok' : `${n} slokken`),
  roundLabel: (stage: number, round: number) => `Straat ${stage} · kroeg ${round}`,
  turnOf: (name: string) => `${name} is aan de beurt`,
  roll: 'Gooi',
  go: 'Naar binnen!',
  faster: 'Nieuwe straat: sneller!',
  skipTurn: 'Niet wachten, speel automatisch',
  pause: 'Pauze',
  paused: 'Even pauze',
  resume: 'Verder',
  rejoinHint: 'Iemand kwijt? Scan of typ de code om terug te komen op je eigen plek.',
  continueRun: 'Ga verder',
  endGame: 'Stop en toon de eindstand',
  dieLabel: (value: number, held: boolean) => `steen met ${value}${held ? ', ligt vast' : ''}`,
  levels: ['de kant', 'vijver', 'meer', 'rivier', 'zee', 'oceaan'],
  sipsPerPoint: (n: number) => (n === 1 ? '1 slok per punt' : `${n} slokken per punt`),
  glassLabel: (glass: number, sips: number) =>
    sips > 0 ? `glas ${glass}: ${sips} ${sips === 1 ? 'slok' : 'slokken'}` : `glas ${glass}: leeg`,
  playedOf: (rank: string, n: number) => `${rank}, ${n} van 4 gespeeld`,

  games: {
    mexxen: {
      pub: 'Mexxen',
      icon: '🎲',
      command: 'Gooi hoog!',
      explain: 'Twee worpen. 21 is het hoogst, de laagste drinkt.',
    },
    kaputt: {
      pub: 'Kaputt Machen',
      icon: '🍺',
      command: 'Ontwijk de volle!',
      explain: 'Leeg glas: vullen. Vol glas: leegdrinken en nog eens gooien.',
    },
    vijveren: {
      pub: 'Vijveren',
      icon: '🌊',
      command: 'Gooi een vijf!',
      explain: 'Een 5 of samen 5 is raak. Je begint met 1 punt, bij 3 ga je dieper het water in.',
    },
    dealer: {
      pub: 'Fuck the Dealer',
      icon: '🎩',
      command: 'Raad de kaart!',
      explain: 'In één keer goed: de deler drinkt 6. Twee keer mis: jij drinkt het verschil.',
    },
  } as Record<GameId, { pub: string; icon: string; command: string; explain: string }>,
  memory: {
    mexxen: (ridder: string | null) =>
      ridder ? `${ridder} is nog steeds de ridder.` : 'Nog geen ridder: wie als eerste dubbel gooit, is het.',
    kaputt: (n: number, sips: string) =>
      n === 0 ? 'Alle glazen zijn leeg.' : `Er ${n === 1 ? 'staat' : 'staan'} nog ${n} van de 6 vol, samen ${sips}.`,
    vijveren: (names: string[]) =>
      names.length === 0 ? 'Iedereen staat droog op de kant.' : `In het water: ${names.join(', ')}.`,
    dealer: (name: string, cards: number) => `${name} deelt, met nog ${cards} kaarten.`,
  },
  status: {
    ridder: 'ridder',
    deler: 'deler',
    water: (level: number) => `in het water, stelsel ${level}`,
  },
  /** Waarom iemand drinkt; staat achter naam en aantal. */
  cause: (cause: Cause): string => {
    switch (cause.kind) {
      case 'game':
        return nl.games[cause.game].pub
      case 'water':
        return `een 5, en je zit in ${['', 'de vijver', 'het meer', 'de rivier', 'de zee', 'de oceaan'][cause.level]}`
      case 'ridder':
        return `ridder bij dubbel ${cause.value}`
      case 'deler':
        return 'deler bij een 1 of aas'
    }
  },
  by: (name: string) => `door ${name}`,
  capped: (n: number) => `${n} boven het plafond vervalt`,

  mexxen: {
    score: (score: string, used: number, max: number) => `${score} · worp ${used} van ${max}`,
    tiebreak: 'Gelijk! Eén steen, de hoogste drinkt',
    give: (name: string) => `31! ${name}, wie drinkt er?`,
    stand: 'Blijf staan',
  },
  kaputt: {
    fill: (name: string, glass: number) => `${name}, vul glas ${glass}`,
    drink: (name: string, glass: number) => `${name}, glas ${glass} is vol!`,
    empty: (sips: string) => `Drink leeg: ${sips}`,
    pour: (sips: string) => `Schenk ${sips} in`,
  },
  vijveren: {
    points: (n: number) => `${n} van 3 punten`,
    outcome: (name: string, points: number, movedTo: number | null): string =>
      points === 0
        ? `${name}: mis`
        : `${name}: ${points === 1 ? '1 punt' : `${points} punten`}${movedTo === null ? '' : `, naar ${nl.levels[movedTo]}`}`,
  },
  dealer: {
    kickoff: (name: string) => `${name} deelt. Raad de bovenste kaart.`,
    result: (outcome: 'first' | 'second' | 'miss', name: string, card: string) =>
      outcome === 'miss'
        ? `Mis, ${name}! Het was ${card}.`
        : `${name} heeft ${card} in ${outcome === 'first' ? 'één keer' : 'twee keer'} goed!`,
    youDeal: 'Jij deelt. Alleen jij ziet deze kaart.',
    guess: (name: string) => `${name}, welke kaart ligt boven?`,
    hint: (name: string, direction: string, guess: string) =>
      `${name}: ${direction === 'higher' ? 'hoger' : 'lager'} dan ${guess}! Laatste kans`,
    pick: 'Tik een kaart aan',
    confirm: (rank: string) => `Gok ${rank}`,
  },

  // Afrekening en einde
  settleTitle: 'Proost!',
  dry: 'droog',
  nextPub: 'Volgende kroeg',
  finalTitle: (rounds: number) => `Eindstand na ${rounds === 1 ? '1 kroeg' : `${rounds} kroegen`}`,
  wettest: (name: string) => `Natste keel: ${name}`,
  meanest: (name: string, sips: string) => `Grootste matennaaier: ${name} (${sips} bij anderen)`,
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
  stopGame: 'Verlaat de tocht',
  yourName: 'Jouw naam',
  codePlaceholder: 'Code (bv. ABCD)',
  makeTable: 'Maak tafel',
  joinNow: 'Doe mee',
  connecting: 'Verbinden…',
  rulesTitle: 'Regels',
  rulesExplainTitle: 'Hoe werkt Kroegentocht?',
  rulesExplain: [
    [
      'De tocht',
      'Je trekt van kroeg naar kroeg. In elke kroeg speel je één korte ronde van een ander spel: Mexxen, Kaputt Machen, Vijveren of Fuck the Dealer.',
    ],
    [
      'Alles blijft staan',
      'Kom je ergens terug, dan ga je verder waar je was: volle glazen blijven vol, zwemmers blijven in het water en de stapel kaarten raakt op.',
    ],
    [
      'Doorsijpelen',
      'Zit je in het water, dan drink je overal bij elke 5 je stelselnummer. Ben je ridder, dan drink je bij elke dubbel het aantal ogen. Ben je deler, dan kost elke 1 of aas je een slok.',
    ],
    [
      'De klok',
      'Kies je niet op tijd, dan kiest de app. Na elke vijf kroegen gaat het sneller. De host kan altijd pauzeren.',
    ],
    ['Plafond', 'Niemand drinkt meer dan het ingestelde maximum per kroeg. De rest vervalt.'],
  ] as [string, string][],
  ruleLabels: {
    plafond: 'Maximaal aantal slokken per kroeg',
    klok: 'Speel met klok',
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
    STALE_STEP: 'Te laat, de beurt is al verder',
    INVALID_MOVE: 'Die zet kan nu niet',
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
  appName: 'Kroegentocht',
  tagline: 'Every drinking game in one night, on your phone',
  createTable: 'Create a table',
  joinTable: 'Join',
  hotseat: 'Play on one phone',

  players: 'Players',
  addPlayer: '+ player',
  removePlayer: 'remove',
  startGame: 'Start the crawl',
  playerNamePlaceholder: 'Name',

  loading: 'finding the pub…',
  rankName: (rank) => RANK_EN[rank] ?? String(rank),
  sips: (n) => (n === 1 ? '1 sip' : `${n} sips`),
  roundLabel: (stage, round) => `Street ${stage} · pub ${round}`,
  turnOf: (name) => `${name}'s turn`,
  roll: 'Roll',
  go: 'Step inside!',
  faster: 'New street: faster!',
  skipTurn: 'Do not wait, play automatically',
  pause: 'Pause',
  paused: 'Taking a break',
  resume: 'Continue',
  rejoinHint: 'Lost someone? Scan or type the code to get back to your own seat.',
  continueRun: 'Continue',
  endGame: 'Stop and show the final score',
  dieLabel: (value, held) => `die showing ${value}${held ? ', held' : ''}`,
  levels: ['the shore', 'pond', 'lake', 'river', 'sea', 'ocean'],
  sipsPerPoint: (n) => (n === 1 ? '1 sip per point' : `${n} sips per point`),
  glassLabel: (glass, sips) =>
    sips > 0 ? `glass ${glass}: ${sips} ${sips === 1 ? 'sip' : 'sips'}` : `glass ${glass}: empty`,
  playedOf: (rank, n) => `${rank}, ${n} of 4 played`,

  games: {
    mexxen: {
      pub: 'Mexxen',
      icon: '🎲',
      command: 'Roll high!',
      explain: 'Two throws. 21 is the best, the lowest drinks.',
    },
    kaputt: {
      pub: 'Kaputt Machen',
      icon: '🍺',
      command: 'Dodge the full ones!',
      explain: 'Empty glass: fill it. Full glass: drink it and roll again.',
    },
    vijveren: {
      pub: 'Vijveren',
      icon: '🌊',
      command: 'Roll a five!',
      explain: 'A 5 or a total of 5 scores. You start with 1 point, at 3 you go deeper into the water.',
    },
    dealer: {
      pub: 'Fuck the Dealer',
      icon: '🎩',
      command: 'Guess the card!',
      explain: 'Right first time: the dealer drinks 6. Wrong twice: you drink the difference.',
    },
  },
  memory: {
    mexxen: (ridder) =>
      ridder ? `${ridder} is still the knight.` : 'No knight yet: the first to roll a double becomes one.',
    kaputt: (n, sips) =>
      n === 0 ? 'All glasses are empty.' : `${n} of the 6 ${n === 1 ? 'is' : 'are'} still full, ${sips} in total.`,
    vijveren: (names) =>
      names.length === 0 ? 'Everyone is dry on the shore.' : `In the water: ${names.join(', ')}.`,
    dealer: (name, cards) => `${name} deals, with ${cards} cards left.`,
  },
  status: {
    ridder: 'knight',
    deler: 'dealer',
    water: (level) => `in the water, level ${level}`,
  },
  cause: (cause) => {
    switch (cause.kind) {
      case 'game':
        return en.games[cause.game].pub
      case 'water':
        return `a 5, while in the ${en.levels[cause.level]}`
      case 'ridder':
        return `knight on double ${cause.value}`
      case 'deler':
        return 'dealer on a 1 or ace'
    }
  },
  by: (name) => `by ${name}`,
  capped: (n) => `${n} over the cap dropped`,

  mexxen: {
    score: (score, used, max) => `${score} · throw ${used} of ${max}`,
    tiebreak: 'Tie! One die, the highest drinks',
    give: (name) => `31! ${name}, who drinks?`,
    stand: 'Stand',
  },
  kaputt: {
    fill: (name, glass) => `${name}, fill glass ${glass}`,
    drink: (name, glass) => `${name}, glass ${glass} is full!`,
    empty: (sips) => `Drink up: ${sips}`,
    pour: (sips) => `Pour ${sips}`,
  },
  vijveren: {
    points: (n) => `${n} of 3 points`,
    outcome: (name, points, movedTo) =>
      points === 0
        ? `${name}: miss`
        : `${name}: ${points === 1 ? '1 point' : `${points} points`}${movedTo === null ? '' : `, to the ${en.levels[movedTo].replace('the ', '')}`}`,
  },
  dealer: {
    kickoff: (name) => `${name} deals. Guess the top card.`,
    result: (outcome, name, card) =>
      outcome === 'miss'
        ? `Wrong, ${name}! It was ${card}.`
        : `${name} got ${card} on the ${outcome === 'first' ? 'first' : 'second'} try!`,
    youDeal: 'You deal. Only you can see this card.',
    guess: (name) => `${name}, what is the top card?`,
    hint: (name, direction, guess) => `${name}: ${direction} than ${guess}! Last chance`,
    pick: 'Tap a card',
    confirm: (rank) => `Guess ${rank}`,
  },

  settleTitle: 'Cheers!',
  dry: 'dry',
  nextPub: 'Next pub',
  finalTitle: (rounds) => `Final score after ${rounds === 1 ? '1 pub' : `${rounds} pubs`}`,
  wettest: (name) => `Wettest throat: ${name}`,
  meanest: (name, sips) => `Meanest mate: ${name} (${sips} for others)`,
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
  stopGame: 'Leave the crawl',
  yourName: 'Your name',
  codePlaceholder: 'Code (e.g. ABCD)',
  makeTable: 'Create table',
  joinNow: 'Join',
  connecting: 'Connecting…',
  rulesTitle: 'Rules',
  rulesExplainTitle: 'How does Kroegentocht work?',
  rulesExplain: [
    [
      'The crawl',
      'You go from pub to pub. In each one you play a single short round of a different game: Mexxen, Kaputt Machen, Vijveren or Fuck the Dealer.',
    ],
    [
      'Everything stays put',
      'When you return somewhere, you pick up where you left off: full glasses stay full, swimmers stay in the water and the deck runs out.',
    ],
    [
      'Leaking through',
      'In the water, every 5 anywhere costs you your water level. As knight, every double costs you its value. As dealer, every 1 or ace costs you a sip.',
    ],
    [
      'The clock',
      'If you do not choose in time, the app does. It gets faster after every five pubs. The host can always pause.',
    ],
    ['Cap', 'Nobody drinks more than the chosen maximum per pub. The rest is dropped.'],
  ],
  ruleLabels: {
    plafond: 'Maximum sips per pub',
    klok: 'Play with the clock',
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
    STALE_STEP: 'Too late, the turn has moved on',
    INVALID_MOVE: 'That move is not possible now',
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
