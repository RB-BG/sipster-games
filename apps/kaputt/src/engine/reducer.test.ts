// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { createGame, reduce } from './reducer'
import { cryptoRollSource, scriptedRollSource, type RollSource } from './rng'
import type { Command, Die, ErrorCode, GameState, RuleConfig } from './types'
import { MAX_PLAYERS } from './validate'

const profile = (n: number) => ({ id: `p${n}`, name: `Speler ${n}`, emoji: '🍺' })

function start(players = 3, rules?: RuleConfig): GameState {
  const rng = scriptedRollSource([])
  let state = createGame(profile(1), rules)
  for (let n = 2; n <= players; n++) {
    state = reduce(state, { t: 'ADD_PLAYER', profile: profile(n) }, rng).state
  }
  return reduce(state, { t: 'START_GAME' }, rng).state
}

function ok(state: GameState, cmd: Command, rng: RollSource): GameState {
  const result = reduce(state, cmd, rng)
  expect(result.error).toBeUndefined()
  return result.state
}

/** Speelt worpen af namens wie aan de beurt is: vullen met `amount`, of leegdrinken. */
function play(state: GameState, dice: Die[], amount = 3): GameState {
  const rng = scriptedRollSource(dice)
  for (let i = 0; i < dice.length; i++) {
    const playerId = state.turn!.playerId
    state = ok(state, { t: 'ROLL', playerId }, rng)
    state = ok(
      state,
      state.pending!.kind === 'fill'
        ? { t: 'FILL_GLASS', playerId, amount }
        : { t: 'DRINK_GLASS', playerId },
      rng,
    )
  }
  return state
}

function errorOf(state: GameState, cmd: Command): ErrorCode | undefined {
  const result = reduce(state, cmd, scriptedRollSource([1]))
  if (result.error) expect(result.state).toBe(state)
  return result.error
}

describe('beurtverloop', () => {
  it('start met zes lege glazen en de eerste speler aan zet', () => {
    const state = start()
    expect(state.glasses).toEqual([0, 0, 0, 0, 0, 0])
    expect(state.turn).toEqual({ playerId: 'p1', fills: 0 })
  })

  it('volgt het voorbeeld uit de regels: 2 en 4, dan 3 en 6', () => {
    let state = play(start(), [2, 4])
    expect(state.glasses).toEqual([0, 3, 0, 3, 0, 0])
    expect(state.turn).toEqual({ playerId: 'p2', fills: 0 })

    state = play(state, [3, 6])
    expect(state.glasses).toEqual([0, 3, 3, 3, 0, 3])
    expect(state.turn?.playerId).toBe('p3')
  })

  it('een leeg glas wordt gevuld met het gekozen aantal slokken', () => {
    const state = play(start(), [5], 4)
    expect(state.glasses[4]).toBe(4)
    expect(state.turn).toEqual({ playerId: 'p1', fills: 1 })
  })

  it('een vol glas drink je leeg; dat telt niet als vulling en je gooit door', () => {
    const state = play(play(start(), [2, 4], 5), [2])
    expect(state.glasses).toEqual([0, 0, 0, 5, 0, 0])
    expect(state.turn).toEqual({ playerId: 'p2', fills: 0 })
    expect(state.players[1]).toMatchObject({ sipsTotal: 5, glassesDrunk: 1 })
  })

  it('je eigen net gevulde glas kun je dezelfde beurt weer leegdrinken', () => {
    const state = play(start(), [1, 1])
    expect(state.glasses[0]).toBe(0)
    expect(state.turn).toEqual({ playerId: 'p1', fills: 1 })
    expect(state.players[0].sipsTotal).toBe(3)
  })

  it('met een volle tafel blijf je drinken tot je twee glazen vult', () => {
    let state = play(start(), [1, 2, 3, 4, 5, 6])
    expect(state.glasses.every((sips) => sips > 0)).toBe(true)
    expect(state).toMatchObject({ round: 2, turn: { playerId: 'p1' } })
    state = play(state, [6, 5, 4, 4, 6])
    expect(state.turn?.playerId).toBe('p2')
    expect(state.players[0]).toMatchObject({ sipsTotal: 9, glassesDrunk: 3 })
  })

  it('de huisregel vullingenPerBeurt bepaalt het einde van de beurt', () => {
    const state = play(start(2, { vullingenPerBeurt: 1, maxSlokken: 5 }), [1])
    expect(state.turn?.playerId).toBe('p2')
  })

  it('meldt de worp als event met seed', () => {
    const result = reduce(start(), { t: 'ROLL', playerId: 'p1' }, scriptedRollSource([6]))
    expect(result.events).toEqual([{ t: 'DIE_ROLLED', value: 6, animSeed: 1 }])
    expect(result.state.pending).toEqual({ kind: 'fill', playerId: 'p1', die: 6 })
  })
})

