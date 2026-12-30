// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { createRun, currentActor, reduce } from './reducer'
import type { RunSource } from './rng'
import { testSource } from './testRng'
import { DEFAULT_RULES, type Card, type Command, type Die, type GameId, type Move, type Rank, type RunState } from './types'

/** De regels van de losse spellen, zoals ze in hun eigen docs staan, gespeeld binnen de tocht. */

const P = ['a', 'b', 'c'].map((id) => ({ id, name: id.toUpperCase(), emoji: '🍺' }))

function ok(state: RunState, cmd: Command, rng: RunSource): RunState {
  const result = reduce(state, cmd, rng)
  if (result.error) throw new Error(`${cmd.t}: ${result.error}`)
  return result.state
}

/** Drie spelers, a begint; `prepare` zet de stand klaar vóór ze binnenlopen. */
function enter(game: GameId, rng: RunSource, prepare: (state: RunState) => void = () => {}): RunState {
  let state = createRun(P[0], DEFAULT_RULES)
  for (const profile of P.slice(1)) state = ok(state, { t: 'ADD_PLAYER', profile }, rng)
  state = ok(state, { t: 'START_GAME', hotseat: false }, rng)
  state = { ...state, phase: 'intro', current: game, round: 1 }
  prepare(state)
  return ok(state, { t: 'TIMEOUT', step: state.step }, rng)
}

const act = (state: RunState, move: Move, rng: RunSource) =>
  ok(state, { t: 'PLAY', playerId: currentActor(state)!, step: state.step, move }, rng)

const rolls = (state: RunState, n: number, rng: RunSource) => {
  for (let i = 0; i < n; i++) state = act(state, { t: 'ROLL' }, rng)
  return state
}

/** Alleen wat het spel zelf uitdeelt, dus zonder doorsijpelen. */
const gameSips = (state: RunState) =>
  state.sips.filter((s) => s.cause.kind === 'game').map((s) => [s.playerId, s.amount + s.lost])

const dice = (...values: number[]) => testSource(1, values as Die[])
const card = (rank: number, suit: Card['suit'] = 'hearts'): Card => ({ rank: rank as Rank, suit })

describe('Mexxen', () => {
  it('mex beëindigt de beurt en verdubbelt de slokken van de laagste', () => {
    const rng = dice(2, 1, 6, 4, 6, 5, 4, 3, 5, 3)
    const state = rolls(enter('mexxen', rng), 5, rng)
    expect(state.phase).toBe('settle')
    expect(gameSips(state)).toEqual([['c', 4]])
  })

  it('32 beëindigt de beurt en is het laagst', () => {
    const rng = dice(3, 2, 6, 4, 4, 1, 3, 6, 5, 6, 5)
    const state = rolls(enter('mexxen', rng), 1, rng)
    expect(currentActor(state)).toBe('b')
    expect(state.games!.mexxen.players[0].roundScore).toBe(32)
  })

  it('31 deelt slokken uit, telt niet als worp en laat de 1 liggen', () => {
    const rng = dice(3, 1, 6)
    let state = rolls(enter('mexxen', rng), 1, rng)
    state = act(state, { t: 'GIVE', targetId: 'b' }, rng)
    expect(gameSips(state)).toEqual([['b', 2]])
    state = rolls(state, 1, rng)
    expect(state.games!.mexxen.turn).toMatchObject({ playerId: 'a', throwsUsed: 1 })
    expect(state.games!.mexxen.turn!.dice!.map((d) => d.value)).toEqual([6, 1])
  })
})

it('Kaputt Machen: een vol glas drink je leeg en telt niet als vulling', () => {
  const rng = dice(2, 4)
  let state = enter('kaputt', rng, (s) => (s.games!.kaputt.glasses = [0, 4, 0, 0, 0, 0]))
  state = act(rolls(state, 1, rng), { t: 'DRINK' }, rng)
  expect(gameSips(state)).toEqual([['a', 4]])
  expect(currentActor(state)).toBe('a')
  state = act(rolls(state, 1, rng), { t: 'FILL', amount: 3 }, rng)
  expect(state.games!.kaputt.glasses).toEqual([0, 0, 0, 3, 0, 0])
  expect(currentActor(state)).toBe('b')
})

