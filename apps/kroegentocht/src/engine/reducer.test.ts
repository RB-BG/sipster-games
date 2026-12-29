// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { adapters } from './adapters'
import { bookSips, effectsFor, sipsByCause } from './effects'
import { createRun, currentActor, reduce, stageOf, thinkMs, viewFor } from './reducer'
import type { RunSource } from './rng'
import { targetsFor } from './shop'
import { testSource } from './testRng'
import { DEFAULT_RULES, GAME_IDS, type Command, type Die, type GameId, type Move, type Rank, type RunState, type ShopAction } from './types'

const P = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => ({ id, name: id.toUpperCase(), emoji: '🍺' }))

function ok(state: RunState, cmd: Command, rng: RunSource): RunState {
  const result = reduce(state, cmd, rng)
  if (result.error) throw new Error(`${cmd.t}: ${result.error}`)
  return result.state
}

function start(n: number, rng: RunSource, rules = DEFAULT_RULES): RunState {
  let state = createRun(P[0], rules)
  for (const profile of P.slice(1, n)) state = ok(state, { t: 'ADD_PLAYER', profile }, rng)
  return ok(state, { t: 'START_GAME', hotseat: false }, rng)
}

/** Loopt direct een gekozen kroeg binnen. */
function enter(state: RunState, game: GameId, rng: RunSource): RunState {
  return ok({ ...state, phase: 'intro', current: game, sips: [] }, { t: 'TIMEOUT', step: state.step }, rng)
}

const timeout = (state: RunState, rng: RunSource) => ok(state, { t: 'TIMEOUT', step: state.step }, rng)

function finish(state: RunState, rng: RunSource): RunState {
  for (let i = 0; state.phase === 'playing'; i++) {
    if (i > 500) throw new Error(`${state.current} blijft hangen`)
    state = timeout(state, rng)
  }
  return state
}

const act = (state: RunState, move: Move, rng: RunSource) =>
  ok(state, { t: 'PLAY', playerId: currentActor(state)!, step: state.step, move }, rng)

