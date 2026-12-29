// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { HouseRules } from '@/engine/house'
import type { AnswerChoice, Cause, CharmId, GameId, Rank, Suit } from '@/engine/types'

/** Kaartnamen zoals je ze hardop zegt; cijfers blijven cijfers. */
const RANK_NL: Partial<Record<Rank, string>> = { 11: 'boer', 12: 'vrouw', 13: 'heer', 14: 'aas' }
const RANK_EN: Partial<Record<Rank, string>> = { 11: 'jack', 12: 'queen', 13: 'king', 14: 'ace' }

const SUIT_NL: Record<Suit, string> = { hearts: 'Harten', diamonds: 'Ruiten', clubs: 'Klaveren', spades: 'Schoppen' }
const SUIT_EN: Record<Suit, string> = { hearts: 'Hearts', diamonds: 'Diamonds', clubs: 'Clubs', spades: 'Spades' }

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
  suitName: (suit: Suit) => SUIT_NL[suit],
  sips: (n: number) => (n === 1 ? '1 slok' : `${n} slokken`),
  roundLabel: (stage: number, round: number) => `Straat ${stage} · kroeg ${round}`,
  turnOf: (name: string) => `${name} is aan de beurt`,
  roll: 'Gooi',
  flip: 'Draai een kaart',
  giveTitle: (name: string, sips: string) => `${name}, deel ${sips} uit`,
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
      explain: ({ mexxen: h }) =>
        `${h.worpen === 1 ? 'Eén worp' : h.tempo ? `Hooguit ${h.worpen} worpen, de eerste bepaalt het tempo` : `${h.worpen} worpen`}. 21 (mex) is het hoogst, de laagste drinkt ${h.slokken} en elke mex verdubbelt dat. Een 1 of 2 blijft één worp liggen. Bij 31 deel je uit en gooi je nog eens, bij 32 is je beurt voorbij.${h.omgekeerdeMex ? ' Een 65 mag je omdraaien naar 21.' : ''}`,
    },
    kaputt: {
      pub: 'Kaputt Machen',
      icon: '🍺',
      command: 'Ontwijk de volle!',
      explain: ({ kaputt: h }) =>
        `Leeg glas: vullen. Vol glas: leegdrinken en nog eens gooien.${h.vullingen > 1 ? ` Je vult er ${h.vullingen} per beurt.` : ''}`,
    },
    vijveren: {
      pub: 'Vijveren',
      icon: '🌊',
      command: 'Gooi een vijf!',
      explain: ({ vijveren: h }) =>
        `Een 5 of samen 5 is 1 punt, 6 en 4 zijn er 2, dubbel 5 zijn er 3. Bij elk punt drinkt wie in het water zit, en je gooit door tot je mist. Je begint met ${h.voorsprong === 1 ? '1 punt' : `${h.voorsprong} punten`}, bij 3 ga je dieper het water in.`,
    },
    dealer: {
      pub: 'Fuck the Dealer',
      icon: '🎩',
      command: 'Raad de kaart!',
      explain: ({ dealer: h }) =>
        `In één keer goed: de deler drinkt ${h.eersteGok}, in twee keer ${h.tweedeGok}. Twee keer mis: jij drinkt het verschil. Na ${h.missers === 1 ? 'een misser' : `${h.missers} missers op rij`} deelt de volgende.`,
    },
    kingsen: {
      pub: 'Kingsen',
      icon: '👑',
      command: 'Doe wat de kaart zegt!',
      explain: () => 'Iedereen draait één kaart. Regels en rollen gelden daarna in elke kroeg.',
    },
    paardenrace: {
      pub: 'Paardenrace',
      icon: '🏇',
      command: 'Naar de finish!',
      explain: ({ paardenrace: h }) =>
        `Draai tot er een baankaart omgaat${h.baankaart > 0 ? `: is dat jouw paard, dan drink je ${h.baankaart}` : ''}. Halverwege mag je je inzet verdubbelen. Wie op de winnaar wedde, deelt twee keer de inzet uit; de rest drinkt de eigen inzet.`,
    },
    bussen: {
      pub: 'Bussen',
      icon: '🚌',
      command: 'Goed gokken!',
      explain: ({ bussen: h }) =>
        `Goed geraden is uitdelen, fout is zelf drinken: ${h.slokken} bij vraag 1 tot ${4 * h.slokken} bij vraag 4. In de piramide deel je uit als jouw kaart omgaat, per rij hoger ${h.slokken} meer.`,
    },
  } as Record<GameId, { pub: string; icon: string; command: string; explain: (house: HouseRules) => string }>,
  memory: {
    mexxen: (ridder: string | null, enabled: boolean) =>
      !enabled ? 'Vandaag zonder ridder.' : ridder ? `${ridder} is nog steeds de ridder.` : 'Nog geen ridder: wie dubbel 1 gooit, is het.',
    kaputt: (n: number, sips: string) =>
      n === 0 ? 'Alle glazen zijn leeg.' : `Er ${n === 1 ? 'staat' : 'staan'} nog ${n} van de 6 vol, samen ${sips}.`,
    vijveren: (names: string[]) =>
      names.length === 0 ? 'Iedereen staat droog op de kant.' : `In het water: ${names.join(', ')}.`,
    dealer: (name: string, cards: number) => `${name} deelt, met nog ${cards} kaarten.`,
    kingsen: (kings: number, sips: string) =>
      kings === 0 ? 'Nog geen koning gedraaid.' : `${kings} van de 4 koningen gedraaid, met ${sips} in het glas.`,
    paardenrace: (leader: string | null) =>
      leader ? `De race loopt nog: ${leader} ligt op kop.` : 'Nieuwe race: kies eerst je paard.',
    bussen: (question: number, flipped: number) =>
      question === 0
        ? 'Nieuw potje: rood of zwart, hoger of lager.'
        : question < 4
          ? 'Je hebt twee kaarten: binnen of buiten, en heb je de kleur?'
          : `De piramide ligt klaar, met nog ${15 - flipped} dichte kaarten.`,
  },
  status: {
    ridder: 'ridder',
    deler: 'deler',
    duim: 'duimmeester',
    vraag: 'vraagmeester',
    maatje: 'drinkt mee als maatje',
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
      case 'maatje':
        return 'maatje drinkt mee'
      case 'regel':
        return 'regel gebroken'
      case 'rondje':
        return 'krijgt het rondje'
      case 'zwaan':
        return 'zwaan-kleef-aan'
    }
  },
  by: (name: string) => `door ${name}`,
  saved: (n: number) => `${n} minder door een charm`,
  hintLow: 'De volgende kaart is laag: 2 tot en met 8',
  hintHigh: 'De volgende kaart is hoog: 9 tot en met aas',
  capped: (n: number) => `${n} boven het plafond vervalt`,

  mexxen: {
    previous: (name: string, score: string) => `${name}: ${score}`,
    score: (score: string, used: number, max: number) => `${score} · worp ${used} van ${max}`,
    tiebreak: (highest: boolean) => `Gelijk! Eén steen, de ${highest ? 'hoogste' : 'laagste'} drinkt`,
    turn65: 'Draai om!',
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

  kingsen: {
    /** Titel en opdracht; `sips` = wat een opdracht kost. */
    card: (rank: Rank, sips: string): [string, string] => ({
      2: ['Jij', `Wijs iemand aan: ${sips}.`],
      3: ['Ik', `Je drinkt zelf ${sips}.`],
      4: ['Vrouwen', `Alle vrouwen drinken ${sips}. Tik aan wie.`],
      5: ['Nieuwe regel', 'Verzin een regel. Hij geldt vanaf nu in elke kroeg.'],
      6: ['Mannen', `Alle mannen drinken ${sips}. Tik aan wie.`],
      7: ['Hemel', `Iedereen steekt een hand omhoog. De laatste drinkt ${sips}.`],
      8: ['Maatje', 'Kies wie voortaan 1 slok meedrinkt als jij drinkt, tot de volgende 8.'],
      9: ['Rijmen', `Zeg een woord en rijm om de beurt. Wie faalt, drinkt ${sips}.`],
      10: ['Categorie', `Noem een categorie en om de beurt een voorbeeld. Wie faalt, drinkt ${sips}.`],
      11: ['Duimmeester', 'Leg in elke kroeg wanneer je wilt je duim op tafel. De laatste die volgt, is de klos.'],
      12: ['Vraagmeester', 'Wie in welke kroeg dan ook antwoord geeft op jouw vraag, is de klos.'],
      13: ['Koning', 'Schenk slokken in het glas. De vierde koning drinkt het leeg.'],
      14: ['Waterval', 'Iedereen drinkt 1 slok.'],
    } as Record<Rank, [string, string]>)[rank],
    lastKing: (sips: string) => `De vierde koning! Drink het glas leeg: ${sips}.`,
    role: (rank: Rank, name: string) => `${rank === 11 ? 'duimmeester' : 'vraagmeester'} ${name}`,
    cup: (sips: string, kings: number) => `glas met ${sips}, ${kings} van 4 koningen`,
    done: 'Gedaan',
    losers: (n: number, sips: string) =>
      n === 0 ? 'Niemand drinkt' : n === 1 ? `1 persoon drinkt ${sips}` : `${n} personen drinken ${sips}`,
    rulePlaceholder: 'Bv. niet vloeken',
    noRule: 'Geen regel',
    saveRule: 'Vastleggen',
  },
  paardenrace: {
    horseAt: (horse: string, position: number) => `${horse}, vak ${position} van 8`,
    ready: 'Klaar voor de start!',
    moved: (horse: string, delta: number) =>
      delta > 0 ? `${horse} gaat een vak vooruit` : `Baankaart! ${horse} gaat een vak terug`,
    wins: (horse: string) => `🏆 ${horse} wint de race!`,
    flipSide: 'Draai de baankaart om',
    bet: (name: string) => `${name}, op welk paard zet je in?`,
    pickHorse: 'Kies een paard',
    placeBet: 'Zet in',
    double: (name: string, horse: string) => `${name}, verdubbel je op ${horse}?`,
    doubleNo: 'Laat staan',
    doubleYes: 'Verdubbel!',
    atStake: (win: number, lose: number) => `winst: deel ${win} uit, verlies: drink ${lose}`,
  },
  bussen: {
    hand: (name: string) => `De kaarten van ${name}`,
    question: (name: string, i: number): string =>
      `${name}, ${['rood of zwart?', 'hoger of lager dan je kaart?', 'binnen of buiten je twee kaarten?', 'heb je deze soort al?'][i]}`,
    answers: {
      rood: 'Rood',
      zwart: 'Zwart',
      hoger: 'Hoger',
      lager: 'Lager',
      binnen: 'Binnen',
      buiten: 'Buiten',
      heb: 'Heb ik',
      niet: 'Heb ik niet',
    } as Record<AnswerChoice, string>,
  },

  fx: {
    mex: 'MEX!',
    blocked: 'geblokt!',
    winner: (horse: string) => `${horse} wint!`,
    heavy: (name: string, sips: string) => `${name}: ${sips}!`,
    ridder: (name: string) => `${name} is de ridder!`,
    water: (name: string, level: string) => `Plons! ${name}: ${level}`,
    empty: 'Glas leeg!',
    deler: (name: string) => `${name} is nu de deler`,
    chain: (n: number) => `Doorsijpelen ×${n}`,
  },
  shop: {
    group: { kans: 'kans', bescherming: 'bescherming', streek: 'streek', motor: 'munten' },
    title: 'Nachtwinkel',
    enter: 'Naar de nachtwinkel',
    opensIn: (n: number) => (n === 1 ? 'Nachtwinkel na de volgende kroeg' : `Nachtwinkel over ${n} kroegen`),
    back: 'Terug naar de afrekening',
    coins: (n: number) => (n === 1 ? '1 munt' : `${n} munten`),
    purse: (n: number) => `${n} in de knip`,
    buy: (name: string, price: number) => `Koop ${name} voor ${price}`,
    sell: (name: string, price: number) => `Verkoop ${name} voor ${price}`,
    reroll: 'Ander aanbod',
    yours: (n: number, max: number) => `Jouw charms (${n} van ${max})`,
    full: 'verkoop er eerst een',
    use: 'Gebruik',
    close: 'Klaar met winkelen',
    readyCount: (n: number, total: number) => `${n} van ${total} klaar`,
    news: (charm: CharmId, by: string, target: string | null): string =>
      ({
        rondje: `${target} drinkt straks de slokken van ${by}`,
        zwaan: `${target} drinkt straks met ${by} mee`,
        duw: `${by} duwt ${target} dieper het water in`,
        barman: `${by} schenkt alle glazen van Kaputt Machen bij`,
      })[charm as string] ?? '',
    blocked: 'Tegengehouden door een paraplu!',
    richest: (name: string, coins: number) => `Dikste knip: ${name} (${coins})`,
  },
  charms: {
    steen: ['Geladen steen', 'Je eerste worp per kroeg gaat twee keer, de beste telt.'],
    spiek: ['Spiekbriefje', 'Zie of de volgende kaart hoog of laag is, bij Fuck the Dealer en Bussen.'],
    vijf: ['Geluksvijf', 'Elke 5 van jou: 1 munt, en hij kost je geen water.'],
    tijd: ['Extra tijd', '5 seconden extra per keuze.'],
    bitterbal: ['Bitterbal', 'Je eerste slok in elke kroeg vervalt.'],
    zwemband: ['Zwembandje', 'Water kost je de helft.'],
    harnas: ['Harnas', 'Als ridder drink je hooguit 2 per dubbel.'],
    paraplu: ['Paraplu', 'Houdt één streek van een ander tegen.'],
    rondje: ['Rondje!', 'Eenmalig: iemand drinkt de volgende kroeg jouw slokken van het spel.'],
    zwaan: ['Zwaan-kleef-aan', 'Eenmalig: iemand drinkt de volgende kroeg alles met je mee.'],
    duw: ['Duw', 'Eenmalig: duw iemand één stelsel dieper het water in.'],
    barman: ['Gulle barman', 'Eenmalig: 1 slok erbij in alle glazen van Kaputt Machen.'],
    statiegeld: ['Statiegeld', '2 munten als iemand bij Kaputt Machen een glas leegdrinkt.'],
    fooi: ['Fooienpot', '1 munt extra na elke kroeg.'],
    bob: ['De Bob', '2 munten als je een kroeg droog blijft.'],
    ketting: ['Kettingreactie', '1 munt extra als je drinkt door doorsijpelen.'],
  } as Record<CharmId, [string, string]>,

  // Afrekening en einde
  settleTitle: 'Proost!',
  dry: 'droog',
  fine: (name: string) => `${name} brak een regel`,
  fineHint: 'Regel gebroken, te laat met de duim of antwoord gegeven? Tik +1.',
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
  route: {
    title: 'Kies je kroegen',
    count: (n: number) => `${n} kroegen`,
    customRules: 'eigen huisregels',
    presets: { all: 'Alles', dice: 'Dobbelen', cards: 'Kaarten' },
    hostOnly: 'De host kiest de kroegen en de huisregels.',
    hint: 'Tik een kroeg aan om hem op de route te zetten of over te slaan.',
    minimum: (n: number) => `Minstens ${n} kroegen. Zet er eerst een andere bij als je deze wilt overslaan.`,
    advanced: 'Geavanceerd: huisregels per spel',
    advancedHint: 'Alleen voor de kroegen op je route. Twijfel je? De standaard is prima.',
    custom: 'aangepast',
    reset: 'Terug naar standaard',
    done: 'Klaar',
  },
  house: {
    mexxen: {
      slokken: 'Slokken voor de verliezer',
      worpen: 'Worpen per beurt',
      tempo: 'Eerste bepaalt het tempo (en mag stoppen)',
      omgekeerdeMex: 'Omgekeerde mex (65 → 21)',
      ridder: 'Ridder',
      dubbeleRidder: 'Dubbele ridder',
      kampHoogste: 'Kamp: hoogste verliest',
    },
    kaputt: { vullingen: 'Glazen vullen per beurt', maxSlokken: 'Maximaal slokken per glas' },
    vijveren: { voorsprong: 'Punten waarmee je beurt begint', zelfMeedrinken: 'Zelf drinken bij eigen punten' },
    dealer: {
      eersteGok: 'In één keer goed: deler drinkt',
      tweedeGok: 'In twee keer goed: deler drinkt',
      missers: 'Missers op rij tot nieuwe deler',
    },
    kingsen: { slokken: 'Slokken per opdracht', schenken: 'Maximaal schenken per koning' },
    paardenrace: { maxInzet: 'Hoogste inzet', baankaart: 'Slokken als jouw paard terugvalt' },
    bussen: { slokken: 'Slokken keer' },
  } as { [G in GameId]: Record<keyof HouseRules[G], string> },
  rulesExplainTitle: 'Hoe werkt Kroegentocht?',
  rulesExplain: [
    [
      'De tocht',
      'Je trekt van kroeg naar kroeg. In elke kroeg speel je één korte ronde van een ander spel. Welke kroegen er op de route liggen en met welke huisregels, kies je vooraf.',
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
      'Regels uit Kingsen',
      'Regels, de duimmeester en de vraagmeester gelden in elke kroeg. Bij de afrekening geeft de host wie de fout in ging een slok. Een maatje drinkt overal 1 slok mee.',
    ],
    [
      'Nachtwinkel',
      'Elke slok levert 1 munt op. Twee keer per straat, na kroeg 3 en kroeg 5, koop je charms: voor betere kansen, minder slokken, meer munten, of om een ander een streek te leveren. Je kunt er 4 dragen.',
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
    NO_COINS: 'Niet genoeg munten',
    NO_SLOT: 'Je hebt al vier charms',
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
  suitName: (suit) => SUIT_EN[suit],
  sips: (n) => (n === 1 ? '1 sip' : `${n} sips`),
  roundLabel: (stage, round) => `Street ${stage} · pub ${round}`,
  turnOf: (name) => `${name}'s turn`,
  roll: 'Roll',
  flip: 'Flip a card',
  giveTitle: (name, sips) => `${name}, hand out ${sips}`,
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
      explain: ({ mexxen: h }) =>
        `${h.worpen === 1 ? 'One throw' : h.tempo ? `At most ${h.worpen} throws, the first player sets the pace` : `${h.worpen} throws`}. 21 (mex) is the best, the lowest drinks ${h.slokken} and every mex doubles that. A 1 or 2 stays put for one throw. A 31 hands out sips and rolls again, a 32 ends your turn.${h.omgekeerdeMex ? ' You may flip a 65 into 21.' : ''}`,
    },
    kaputt: {
      pub: 'Kaputt Machen',
      icon: '🍺',
      command: 'Dodge the full ones!',
      explain: ({ kaputt: h }) =>
        `Empty glass: fill it. Full glass: drink it and roll again.${h.vullingen > 1 ? ` You fill ${h.vullingen} per turn.` : ''}`,
    },
    vijveren: {
      pub: 'Vijveren',
      icon: '🌊',
      command: 'Roll a five!',
      explain: ({ vijveren: h }) =>
        `A 5 or a total of 5 is 1 point, 6 and 4 is 2, double 5 is 3. Every point makes everyone in the water drink, and you keep rolling until you miss. You start with ${h.voorsprong === 1 ? '1 point' : `${h.voorsprong} points`}, at 3 you go deeper into the water.`,
    },
    dealer: {
      pub: 'Fuck the Dealer',
      icon: '🎩',
      command: 'Guess the card!',
      explain: ({ dealer: h }) =>
        `Right first time: the dealer drinks ${h.eersteGok}, second time ${h.tweedeGok}. Wrong twice: you drink the difference. After ${h.missers === 1 ? 'a miss' : `${h.missers} misses in a row`} the next player deals.`,
    },
    kingsen: {
      pub: 'Kingsen',
      icon: '👑',
      command: 'Do what the card says!',
      explain: () => 'Everyone flips one card. Rules and roles then apply in every pub.',
    },
    paardenrace: {
      pub: 'Horse race',
      icon: '🏇',
      command: 'To the finish!',
      explain: ({ paardenrace: h }) =>
        `Flip until a track card turns${h.baankaart > 0 ? `: if it is your horse, you drink ${h.baankaart}` : ''}. Halfway you may double your bet. Whoever backed the winner hands out twice their bet; the rest drink theirs.`,
    },
    bussen: {
      pub: 'Ride the Bus',
      icon: '🚌',
      command: 'Guess right!',
      explain: ({ bussen: h }) =>
        `Right means handing out, wrong means drinking: ${h.slokken} for question 1 up to ${4 * h.slokken} for question 4. In the pyramid you hand out when your card is flipped, ${h.slokken} more for every row up.`,
    },
  },
  memory: {
    mexxen: (ridder, enabled) =>
      !enabled ? 'No knight today.' : ridder ? `${ridder} is still the knight.` : 'No knight yet: roll double 1 to become one.',
    kaputt: (n, sips) =>
      n === 0 ? 'All glasses are empty.' : `${n} of the 6 ${n === 1 ? 'is' : 'are'} still full, ${sips} in total.`,
    vijveren: (names) =>
      names.length === 0 ? 'Everyone is dry on the shore.' : `In the water: ${names.join(', ')}.`,
    dealer: (name, cards) => `${name} deals, with ${cards} cards left.`,
    kingsen: (kings, sips) =>
      kings === 0 ? 'No kings flipped yet.' : `${kings} of the 4 kings flipped, with ${sips} in the glass.`,
    paardenrace: (leader) =>
      leader ? `The race is still on: ${leader} is in the lead.` : 'New race: pick your horse first.',
    bussen: (question, flipped) =>
      question === 0
        ? 'New game: red or black, higher or lower.'
        : question < 4
          ? 'You have two cards: inside or outside, and do you have the suit?'
          : `The pyramid is ready, with ${15 - flipped} cards still face down.`,
  },
  status: {
    ridder: 'knight',
    deler: 'dealer',
    duim: 'thumb master',
    vraag: 'question master',
    maatje: 'drinks along as a mate',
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
      case 'maatje':
        return 'mate drinks along'
      case 'regel':
        return 'broke a rule'
      case 'rondje':
        return 'gets the round'
      case 'zwaan':
        return 'stuck to the swan'
    }
  },
  by: (name) => `by ${name}`,
  saved: (n) => `${n} less thanks to a charm`,
  hintLow: 'The next card is low: 2 to 8',
  hintHigh: 'The next card is high: 9 to ace',
  capped: (n) => `${n} over the cap dropped`,

  mexxen: {
    previous: (name, score) => `${name}: ${score}`,
    score: (score, used, max) => `${score} · throw ${used} of ${max}`,
    tiebreak: (highest) => `Tie! One die, the ${highest ? 'highest' : 'lowest'} drinks`,
    turn65: 'Flip it!',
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

  kingsen: {
    card: (rank, sips) => ({
      2: ['You', `Point at someone: ${sips}.`],
      3: ['Me', `You drink ${sips}.`],
      4: ['Women', `All women drink ${sips}. Tap who.`],
      5: ['New rule', 'Make up a rule. It applies in every pub from now on.'],
      6: ['Men', `All men drink ${sips}. Tap who.`],
      7: ['Heaven', `Everyone raises a hand. The last one drinks ${sips}.`],
      8: ['Mate', 'Pick who drinks 1 sip along whenever you drink, until the next 8.'],
      9: ['Rhyme', `Say a word and take turns rhyming. Whoever fails drinks ${sips}.`],
      10: ['Category', `Name a category and take turns giving examples. Whoever fails drinks ${sips}.`],
      11: ['Thumb master', 'In any pub, put your thumb on the table whenever you like. The last to follow is it.'],
      12: ['Question master', 'Whoever answers one of your questions, in any pub, is it.'],
      13: ['King', 'Pour sips into the glass. The fourth king drinks it all.'],
      14: ['Waterfall', 'Everyone drinks 1 sip.'],
    } as Record<Rank, [string, string]>)[rank],
    lastKing: (sips) => `The fourth king! Empty the glass: ${sips}.`,
    role: (rank, name) => `${rank === 11 ? 'thumb master' : 'question master'} ${name}`,
    cup: (sips, kings) => `glass with ${sips}, ${kings} of 4 kings`,
    done: 'Done',
    losers: (n, sips) =>
      n === 0 ? 'Nobody drinks' : n === 1 ? `1 person drinks ${sips}` : `${n} people drink ${sips}`,
    rulePlaceholder: 'E.g. no swearing',
    noRule: 'No rule',
    saveRule: 'Set rule',
  },
  paardenrace: {
    horseAt: (horse, position) => `${horse}, square ${position} of 8`,
    ready: 'Ready to race!',
    moved: (horse, delta) =>
      delta > 0 ? `${horse} moves one square ahead` : `Track card! ${horse} drops back one square`,
    wins: (horse) => `🏆 ${horse} wins the race!`,
    flipSide: 'Flip the track card',
    bet: (name) => `${name}, which horse is yours?`,
    pickHorse: 'Pick a horse',
    placeBet: 'Place bet',
    double: (name, horse) => `${name}, double down on ${horse}?`,
    doubleNo: 'Leave it',
    doubleYes: 'Double!',
    atStake: (win, lose) => `win: hand out ${win}, lose: drink ${lose}`,
  },
  bussen: {
    hand: (name) => `${name}'s cards`,
    question: (name, i) =>
      `${name}, ${['red or black?', 'higher or lower than your card?', 'inside or outside your two cards?', 'do you already have this suit?'][i]}`,
    answers: {
      rood: 'Red',
      zwart: 'Black',
      hoger: 'Higher',
      lager: 'Lower',
      binnen: 'Inside',
      buiten: 'Outside',
      heb: 'I have it',
      niet: 'I do not',
    },
  },

  fx: {
    mex: 'MEX!',
    blocked: 'blocked!',
    winner: (horse) => `${horse} wins!`,
    heavy: (name, sips) => `${name}: ${sips}!`,
    ridder: (name) => `${name} is the knight!`,
    water: (name, level) => `Splash! ${name}: ${level}`,
    empty: 'Glass empty!',
    deler: (name) => `${name} is the dealer now`,
    chain: (n) => `Leaking through ×${n}`,
  },
  shop: {
    group: { kans: 'luck', bescherming: 'protection', streek: 'prank', motor: 'coins' },
    title: 'Night shop',
    enter: 'To the night shop',
    opensIn: (n) => (n === 1 ? 'Night shop after the next pub' : `Night shop in ${n} pubs`),
    back: 'Back to the bill',
    coins: (n) => (n === 1 ? '1 coin' : `${n} coins`),
    purse: (n) => `${n} in the purse`,
    buy: (name, price) => `Buy ${name} for ${price}`,
    sell: (name, price) => `Sell ${name} for ${price}`,
    reroll: 'New offer',
    yours: (n, max) => `Your charms (${n} of ${max})`,
    full: 'sell one first',
    use: 'Use',
    close: 'Done shopping',
    readyCount: (n, total) => `${n} of ${total} ready`,
    news: (charm, by, target) =>
      ({
        rondje: `${target} will drink ${by}'s sips next`,
        zwaan: `${target} will drink along with ${by} next`,
        duw: `${by} pushes ${target} deeper into the water`,
        barman: `${by} tops up every glass at Kaputt Machen`,
      })[charm as string] ?? '',
    blocked: 'Blocked by an umbrella!',
    richest: (name, coins) => `Fattest purse: ${name} (${coins})`,
  },
  charms: {
    steen: ['Loaded die', 'Your first roll in each pub is rolled twice, the best one counts.'],
    spiek: ['Cheat sheet', 'See if the next card is high or low, at Fuck the Dealer and Ride the Bus.'],
    vijf: ['Lucky five', 'Every 5 of yours: 1 coin, and it costs you no water.'],
    tijd: ['Extra time', '5 extra seconds per choice.'],
    bitterbal: ['Bar snack', 'Your first sip in each pub is dropped.'],
    zwemband: ['Swim ring', 'Water costs you half.'],
    harnas: ['Armour', 'As knight you drink at most 2 per double.'],
    paraplu: ['Umbrella', 'Blocks one prank by someone else.'],
    rondje: ['This round is yours', 'One use: someone drinks your game sips in the next pub.'],
    zwaan: ['Golden swan', 'One use: someone drinks along with everything you drink in the next pub.'],
    duw: ['Shove', 'One use: push someone one level deeper into the water.'],
    barman: ['Generous barman', 'One use: 1 extra sip in every glass at Kaputt Machen.'],
    statiegeld: ['Bottle deposit', '2 coins when anyone empties a glass at Kaputt Machen.'],
    fooi: ['Tip jar', '1 extra coin after each pub.'],
    bob: ['Designated driver', '2 coins if you stay dry in a pub.'],
    ketting: ['Chain reaction', '1 extra coin when you drink from leaking through.'],
  },

  settleTitle: 'Cheers!',
  dry: 'dry',
  fine: (name) => `${name} broke a rule`,
  fineHint: 'Broke a rule, late with the thumb or answered a question? Tap +1.',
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
  route: {
    title: 'Pick your pubs',
    count: (n) => `${n} pubs`,
    customRules: 'custom house rules',
    presets: { all: 'All', dice: 'Dice only', cards: 'Cards only' },
    hostOnly: 'The host picks the pubs and the house rules.',
    hint: 'Tap a pub to add it to the route or drop it.',
    minimum: (n) => `You need at least ${n} pubs. Turn on another one before dropping this one.`,
    advanced: 'Advanced: house rules per game',
    advancedHint: 'Only for the pubs on your route. Not sure? The defaults are fine.',
    custom: 'custom',
    reset: 'Back to default',
    done: 'Done',
  },
  house: {
    mexxen: {
      slokken: 'Sips for the loser',
      worpen: 'Throws per turn',
      tempo: 'First player sets the pace (and may stop)',
      omgekeerdeMex: 'Reverse mex (65 → 21)',
      ridder: 'Knight',
      dubbeleRidder: 'Double knight',
      kampHoogste: 'Tiebreak: highest loses',
    },
    kaputt: { vullingen: 'Glasses to fill per turn', maxSlokken: 'Maximum sips per glass' },
    vijveren: { voorsprong: 'Points you start your turn with', zelfMeedrinken: 'Drink on your own points' },
    dealer: {
      eersteGok: 'Right first time: dealer drinks',
      tweedeGok: 'Right second time: dealer drinks',
      missers: 'Misses in a row until new dealer',
    },
    kingsen: { slokken: 'Sips per task', schenken: 'Maximum pour per king' },
    paardenrace: { maxInzet: 'Highest bet', baankaart: 'Sips when your horse drops back' },
    bussen: { slokken: 'Sip multiplier' },
  },
  rulesExplainTitle: 'How does Kroegentocht work?',
  rulesExplain: [
    [
      'The crawl',
      'You go from pub to pub. In each one you play a single short round of a different game. You pick the pubs on the route and their house rules beforehand.',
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
      'Rules from Kingsen',
      'Rules, the thumb master and the question master apply in every pub. When settling up, the host gives a sip to whoever slipped up. A mate drinks 1 sip along everywhere.',
    ],
    [
      'Night shop',
      'Every sip earns 1 coin. Twice per street, after pub 3 and pub 5, you can buy charms: for better odds, fewer sips, more coins, or to prank someone. You can carry 4.',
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
    NO_COINS: 'Not enough coins',
    NO_SLOT: 'You already have four charms',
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
