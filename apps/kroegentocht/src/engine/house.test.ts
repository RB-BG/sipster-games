// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { adapters } from './adapters'
import { effectsFor } from './effects'
import { completeHouse, DEFAULT_HOUSE, HOUSE_RULES, isCustom, type HouseRules } from './house'
import { createRun, currentActor, reduce } from './reducer'
import type { RunSource } from './rng'
import { testSource } from './testRng'
import { DEFAULT_RULES, GAME_IDS, type Command, type GameId, type Move, type RuleConfig, type RunState } from './types'
import { completeRules } from './validate'

const P = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase(), emoji: '🍺' }))

type Patch = { [G in GameId]?: Partial<HouseRules[G]> }
const rulesWith = (pubs: GameId[], patch: Patch = {}): RuleConfig => ({
  ...DEFAULT_RULES,
  pubs,
  house: Object.fromEntries(GAME_IDS.map((id) => [id, { ...DEFAULT_HOUSE[id], ...patch[id] }])) as unknown as HouseRules,
})

function ok(state: RunState, cmd: Command, rng: RunSource): RunState {
  const result = reduce(state, cmd, rng)
  if (result.error) throw new Error(`${cmd.t}: ${result.error}`)
  return result.state
}
function start(rules: RuleConfig, rng: RunSource, n = 3): RunState {
  let state = createRun(P[0], rules)
  for (const profile of P.slice(1, n)) state = ok(state, { t: 'ADD_PLAYER', profile }, rng)
  return ok(state, { t: 'START_GAME', hotseat: false }, rng)
}
const timeout = (state: RunState, rng: RunSource) => ok(state, { t: 'TIMEOUT', step: state.step }, rng)
const enter = (state: RunState, game: GameId, rng: RunSource) =>
  timeout({ ...state, phase: 'intro', current: game, sips: [] }, rng)
const act = (state: RunState, move: Move, rng: RunSource) =>
  ok(state, { t: 'PLAY', playerId: currentActor(state)!, step: state.step, move }, rng)

/** Speelt kroegen uit met geldige zetten; bij Mexxen wordt soms doorgegooid of omgedraaid. */
function tour(state: RunState, rounds: number, rng: RunSource): GameId[] {
  const seen: GameId[] = []
  while (seen.length < rounds) {
    seen.push(state.current!)
    state = timeout(state, rng)
    for (let i = 0; state.phase === 'playing'; i++) {
      if (i > 800) throw new Error(`${state.current} hangt`)
      const id = state.current!
      const playerId = currentActor(state)!
      const tries: Move[] = id === 'mexxen' ? [{ t: 'TURN65' }, ...(rng.pick(2) ? [{ t: 'ROLL' } as const] : [])] : []
      tries.push(adapters[id].autoMove(state.games![id] as never, playerId, rng))
      for (const move of tries) {
        const result = reduce(state, { t: 'PLAY', playerId, step: state.step, move }, rng)
        if (result.error) continue
        state = result.state
        break
      }
    }
    state = timeout(state, rng)
  }
  return seen
}

const pairs = GAME_IDS.flatMap((a, i) => GAME_IDS.slice(i + 1).map((b): [GameId, GameId] => [a, b]))

/** Elke huisregel op zijn laagst of hoogst, aan of uit. */
const extreme = (high: boolean): HouseRules =>
  completeHouse(
    Object.fromEntries(
      Object.entries(HOUSE_RULES).map(([game, specs]) => [
        game,
        Object.fromEntries(
          Object.entries(specs).map(([key, spec]) => [key, typeof spec === 'boolean' ? high : high ? spec.max : spec.min]),
        ),
      ]),
    ),
  )