describe('verloop', () => {
  it('elke zak bevat alle kroegen en twee keer Paardenrace, en nooit twee keer dezelfde achter elkaar', () => {
    const rng = testSource(3)
    let state = start(3, rng)
    const seen: GameId[] = []
    for (let i = 0; i < 80; i++) {
      seen.push(state.current!)
      state = timeout(finish(timeout(state, rng), rng), rng)
    }
    for (let i = 0; i < 80; i += 8) expect(seen.slice(i, i + 8).sort()).toEqual([...GAME_IDS, 'paardenrace'].sort())
    for (let i = 1; i < 80; i++) expect(seen[i]).not.toBe(seen[i - 1])
  })

  it('de klok gaat per etappe een seconde sneller, met een ondergrens', () => {
    expect([1, 5, 6, 11].map(stageOf)).toEqual([1, 1, 2, 3])
    expect([thinkMs(1, false), thinkMs(6, false), thinkMs(200, false), thinkMs(1, true)]).toEqual([
      10_000, 9000, 4000, 20_000,
    ])
  })

  it.each(GAME_IDS)('%s: een bezoek stopt vanzelf en de stand staat er de volgende keer nog', (game) => {
    const rng = testSource(11)
    let state = finish(enter(start(4, rng), game, rng), rng)
    expect(state.phase).toBe('settle')
    const { glasses } = state.games!.kaputt
    const levels = state.games!.vijveren.players.map((p) => p.level)
    const { ridderId } = state.games!.mexxen
    const { deck, table, dealerId } = state.games!.dealer
    const { kingsen, paardenrace, bussen } = structuredClone(state.games!)

    for (const other of GAME_IDS.filter((g) => g !== game)) state = finish(enter(state, other, rng), rng)
    state = enter(state, game, rng)
    if (game === 'kaputt') expect(state.games!.kaputt.glasses).toEqual(glasses)
    if (game === 'vijveren') expect(state.games!.vijveren.players.map((p) => p.level)).toEqual(levels)
    if (game === 'mexxen') expect(state.games!.mexxen.ridderId).toBe(ridderId)
    if (game === 'dealer') expect(state.games!.dealer).toMatchObject({ deck, table, dealerId })
    if (game === 'kingsen') expect(state.games!.kingsen).toEqual(kingsen)
    if (game === 'paardenrace') expect(state.games!.paardenrace.horses).toEqual(paardenrace.horses)
    if (game === 'bussen') {
      const hands = (s: typeof bussen) => Object.fromEntries(s.players.map((p) => [p.id, p.hand]))
      expect(hands(state.games!.bussen)).toEqual(hands(bussen))
    }
  })

  it('na JSON en terug speelt elk spel exact hetzelfde verder', () => {
    for (const game of GAME_IDS) {
      const half = timeout(enter(start(4, testSource(5)), game, testSource(6)), testSource(7))
      const loaded = JSON.parse(JSON.stringify(half)) as RunState
      expect(finish(loaded, testSource(8))).toEqual(finish(half, testSource(8)))
    }
  })

  it('een late tik of oude klok raakt de volgende beurt niet', () => {
    const rng = testSource(1)
    const state = enter(start(3, rng), 'kaputt', rng)
    const later = timeout(state, rng)
    const move: Move = { t: 'ROLL' }
    expect(reduce(later, { t: 'PLAY', playerId: 'a', step: state.step, move }, rng).error).toBe('STALE_STEP')
    expect(reduce(later, { t: 'TIMEOUT', step: state.step }, rng).error).toBe('STALE_STEP')
  })

  it('alleen wie aan de beurt is mag zetten, en een onzinzet verandert niets', () => {
    const rng = testSource(1)
    const state = enter(start(3, rng), 'kaputt', rng)
    const other = P.find((p) => p.id !== currentActor(state))!.id
    expect(reduce(state, { t: 'PLAY', playerId: other, step: state.step, move: { t: 'ROLL' } }, rng).error).toBe('NOT_YOUR_TURN')
    const wrong = reduce(state, { t: 'PLAY', playerId: currentActor(state)!, step: state.step, move: { t: 'STAND' } }, rng)
    expect(wrong.error).toBe('INVALID_MOVE')
    expect(wrong.state).toBe(state)
  })

  it('titelkaart en afrekening wachten op de host, zonder klok', () => {
    const rng = testSource(1)
    const intro = start(3, rng)
    expect(intro).toMatchObject({ phase: 'intro', clock: null })
    const settle = finish(timeout(intro, rng), rng)
    expect(settle).toMatchObject({ phase: 'settle', clock: null })
    expect(timeout(settle, rng).phase).toBe('intro')
  })

  it('pauze zet de klok stil en hervatten start hem opnieuw', () => {
    const rng = testSource(1)
    const state = enter(start(3, rng), 'kaputt', rng)
    const paused = ok(state, { t: 'PAUSE' }, rng)
    expect(paused.clock).toBeNull()
    expect(reduce(paused, { t: 'TIMEOUT', step: paused.step }, rng).error).toBe('WRONG_PHASE')
    expect(ok(paused, { t: 'RESUME' }, rng).clock).toEqual({ ms: 10_000, delay: 0 })
  })

  it.each(GAME_IDS)('%s: loopt door als er halverwege iemand wegvalt, ook zonder klok', (game) => {
    const rng = testSource(21)
    let state = enter(start(4, rng, { ...DEFAULT_RULES, klok: false }), game, rng)
    expect(state.clock).toBeNull()
    const gone = currentActor(state)!
    state = ok(state, { t: 'SET_CONNECTED', playerId: gone, connected: false }, rng)
    expect(state.clock?.ms).toBeLessThan(2000)
    state = finish(state, rng)
    expect(state.players.find((p) => p.id === gone)!.sipsTotal).toBe(0)
  })
})

