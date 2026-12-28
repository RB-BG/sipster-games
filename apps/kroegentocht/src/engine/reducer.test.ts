// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { adapters } from './adapters'
import { bookSips, effectsFor, sipsByCause } from './effects'
import { createRun, currentActor, reduce, stageOf, thinkMs, viewFor } from './reducer'
import type { RunSource } from './rng'
import { testSource } from './testRng'
import { DEFAULT_RULES, GAME_IDS, type Command, type Die, type GameId, type Move, type RunState } from './types'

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
  it('elke zak bevat alle kroegen, en nooit twee keer dezelfde achter elkaar', () => {
    const rng = testSource(3)
    let state = start(3, rng)
    const seen: GameId[] = []
    for (let i = 0; i < 40; i++) {
      seen.push(state.current!)
      state = timeout(finish(timeout(state, rng), rng), rng)
    }
    for (let i = 0; i < 40; i += 4) expect([...seen.slice(i, i + 4)].sort()).toEqual([...GAME_IDS].sort())
    for (let i = 1; i < 40; i++) expect(seen[i]).not.toBe(seen[i - 1])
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

    for (const other of GAME_IDS.filter((g) => g !== game)) state = finish(enter(state, other, rng), rng)
    state = enter(state, game, rng)
    if (game === 'kaputt') expect(state.games!.kaputt.glasses).toEqual(glasses)
    if (game === 'vijveren') expect(state.games!.vijveren.players.map((p) => p.level)).toEqual(levels)
    if (game === 'mexxen') expect(state.games!.mexxen.ridderId).toBe(ridderId)
    if (game === 'dealer') expect(state.games!.dealer).toMatchObject({ deck, table, dealerId })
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
  it('Mexxen: hooguit twee worpen, en zonder ridder maakt elke dubbel je ridder', () => {
    const rng = testSource(1, [4, 4, 6, 3])
    let state = enter(start(2, rng), 'mexxen', rng)
    const first = currentActor(state)!
    state = act(state, { t: 'ROLL' }, rng)
    expect(state.games!.mexxen.ridderId).toBe(first)
    expect(state.sips).toEqual([])
    state = act(state, { t: 'ROLL' }, rng)
    expect(currentActor(state)).not.toBe(first)
  })

  it('Mexxen: een steen vastzetten laat de klok doorlopen', () => {
    const rng = testSource(1, [6, 3])
    const state = act(enter(start(2, rng), 'mexxen', rng), { t: 'ROLL' }, rng)
    const held = act(state, { t: 'HOLD', dieId: 0, hold: true }, rng)
    expect(held.step).toBe(state.step)
    expect(held.games!.mexxen.turn!.dice![0].onTable).toBe(true)
  })

  it('Vijveren: twee punten is genoeg voor een stelsel, dankzij de voorsprong', () => {
    const rng = testSource(1, [6, 4])
    const state = act(enter(start(2, rng), 'vijveren', rng), { t: 'ROLL' }, rng)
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
      { playerId: 'b', amount: 2, lost: 0, cause: { kind: 'water', level: 2 }, byId: 'a' },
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
    expect(sipsByCause(state.sips, 'a')).toEqual([{ cause, amount: 8, lost: 3 }])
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
})

describe('simulatie', () => {
  /** Willekeurige, maar geldige zetten; anders test je alleen de automaat. */
  function randomMove(state: RunState, rng: RunSource): Move {
    const id = state.current!
    if (id === 'kaputt' && state.games!.kaputt.pending?.kind === 'fill') return { t: 'FILL', amount: rng.pick(5) + 1 }
    if (id === 'mexxen' && state.games!.mexxen.turn?.dice && rng.pick(2) === 0) return { t: 'ROLL' }
    return adapters[id].autoMove(state.games![id] as never, currentActor(state)!, rng)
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