describe('Vijveren', () => {
  it.each([
    [[5, 5], 3],
    [[6, 4], 2],
    [[5, 2], 1],
    [[3, 2], 1],
    [[4, 1], 1],
    [[6, 6], 0],
  ])('%j is %i punten', (values, points) => {
    const rng = dice(...values)
    expect(rolls(enter('vijveren', rng), 1, rng).games!.vijveren.lastOutcome!.points).toBe(points)
  })

  it('eerst drinken, dan verplaatsen: wie er zat gaat naar de kant, en de gooier gaat door', () => {
    const rng = dice(5, 5)
    const state = rolls(
      enter('vijveren', rng, (s) => {
        s.games!.vijveren.players[0].level = 1
        s.games!.vijveren.players[1].level = 2
      }),
      1,
      rng,
    )
    expect(gameSips(state)).toEqual([['a', 3], ['b', 6]])
    expect(state.games!.vijveren.players.map((p) => p.level)).toEqual([2, 0, 0])
    expect(currentActor(state)).toBe('a')
  })
})

describe('Fuck the Dealer', () => {
  // a deelt, b raadt als eerste.
  const deal = (rng: RunSource, rank: number, misses = 0) =>
    enter('dealer', rng, (s) => {
      s.games!.dealer.deck[0] = card(rank)
      s.games!.dealer.missStreak = misses
    })

  it('in één keer goed en in twee keer goed drinkt de deler, twee keer mis het verschil', () => {
    const rng = testSource(1)
    const state = deal(rng, 11)
    expect(currentActor(state)).toBe('b')
    expect(gameSips(act(state, { t: 'GUESS', rank: 11 }, rng))).toEqual([['a', 6]])
    const hinted = act(state, { t: 'GUESS', rank: 7 }, rng)
    expect(hinted.games!.dealer.hint).toMatchObject({ direction: 'higher' })
    expect(gameSips(act(hinted, { t: 'GUESS', rank: 11 }, rng))).toEqual([['a', 3]])
    expect(gameSips(act(hinted, { t: 'GUESS', rank: 9 }, rng))).toEqual([['b', 2]])
  })

  it('de derde misser op rij maakt de speler links van de deler de nieuwe deler', () => {
    const rng = testSource(1)
    const state = act(act(deal(rng, 11, 2), { t: 'GUESS', rank: 7 }, rng), { t: 'GUESS', rank: 9 }, rng)
    expect(state.games!.dealer).toMatchObject({ dealerId: 'b', missStreak: 0 })
  })
})

describe('Bussen', () => {
  const question = (rng: RunSource, index: number, hand: Card[], next: Card) =>
    enter('bussen', rng, (s) => {
      const { bussen } = s.games!
      bussen.turn!.questionIndex = index as 0
      for (const p of bussen.players) p.hand = [...hand]
      bussen.deck[bussen.drawIndex] = next
    })

  it.each([
    ['gelijk is fout bij hoger', 1, [card(7)], card(7, 'clubs'), 'hoger', 2],
    ['gelijk is fout bij lager', 1, [card(7)], card(7, 'clubs'), 'lager', 2],
    ['gelijk bij binnen is dubbel', 2, [card(4), card(9)], card(9, 'clubs'), 'binnen', 6],
    ['gelijk bij buiten is dubbel', 2, [card(4), card(9)], card(4, 'clubs'), 'buiten', 6],
    ['soort niet in de hand', 3, [card(4), card(9), card(2)], card(5, 'clubs'), 'heb', 4],
  ] as const)('%s', (_, index, hand, next, choice, sips) => {
    const rng = testSource(1)
    expect(gameSips(act(question(rng, index, [...hand], next), { t: 'ANSWER', choice }, rng))).toEqual([['a', sips]])
  })
})