describe('eigen draai per spel', () => {
  it('Mexxen: hooguit twee worpen, en alleen dubbel 1 maakt je ridder', () => {
    const rng = testSource(1, [4, 4, 6, 3, 1, 1])
    let state = enter(start(2, rng), 'mexxen', rng)
    const first = currentActor(state)!
    state = act(state, { t: 'ROLL' }, rng)
    expect(state.games!.mexxen.ridderId).toBeNull()
    state = act(state, { t: 'ROLL' }, rng)
    const second = currentActor(state)!
    expect(second).not.toBe(first)
    state = act(state, { t: 'ROLL' }, rng)
    expect(state.games!.mexxen.ridderId).toBe(second)
    // Alleen de deler drinkt, van de twee enen.
    expect(state.sips.map((s) => s.cause.kind)).toEqual(['deler', 'deler'])
  })

  it('Mexxen: je maakt je worpen vol, ook als de klok afloopt', () => {
    const rng = testSource(1, [6, 3, 5, 4])
    let state = act(enter(start(2, rng), 'mexxen', rng), { t: 'ROLL' }, rng)
    const first = currentActor(state)!
    const stand = { t: 'PLAY', playerId: first, step: state.step, move: { t: 'STAND' } } as const
    expect(reduce(state, stand, rng).error).toBe('INVALID_MOVE')
    state = timeout(state, rng)
    expect(state.games!.mexxen.players.find((p) => p.id === first)!.roundScore).toBe(54)
    expect(currentActor(state)).not.toBe(first)
  })

  it('Vijveren: je begint op 0, dus pas bij 3 punten ga je een stelsel verder', () => {
    const rng = testSource(1, [6, 4, 5, 2])
    let state = act(enter(start(2, rng), 'vijveren', rng), { t: 'ROLL' }, rng)
    expect(state.games!.vijveren.turn!.points).toBe(2)
    expect(state.games!.vijveren.players.map((p) => p.level)).toEqual([0, 0])
    state = act(state, { t: 'ROLL' }, rng)
    expect(state.games!.vijveren.players.map((p) => p.level).sort()).toEqual([0, 1])
  })

  it('Fuck the Dealer: iedereen behalve de deler raadt één kaart', () => {
    const rng = testSource(1)
    const state = finish(enter(start(4, rng), 'dealer', rng), rng)
    expect(state.games!.dealer.table.length).toBe(3)
  })

  it('Fuck the Dealer: een lege stapel wordt opnieuw geschud', () => {
    const rng = testSource(1)
    let state = start(4, rng)
    state.games!.dealer = { ...state.games!.dealer, phase: 'ended', deck: [], table: rng.shuffle() }
    state = enter(state, 'dealer', rng)
    expect(state.games!.dealer).toMatchObject({ phase: 'guessing', table: [] })
    expect(state.games!.dealer.deck).toHaveLength(52)
  })
})

