// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { createGame, reduce } from './reducer'
import { scriptedRollSource } from './rng'
import { scoreRoll } from './score'
import type { Command, DicePair, Die, GameState, Level, RuleConfig } from './types'
import { MAX_PLAYERS } from './validate'

const profile = (n: number) => ({ id: `p${n}`, name: `Speler ${n}`, emoji: '🍺' })
const none = scriptedRollSource([])

function start(levels: Level[] = [0, 0, 0], rules?: RuleConfig): GameState {
  let state = createGame(profile(1), rules)
  for (let n = 2; n <= levels.length; n++) {
    state = reduce(state, { t: 'ADD_PLAYER', profile: profile(n) }, none).state
  }
  state = reduce(state, { t: 'START_GAME' }, none).state
  return { ...state, players: state.players.map((p, i) => ({ ...p, level: levels[i] })) }
}

/** Laat steeds de speler aan zet gooien. */
function play(state: GameState, ...rolls: DicePair[]): GameState {
  const rng = scriptedRollSource(rolls.flat())
  for (let i = 0; i < rolls.length; i++) {
    const result = reduce(state, { t: 'ROLL', playerId: state.turn!.playerId }, rng)
    expect(result.error).toBeUndefined()
    state = result.state
  }
  return state
}

const levels = (s: GameState) => s.players.map((p) => p.level)
const sips = (s: GameState) => s.players.map((p) => p.sipsTotal)

describe('scoreRoll', () => {
  it('volgt de puntentabel voor alle 36 worpen', () => {
    const counts = [0, 0, 0, 0]
    for (let a = 1; a <= 6; a++) {
      for (let b = 1; b <= 6; b++) counts[scoreRoll([a as Die, b as Die])]++
    }
    expect(counts).toEqual([19, 14, 2, 1])
    expect(scoreRoll([5, 5])).toBe(3)
    expect(scoreRoll([4, 6])).toBe(2)
    expect(scoreRoll([5, 2])).toBe(1)
    expect(scoreRoll([2, 3])).toBe(1)
    expect(scoreRoll([1, 4])).toBe(1)
    expect(scoreRoll([1, 2])).toBe(0)
  })
})

describe('beurt', () => {
  it('je gooit door zolang je scoort; een misser geeft de beurt door', () => {
    let state = play(start(), [5, 1])
    expect(state.turn).toEqual({ playerId: 'p1', points: 1 })
    state = play(state, [1, 2])
    expect(state.turn).toEqual({ playerId: 'p2', points: 0 })
  })

  it('losse punten vervallen na je beurt, je waterstelsel blijft', () => {
    const state = play(start([1, 0]), [6, 4], [1, 1], [1, 1])
    expect(state.turn).toEqual({ playerId: 'p1', points: 0 })
    expect(state.round).toBe(2)
    expect(levels(state)).toEqual([1, 0])
  })

  it('punten boven de drie tellen door binnen de beurt', () => {
    const state = play(start(), [6, 4], [4, 6])
    expect(levels(state)).toEqual([1, 0, 0])
    expect(state.turn).toEqual({ playerId: 'p1', points: 1 })
  })

  it('je kunt meerdere stelsels stijgen in één beurt', () => {
    expect(levels(play(start(), [5, 5], [5, 5]))).toEqual([2, 0, 0])
  })
})

describe('drinken en verplaatsen', () => {
  it('het voorbeeld uit de regels: dubbel 5 kost de vijver 3 slokken en de plek', () => {
    const state = play(start([0, 1, 0]), [5, 5])
    expect(sips(state)).toEqual([0, 3, 0])
    expect(levels(state)).toEqual([1, 0, 0])
    expect(state.lastOutcome).toEqual({
      playerId: 'p1',
      dice: [5, 5],
      points: 3,
      drinks: [{ playerId: 'p2', sips: 3 }],
      movedTo: 1,
      oustedId: 'p2',
    })
  })

  it('slokken = punten maal het nummer van je stelsel', () => {
    expect(sips(play(start([0, 1, 2, 3, 4, 5]), [6, 4]))).toEqual([0, 2, 4, 6, 8, 10])
  })

  it('op de kant drink je niet, en een misser kost niemand iets', () => {
    expect(sips(play(start(), [5, 1]))).toEqual([0, 0, 0])
    expect(sips(play(start([1, 2, 3]), [1, 1]))).toEqual([0, 0, 0])
  })

  it('de gooier drinkt mee, tenzij de huisregel uit staat', () => {
    expect(sips(play(start([2, 1]), [5, 1]))).toEqual([2, 1])
    expect(sips(play(start([2, 1], { zelfMeedrinken: false }), [5, 1]))).toEqual([0, 1])
  })

  it('uit de oceaan klimmen brengt je terug op de kant zonder iemand te verdringen', () => {
    const state = play(start([5, 1]), [5, 5])
    expect(levels(state)).toEqual([0, 1])
    expect(state.players[0].laps).toBe(1)
    expect(state.lastOutcome).toMatchObject({ movedTo: 0, oustedId: null })
  })

  it('er zit nooit meer dan één speler in een stelsel', () => {
    const rolls: DicePair[] = []
    for (let i = 0; i < 400; i++) rolls.push([((i * 7) % 6) + 1, ((i * i) % 6) + 1] as DicePair, [5, 5])
    let state = start([0, 0, 0, 0])
    for (const dice of rolls) {
      state = play(state, dice)
      const water = levels(state).filter((l) => l > 0)
      expect(new Set(water).size).toBe(water.length)
    }
  })

  it('een speler zonder verbinding krijgt geen slokken', () => {
    const offline = reduce(start([0, 3]), { t: 'SET_CONNECTED', playerId: 'p2', connected: false }, none)
    expect(sips(play(offline.state, [5, 1]))).toEqual([0, 0])
  })
})

describe('validatie en einde', () => {
  const errorOf = (state: GameState, cmd: Command) => reduce(state, cmd, none).error

  it('bewaakt beurt, lobby en spelersaantal', () => {
    expect(errorOf(start(), { t: 'ROLL', playerId: 'p2' })).toBe('NOT_YOUR_TURN')
    const lobby = createGame(profile(1))
    expect(errorOf(lobby, { t: 'START_GAME' })).toBe('NOT_ENOUGH_PLAYERS')
    expect(errorOf(lobby, { t: 'ROLL', playerId: 'p1' })).toBe('WRONG_PHASE')
    expect(errorOf(lobby, { t: 'SET_RULES', rules: { zelfMeedrinken: 1 } as never })).toBe('INVALID_RULES')
    let full = lobby
    for (let n = 2; n <= MAX_PLAYERS; n++) {
      full = reduce(full, { t: 'ADD_PLAYER', profile: profile(n) }, none).state
    }
    expect(errorOf(full, { t: 'ADD_PLAYER', profile: profile(99) })).toBe('GAME_FULL')
  })

  it('overslaan slaat ook weggevallen spelers over', () => {
    let state = reduce(start(), { t: 'SET_CONNECTED', playerId: 'p2', connected: false }, none).state
    state = reduce(state, { t: 'FORFEIT_TURN' }, none).state
    expect(state.turn).toEqual({ playerId: 'p3', points: 0 })
  })

  it('END_GAME bewaart de scores', () => {
    const state = reduce(play(start([0, 2]), [5, 1]), { t: 'END_GAME' }, none).state
    expect(state).toMatchObject({ phase: 'ended', turn: null })
    expect(sips(state)).toEqual([0, 2])
  })
})