describe('route', () => {
  it.each(pairs)('alleen %s en %s: niets anders, en nooit twee keer achter elkaar', (a, b) => {
    const rng = testSource(5)
    const seen = tour(start(rulesWith([a, b]), rng), 12, rng)
    expect(new Set(seen)).toEqual(new Set([a, b]))
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1])
  })

  it('weigert minder dan twee, dubbele en onbekende kroegen, en huisregels buiten de grenzen', () => {
    const rng = testSource(1)
    const lobby = createRun(P[0])
    const attempt = (rules: RuleConfig) => reduce(lobby, { t: 'SET_RULES', rules }, rng).error
    expect(attempt(rulesWith(['mexxen', 'kaputt']))).toBeUndefined()
    expect(attempt(rulesWith(['mexxen']))).toBe('INVALID_RULES')
    expect(attempt(rulesWith(['mexxen', 'mexxen']))).toBe('INVALID_RULES')
    expect(attempt(rulesWith(['mexxen', 'yaniv' as GameId]))).toBe('INVALID_RULES')
    expect(attempt(rulesWith(GAME_IDS, { mexxen: { worpen: 4 } }))).toBe('INVALID_RULES')
    expect(attempt(rulesWith(GAME_IDS, { kaputt: { vullingen: 1.5 } }))).toBe('INVALID_RULES')
    expect(attempt({ ...DEFAULT_RULES, house: null as unknown as HouseRules })).toBe('INVALID_RULES')
  })

  it('oude opgeslagen regels krijgen alle kroegen en de standaard huisregels', () => {
    expect(completeRules({ plafond: 5, klok: false })).toEqual({ ...DEFAULT_RULES, plafond: 5, klok: false })
    const house = { mexxen: { worpen: 3, slokken: 99 } } as unknown as HouseRules
    expect(completeRules({ house }).house.mexxen).toEqual({ ...DEFAULT_HOUSE.mexxen, worpen: 3 })
    expect(completeRules({ pubs: [] })).toEqual(DEFAULT_RULES)
  })

  it('zonder Fuck the Dealer op de route is er geen deler die overal drinkt', () => {
    const rng = testSource(1)
    const ace = [{ t: 'card' as const, card: { suit: 'hearts' as const, rank: 14 as const }, byId: 'a' }]
    expect(effectsFor(start(DEFAULT_RULES, rng), 'kingsen', ace)).toHaveLength(1)
    expect(effectsFor(start(rulesWith(['kingsen', 'kaputt']), rng), 'kingsen', ace)).toEqual([])
  })

  it('de winkel verkoopt geen charms die op deze route niets doen', () => {
    const rng = testSource(2)
    const offers = new Set<string>()
    for (let i = 0; i < 40; i++) {
      let state = { ...start(rulesWith(['paardenrace', 'bussen']), rng), round: 3 }
      state = enter(state, 'bussen', rng)
      while (state.phase === 'playing') state = timeout(state, rng)
      for (const p of state.players) p.offer.forEach((id) => offers.add(id))
    }
    expect([...offers].sort()).toEqual(['bitterbal', 'bob', 'fooi', 'paraplu', 'rondje', 'spiek', 'tijd', 'vijf', 'zwaan'])
  })
})