describe('Kingsen', () => {
  /** Kingsen met deze kaarten bovenop. */
  function kingsen(n: number, ...ranks: Rank[]) {
    const rng = testSource(1)
    const state = start(n, rng)
    // Zonder deler, anders drinkt die mee bij elke aas.
    state.games!.dealer.dealerId = null
    const { game } = state.games!.kingsen
    ranks.forEach((rank, i) => (game.deck[i] = { rank, suit: 'hearts' }))
    return { rng, state: enter({ ...state, round: 1 }, 'kingsen', rng) }
  }
  const FLIP: Move = { t: 'FLIP' }
  const totals = (state: RunState) => state.players.map((p) => p.sipsTotal)

  it('jij, ik en waterval kosten slokken; aanwijzen mag niet bij jezelf', () => {
    const setup = kingsen(3, 2, 3, 14)
    const { rng } = setup
    let state = act(setup.state, FLIP, rng)
    const self: Command = { t: 'PLAY', playerId: 'a', step: state.step, move: { t: 'GIVE', targetId: 'a' } }
    expect(reduce(state, self, rng).error).toBe('INVALID_MOVE')
    state = act(state, { t: 'GIVE', targetId: 'c' }, rng)
    expect(totals(state)).toEqual([0, 0, 2])
    state = act(act(state, FLIP, rng), { t: 'DRINK' }, rng)
    expect(totals(state)).toEqual([0, 2, 2])
    state = act(act(state, FLIP, rng), { t: 'DRINK' }, rng)
    expect(totals(state)).toEqual([1, 3, 3])
    expect(state.phase).toBe('settle')
  })

  it('een tafelopdracht heeft geen klok, en meerdere mensen kunnen drinken', () => {
    const { rng, state } = kingsen(3, 7)
    const task = act(state, FLIP, rng)
    expect(task.clock).toBeNull()
    expect(totals(act(task, { t: 'LOSERS', ids: ['a', 'b'] }, rng))).toEqual([2, 2, 0])
    const unknown: Command = { t: 'PLAY', playerId: 'a', step: task.step, move: { t: 'LOSERS', ids: ['x'] } }
    expect(reduce(task, unknown, rng).error).toBe('INVALID_MOVE')
  })

  it('het maatje drinkt ook in een andere kroeg 1 slok mee', () => {
    const { rng, state } = kingsen(3, 8, 11, 11)
    let next = act(act(state, FLIP, rng), { t: 'GIVE', targetId: 'b' }, rng)
    next = finish(next, rng)
    next = enter({ ...next, round: 1 }, 'kaputt', rng)
    next.games!.kaputt.glasses = [3, 3, 3, 3, 3, 3]
    next = act(act(next, { t: 'ROLL' }, rng), { t: 'DRINK' }, rng)
    expect(next.sips.find((s) => s.cause.kind === 'maatje')).toMatchObject({ playerId: 'b', amount: 1, byId: 'a' })
  })

  it('een regel blijft gelden; de host deelt bij de afrekening boetes uit en trekt ze in', () => {
    const { rng, state } = kingsen(2, 5, 11)
    let next = act(act(state, FLIP, rng), { t: 'RULE', text: ' niet vloeken ' }, rng)
    next = act(act(next, FLIP, rng), { t: 'DRINK' }, rng)
    expect(next.games!.kingsen.game.activeRules.map((r) => r.text)).toEqual(['niet vloeken', ''])
    expect(next.phase).toBe('settle')
    const fine: Command = { t: 'FINE', playerId: 'b', step: next.step }
    const fined = ok(next, fine, rng)
    expect(totals(fined)).toEqual([0, 1])
    expect(totals(ok(fined, fine, rng))).toEqual([0, 0])
  })

  it('zonder regels op tafel bestaan er geen boetes', () => {
    const rng = testSource(1)
    const state = finish(enter(start(2, rng), 'kaputt', rng), rng)
    expect(reduce(state, { t: 'FINE', playerId: 'a', step: state.step }, rng).error).toBe('WRONG_PHASE')
  })

  it('de vierde koning drinkt het glas leeg, daarna begint Kingsen opnieuw', () => {
    const { rng, state } = kingsen(4, 13, 13, 13, 13)
    let next = state
    for (const amount of [3, 2, 1]) next = act(act(next, FLIP, rng), { t: 'FILL', amount }, rng)
    next = act(act(next, FLIP, rng), { t: 'DRINK' }, rng)
    expect(totals(next)).toEqual([0, 0, 0, 6])
    expect(next.phase).toBe('settle')
    next = enter(next, 'kingsen', rng)
    expect(next.games!.kingsen.game).toMatchObject({ phase: 'playing', kingsDrawn: 0, cup: 0, activeRules: [] })
  })
})