describe('validatie', () => {
  const rolled = () => reduce(start(), { t: 'ROLL', playerId: 'p1' }, scriptedRollSource([1])).state

  it('alleen de actieve speler gooit, en pas na het afhandelen van de worp', () => {
    expect(errorOf(start(), { t: 'ROLL', playerId: 'p2' })).toBe('NOT_YOUR_TURN')
    expect(errorOf(rolled(), { t: 'ROLL', playerId: 'p1' })).toBe('PENDING_INPUT')
  })

  it('weigert vullen met een ongeldig aantal of door een ander', () => {
    for (const amount of [0, -1, 6, 1.5, NaN]) {
      expect(errorOf(rolled(), { t: 'FILL_GLASS', playerId: 'p1', amount })).toBe('INVALID_AMOUNT')
    }
    expect(errorOf(rolled(), { t: 'FILL_GLASS', playerId: 'p2', amount: 2 })).toBe('NOT_YOUR_TURN')
  })

  it('vullen en drinken zijn niet verwisselbaar', () => {
    expect(errorOf(rolled(), { t: 'DRINK_GLASS', playerId: 'p1' })).toBe('NOT_PENDING')
    const full = play(start(), [1])
    const again = reduce(full, { t: 'ROLL', playerId: 'p1' }, scriptedRollSource([1])).state
    expect(errorOf(again, { t: 'FILL_GLASS', playerId: 'p1', amount: 2 })).toBe('NOT_PENDING')
  })

  it('bewaakt lobby, spelersaantal en regels', () => {
    const lobby = createGame(profile(1))
    expect(errorOf(lobby, { t: 'START_GAME' })).toBe('NOT_ENOUGH_PLAYERS')
    expect(errorOf(lobby, { t: 'ADD_PLAYER', profile: profile(1) })).toBe('ALREADY_JOINED')
    expect(errorOf(lobby, { t: 'SET_RULES', rules: { vullingenPerBeurt: 0, maxSlokken: 5 } })).toBe(
      'INVALID_RULES',
    )
    expect(errorOf(lobby, { t: 'END_GAME' })).toBe('WRONG_PHASE')
    expect(errorOf(start(), { t: 'ADD_PLAYER', profile: profile(9) })).toBe('WRONG_PHASE')

    let full = lobby
    for (let n = 2; n <= MAX_PLAYERS; n++) {
      full = ok(full, { t: 'ADD_PLAYER', profile: profile(n) }, scriptedRollSource([]))
    }
    expect(errorOf(full, { t: 'ADD_PLAYER', profile: profile(99) })).toBe('GAME_FULL')
  })
})

describe('overslaan en einde', () => {
  const rng = scriptedRollSource([])

  it('overslaan laat een nog te drinken glas vol staan', () => {
    let state = play(start(), [2, 4])
    state = ok(state, { t: 'ROLL', playerId: 'p2' }, scriptedRollSource([4]))
    state = ok(state, { t: 'FORFEIT_TURN' }, rng)
    expect(state).toMatchObject({ pending: null, turn: { playerId: 'p3', fills: 0 } })
    expect(state.glasses[3]).toBe(3)
  })

  it('slaat weggevallen spelers over', () => {
    const state = ok(start(), { t: 'SET_CONNECTED', playerId: 'p2', connected: false }, rng)
    expect(play(state, [1, 2]).turn?.playerId).toBe('p3')
  })

  it('END_GAME sluit af met behoud van de scores', () => {
    const state = ok(play(start(), [1, 1]), { t: 'END_GAME' }, rng)
    expect(state).toMatchObject({ phase: 'ended', turn: null, pending: null })
    expect(state.players[0].sipsTotal).toBe(3)
  })
})

describe('worp-bron', () => {
  it('levert alle zes de waarden en niets daarbuiten', () => {
    const rng = cryptoRollSource()
    const seen = new Set(Array.from({ length: 600 }, () => rng.roll()))
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6])
  })
})