describe('huisregels', () => {
  it.each([false, true])('alle regels op hun uiterste (hoog: %s) lopen nooit vast', (high) => {
    for (let run = 0; run < 6; run++) {
      const rng = testSource(100 + run)
      tour(start({ ...DEFAULT_RULES, house: extreme(high) }, rng, 2 + (run % 3)), 24, rng)
    }
  })

  it('ziet welke kroeg is aangepast', () => {
    const { house } = rulesWith(GAME_IDS, { dealer: { missers: 1 } })
    expect(GAME_IDS.filter((id) => isCustom(house, id))).toEqual(['dealer'])
  })

  it('Kaputt: twee glazen vullen per beurt', () => {
    const rng = testSource(3)
    let state = enter(start(rulesWith(GAME_IDS, { kaputt: { vullingen: 2 } }), rng), 'kaputt', rng)
    const first = currentActor(state)
    let fills = 0
    while (currentActor(state) === first) {
      if (state.games!.kaputt.pending?.kind === 'fill') fills++
      state = timeout(state, rng)
    }
    expect(fills).toBe(2)
  })

  it('Mexxen: aantal worpen, en met tempo bepaalt de eerste het maximum', () => {
    const rng = testSource(3)
    let state = enter(start(rulesWith(GAME_IDS, { mexxen: { worpen: 3, tempo: true } }), rng), 'mexxen', rng)
    expect(state.games!.mexxen.turn!.maxThrows).toBe(3)
    const { turn } = state.games!.mexxen
    // 4 en 3: niets ligt vast, dus de eerste kan na één worp blijven staan.
    const die = (id: 0 | 1, value: 3 | 4) => ({ id, value, onTable: false, vers: null })
    state.games!.mexxen.turn = { ...turn!, dice: [die(0, 4), die(1, 3)], throwsUsed: 1 }
    state = act(state, { t: 'STAND' }, rng)
    expect(state.games!.mexxen.turn!.maxThrows).toBe(1)
    // Alleen de eerste mag stoppen; de rest volgt.
    const second = { t: 'PLAY', playerId: currentActor(state)!, step: state.step, move: { t: 'STAND' } } as const
    state.games!.mexxen.turn!.dice = [die(0, 4), die(1, 3)]
    expect(reduce(state, second, rng).error).toBe('INVALID_MOVE')
  })

  it('Mexxen: 65 omdraaien mag alleen met de huisregel', () => {
    for (const omgekeerdeMex of [true, false]) {
      const rng = testSource(3)
      const state = enter(start(rulesWith(GAME_IDS, { mexxen: { omgekeerdeMex } }), rng), 'mexxen', rng)
      const playerId = currentActor(state)!
      const turn = state.games!.mexxen.turn!
      const free = { onTable: false, vers: null }
      turn.dice = [{ id: 0, value: 6, ...free }, { id: 1, value: 5, ...free }]
      turn.throwsUsed = 1
      const result = reduce(state, { t: 'PLAY', playerId, step: state.step, move: { t: 'TURN65' } }, rng)
      expect(result.error).toBe(omgekeerdeMex ? undefined : 'INVALID_MOVE')
      if (omgekeerdeMex) expect(result.state.games!.mexxen.players.find((p) => p.id === playerId)!.roundScore).toBe(1000)
    }
  })

  it('Mexxen: een dubbele ridder drinkt overal dubbel, en zonder ridder wordt niemand het', () => {
    const rng = testSource(3)
    const state = start(DEFAULT_RULES, rng)
    state.games!.mexxen = { ...state.games!.mexxen, ridderId: 'b', ridderDubbel: true }
    const double = [{ t: 'double' as const, value: 4 as const, byId: 'a' }]
    expect(effectsFor(state, 'vijveren', double)).toMatchObject([{ playerId: 'b', amount: 8, cause: { value: 4 } }])

    let plain = start(rulesWith(['mexxen', 'kaputt'], { mexxen: { ridder: false } }), rng)
    for (let i = 0; i < 40; i++) {
      plain = enter(plain, 'mexxen', rng)
      while (plain.phase === 'playing') plain = timeout(plain, rng)
    }
    expect(plain.games!.mexxen.ridderId).toBeNull()
  })

  it('Kingsen en Paardenrace: slokken per opdracht en per baankaart', () => {
    const rng = testSource(3)
    const rules = rulesWith(GAME_IDS, { kingsen: { slokken: 4 }, paardenrace: { baankaart: 0 } })
    let state = enter(start(rules, rng), 'kingsen', rng)
    const playerId = currentActor(state)!
    state.games!.kingsen.task = { rank: 3, playerId }
    state = act(state, { t: 'DRINK' }, rng)
    expect(state.sips).toMatchObject([{ playerId, amount: 4 }])

    state = enter(start(rules, rng), 'paardenrace', rng)
    while (state.phase === 'playing') state = timeout(state, rng)
    expect(state.games!.paardenrace.side).toHaveLength(1)
    expect(state.sips.filter((s) => s.cause.kind === 'game')).toEqual([])
  })
})