describe('Paardenrace', () => {
  it('eerst inzetten, dan draaien tot de baankaart; de volgende keer gaat de race verder', () => {
    const rng = testSource(2)
    let state = enter({ ...start(3, rng), round: 1 }, 'paardenrace', rng)
    for (let i = 0; i < 3; i++) state = act(state, { t: 'BET', suit: 'hearts', sips: 3 }, rng)
    expect(state.games!.paardenrace.phase).toBe('racing')
    state = finish(state, rng)
    const { drawIndex, side, horses } = state.games!.paardenrace
    expect(side).toHaveLength(1)
    state = enter(state, 'paardenrace', rng)
    expect(state.games!.paardenrace).toMatchObject({ phase: 'racing', drawIndex, horses })
    expect(finish(state, rng).games!.paardenrace.side.length).toBeLessThanOrEqual(2)
  })

  it('de baankaart stopt het bezoek, en wie op dat paard inzette drinkt 1 slok', () => {
    const rng = testSource(2)
    let state = enter({ ...start(3, rng), round: 1 }, 'paardenrace', rng)
    for (const suit of ['hearts', 'hearts', 'clubs'] as const) state = act(state, { t: 'BET', suit, sips: 3 }, rng)
    const race = state.games!.paardenrace
    race.horses = { hearts: 2, diamonds: 1, clubs: 1, spades: 1 }
    race.sideDue = true
    race.deck[0] = { suit: 'hearts', rank: 4 }
    state = act(state, { t: 'FLIP' }, rng)
    expect(state.phase).toBe('settle')
    expect(state.players.map((p) => p.sipsTotal)).toEqual([1, 1, 0])
    expect(state.games!.paardenrace.horses.hearts).toBe(1)
  })

  it('winst gaat in twee porties weg, verlies drink je zelf', () => {
    const rng = testSource(2)
    let state = enter({ ...start(3, rng), round: 1 }, 'paardenrace', rng)
    for (const suit of ['hearts', 'spades', 'clubs'] as const) state = act(state, { t: 'BET', suit, sips: 3 }, rng)
    const race = state.games!.paardenrace
    race.horses.hearts = 7
    race.halfwayDone = true
    race.deck[race.drawIndex] = { suit: 'hearts', rank: 4 }
    state = act(state, { t: 'FLIP' }, rng)
    expect(state.sips.filter((s) => s.cause.kind === 'game').map((s) => [s.playerId, s.amount])).toEqual([['b', 3], ['c', 3]])
    expect(currentActor(state)).toBe('a')
    state = act(act(state, { t: 'GIVE', targetId: 'b' }, rng), { t: 'GIVE', targetId: 'c' }, rng)
    expect(state.phase).toBe('settle')
    expect(state.players.map((p) => p.sipsTotal)).toEqual([0, 6, 6])
  })
})

describe('Bussen', () => {
  it('vier bezoeken: twee keer twee vragen, dan de piramide in twee stukken, dan opnieuw', () => {
    const rng = testSource(9)
    let state = start(4, rng)
    const seen = []
    for (let i = 0; i < 5; i++) {
      state = finish(enter(state, 'bussen', rng), rng)
      const { phase, turn, pyramid } = state.games!.bussen
      seen.push([phase, turn?.questionIndex ?? null, pyramid?.flipIndex ?? null])
    }
    expect(seen).toEqual([
      ['questions', 2, null],
      ['pyramid', null, 0],
      ['pyramid', null, 9],
      ['pyramid', null, 15],
      ['questions', 2, null],
    ])
  })

  it('goed geraden deelt uit, fout drinkt zelf', () => {
    const rng = testSource(9)
    const state = enter({ ...start(2, rng), round: 1 }, 'bussen', rng)
    state.games!.bussen.deck[0] = { suit: 'hearts', rank: 9 }
    const right = act(state, { t: 'ANSWER', choice: 'rood' }, rng)
    expect(currentActor(right)).toBe('a')
    expect(act(right, { t: 'GIVE', targetId: 'b' }, rng).players.map((p) => p.sipsTotal)).toEqual([0, 1])
    expect(act(state, { t: 'ANSWER', choice: 'zwart' }, rng).players.map((p) => p.sipsTotal)).toEqual([1, 0])
  })

  it('wie weg is krijgt zijn kaarten toch, zodat hij later weer kan meedoen', () => {
    const rng = testSource(9)
    let state = ok(start(3, rng), { t: 'SET_CONNECTED', playerId: 'b', connected: false }, rng)
    state = finish(enter(state, 'bussen', rng), rng)
    expect(state.games!.bussen.players.map((p) => p.hand.length)).toEqual([2, 2, 2])
  })

  it('in de piramide legt wie de kaart heeft hem af en deelt uit', () => {
    const rng = testSource(9)
    let state = start(2, rng)
    for (let i = 0; i < 2; i++) state = finish(enter(state, 'bussen', rng), rng)
    state = enter({ ...state, round: 1 }, 'bussen', rng)
    const { players, pyramid } = state.games!.bussen
    for (const p of players) p.hand = [{ suit: 'clubs', rank: p.id === 'b' ? 9 : 3 }]
    pyramid!.rows[0][0] = { suit: 'hearts', rank: 9 }
    state = act(state, { t: 'FLIP' }, rng)
    expect(currentActor(state)).toBe('b')
    state = act(state, { t: 'GIVE', targetId: 'a' }, rng)
    expect(state.games!.bussen.players.find((p) => p.id === 'b')!.hand).toEqual([])
    expect(state.sips).toMatchObject([{ playerId: 'a', amount: 1, byId: 'b' }])
  })
})

describe('doorsijpelen', () => {
  function withStatuses(): RunState {
    const state = start(4, testSource(1))
    state.games!.vijveren.players[1].level = 3
    state.games!.mexxen.ridderId = 'c'
    state.games!.dealer.dealerId = 'd'
    return state
  }
  const die = (value: Die) => ({ t: 'die' as const, value, byId: 'a' })
  const card = (rank: 5 | 14) => ({ t: 'card' as const, card: { suit: 'hearts' as const, rank }, byId: 'a' })
  const double = (value: Die) => ({ t: 'double' as const, value, byId: 'a' })

  it('in het water: elke 5 kost je stelselnummer, ook een kaart', () => {
    const state = withStatuses()
    expect(effectsFor(state, 'mexxen', [die(5)])).toEqual([
      { playerId: 'b', amount: 3, cause: { kind: 'water', level: 3 }, byId: 'a' },
    ])
    expect(effectsFor(state, 'dealer', [card(5)])).toHaveLength(1)
  })

  it('ridder: elke dubbel kost het aantal ogen, ook in Vijveren', () => {
    expect(effectsFor(withStatuses(), 'vijveren', [die(4), die(4), double(4)])).toEqual([
      { playerId: 'c', amount: 4, cause: { kind: 'ridder', value: 4 }, byId: 'a' },
    ])
  })

  it('deler: elke 1 en elke aas kost een slok', () => {
    const state = withStatuses()
    expect(effectsFor(state, 'kaputt', [die(1)])).toEqual([
      { playerId: 'd', amount: 1, cause: { kind: 'deler' }, byId: 'a' },
    ])
    expect(effectsFor(state, 'dealer', [card(14)])).toEqual([])
  })

  it('in de eigen kroeg regelt het spel het zelf', () => {
    const state = withStatuses()
    expect(effectsFor(state, 'vijveren', [die(5)])).toEqual([])
    expect(effectsFor(state, 'mexxen', [double(4)])).toEqual([])
  })

  it('echte zet: een 5 in Kaputt laat de zwemmer drinken, met oorzaak en dader', () => {
    const rng = testSource(1, [5])
    let state = start(3, rng)
    state.games!.vijveren.players[1].level = 2
    state = act(enter({ ...state, round: 1 }, 'kaputt', rng), { t: 'ROLL' }, rng)
    expect(state.sips).toEqual([
      { playerId: 'b', amount: 2, lost: 0, saved: 0, cause: { kind: 'water', level: 2 }, byId: 'a' },
    ])
    expect(state.players.map((p) => [p.sipsTotal, p.sipsDealt])).toEqual([[0, 2], [2, 0], [0, 0]])
  })

  it('boven het plafond vervalt de rest', () => {
    const state = withStatuses()
    const cause = { kind: 'game', game: 'kaputt' } as const
    bookSips(state, { playerId: 'a', amount: 6, cause, byId: 'b' })
    bookSips(state, { playerId: 'a', amount: 5, cause, byId: 'b' })
    expect(state.players[0].sipsTotal).toBe(8)
    expect(state.sips[1]).toMatchObject({ amount: 2, lost: 3 })
    expect(sipsByCause(state.sips, 'a')).toEqual([{ cause, amount: 8, lost: 3, saved: 0 }])
  })
})

describe('viewFor', () => {
  it('lekt geen stapel en geen volgende kroeg; alleen de deler ziet de kaart', () => {
    const rng = testSource(1)
    const state = enter(start(3, rng), 'dealer', rng)
    const dealerId = state.games!.dealer.dealerId
    for (const { id } of state.players) {
      const view = viewFor(state, id)
      expect(view.bag).toEqual([])
      expect(view.games!.dealer.deck).toEqual([])
      expect(view.games!.dealer.peek !== null).toBe(id === dealerId)
    }
    expect(state.games!.dealer.deck).toHaveLength(52)
  })

  it('verbergt ook de stapels van Kingsen, Paardenrace en Bussen, en dichte piramidekaarten', () => {
    const rng = testSource(9)
    let state = start(3, rng)
    for (let i = 0; i < 2; i++) state = finish(enter(state, 'bussen', rng), rng)
    state = timeout(enter(state, 'bussen', rng), rng)
    const { kingsen, paardenrace, bussen } = viewFor(state, 'a').games!
    expect([kingsen.game.deck, paardenrace.deck, bussen.deck]).toEqual([[], [], []])
    const real = state.games!.bussen.pyramid!.rows.flat()
    const shown = bussen.pyramid!.rows.flat()
    expect(shown[0]).toEqual(real[0])
    expect(new Set(shown.slice(1).map((c) => JSON.stringify(c))).size).toBe(1)
  })
})

describe('simulatie', () => {
  /** Willekeurige, maar geldige zetten; anders test je alleen de automaat. */
  function randomMove(state: RunState, rng: RunSource): Move {
    const id = state.current!
    if (id === 'kaputt' && state.games!.kaputt.pending?.kind === 'fill') return { t: 'FILL', amount: rng.pick(5) + 1 }
    if (id === 'mexxen' && state.games!.mexxen.turn?.dice && rng.pick(2) === 0) return { t: 'ROLL' }
    if (id === 'paardenrace' && state.games!.paardenrace.phase === 'betting') {
      return { t: 'BET', suit: 'hearts', sips: rng.pick(3) + 1 }
    }
    if (id === 'paardenrace' && state.games!.paardenrace.phase === 'halfway') return { t: 'DOUBLE', double: rng.pick(2) === 0 }
    if (id === 'kingsen') {
      const { task, game } = state.games!.kingsen
      if (task && [4, 6, 7, 9, 10].includes(task.rank)) return { t: 'LOSERS', ids: [game.players[rng.pick(game.players.length)].id] }
      if (game.pending?.kind === 'rule') return { t: 'RULE', text: 'regel' }
    }
    return adapters[id].autoMove(state.games![id] as never, currentActor(state)!, rng)
  }

  /** Koopt wat kan, verkoopt soms iets en haalt met elke streek meteen iets uit. */
  function goShopping(state: RunState, playerId: string, rng: RunSource): RunState {
    const attempt = (action: ShopAction) => {
      state = reduce(state, { t: 'SHOP', playerId, step: state.step, action }, rng).state
    }
    const me = () => state.players.find((p) => p.id === playerId)!
    if (me().charms.length === 4) attempt({ t: 'SELL', charm: me().charms[rng.pick(4)] })
    for (const charm of me().offer) attempt({ t: 'BUY', charm })
    for (const charm of me().charms) {
      const targets = targetsFor(state, playerId, charm)
      attempt({ t: 'USE', charm, targetId: targets[rng.pick(targets.length)] ?? null })
    }
    expect(me().coins).toBeGreaterThanOrEqual(0)
    return state
  }

  it('tochten met 2 tot 8 spelers lopen nooit vast en blijven drinkbaar', () => {
    for (let n = 2; n <= 8; n++) {
      let sips = 0
      let seeped = 0
      let rounds = 0
      for (let run = 0; run < 5; run++) {
        const rng = testSource(n * 1000 + run)
        let state = start(n, rng)
        while (state.round <= 15) {
          state = timeout(state, rng)
          let guard = 0
          while (state.phase === 'playing') {
            if (guard++ > 500) throw new Error(`${state.current} hangt`)
            const cmd: Command = { t: 'PLAY', playerId: currentActor(state)!, step: state.step, move: randomMove(state, rng) }
            const result = reduce(state, cmd, rng)
            state = result.error ? timeout(state, rng) : result.state
          }
          rounds++
          for (const s of state.sips) {
            sips += s.amount
            if (s.cause.kind !== 'game') seeped += s.amount
          }
          for (const p of state.players) state = goShopping(state, p.id, rng)
          state = timeout(state, rng)
        }
      }
      const perRound = sips / rounds / n
      expect(perRound).toBeGreaterThan(0.5)
      expect(perRound).toBeLessThan(4)
      // Doorsijpelen moet merkbaar zijn, maar de kroegen zelf blijven de hoofdzaak.
      expect(seeped / sips).toBeGreaterThan(0.15)
      expect(seeped / sips).toBeLessThan(0.6)
    }
  }, 30_000)
})
