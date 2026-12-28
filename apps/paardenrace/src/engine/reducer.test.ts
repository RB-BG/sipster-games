// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { card, cryptoDeckSource, scriptedDeck } from './deck'
import { createGame, reduce } from './reducer'
import type { Card, Command, GameState, Rank, Suit } from './types'

const A = { id: 'a', name: 'A', emoji: '🐴' }
const B = { id: 'b', name: 'B', emoji: '🍺' }

const S: Record<string, Suit> = { h: 'hearts', d: 'diamonds', c: 'clubs', s: 'spades' }
/** 'hhd' -> drie kaarten; de rang doet er in dit spel niet toe. */
const cards = (suits: string): Card[] => [...suits].map((s, i) => card((2 + (i % 12)) as Rank, S[s]))

function game(side: string, draw: string) {
  const rng = scriptedDeck([...cards(side), ...cards(draw)])
  let state = createGame(A)
  const run = (cmd: Command) => {
    const result = reduce(state, cmd, rng)
    state = result.state
    return result
  }
  const flips = (n: number) => {
    for (let i = 0; i < n; i++) expect(run({ t: 'FLIP_CARD' }).error).toBeUndefined()
  }
  run({ t: 'ADD_PLAYER', profile: B })
  run({ t: 'START_GAME' })
  return { run, flips, get s(): GameState { return state } }
}

const bet = (playerId: string, suit: string, sips: number): Command => ({
  t: 'PLACE_BET', playerId, suit: S[suit], sips,
})
const dbl = (playerId: string, double: boolean): Command => ({ t: 'CHOOSE_DOUBLE', playerId, double })

function started(side = 'sssssss', draw = 'hhhhhhhh') {
  const g = game(side, draw)
  g.run(bet('a', 'h', 3))
  g.run(bet('b', 'd', 2))
  return g
}

describe('inzetten', () => {
  it('de race begint pas als iedereen heeft ingezet', () => {
    const g = game('sssssss', 'hhhh')
    expect(g.s.phase).toBe('betting')
    expect(g.run({ t: 'FLIP_CARD' }).error).toBe('WRONG_PHASE')
    g.run(bet('a', 'h', 3))
    expect(g.s.phase).toBe('betting')
    g.run(bet('b', 'h', 2)) // zelfde paard mag
    expect(g.s.phase).toBe('racing')
  })

  it('een inzet staat vast en blijft binnen 1 t/m maxInzet', () => {
    const g = game('sssssss', 'hhhh')
    expect(g.run(bet('a', 'h', 0)).error).toBe('INVALID_BET')
    expect(g.run(bet('a', 'h', 6)).error).toBe('INVALID_BET')
    expect(g.run({ t: 'PLACE_BET', playerId: 'a', suit: 'pik' as Suit, sips: 1 }).error).toBe('INVALID_BET')
    g.run(bet('a', 'h', 5))
    expect(g.run(bet('a', 'd', 1)).error).toBe('ALREADY_CHOSEN')
  })

  it('azen zijn de paarden en zitten niet in de stapel', () => {
    let s = createGame(A)
    s = reduce(s, { t: 'ADD_PLAYER', profile: B }, cryptoDeckSource()).state
    s = reduce(s, { t: 'START_GAME' }, cryptoDeckSource()).state
    expect(s.deck).toHaveLength(48)
    expect(s.deck.some((c) => c.rank === 14)).toBe(false)
  })
})

describe('de race', () => {
  it('een kaart zet het paard van die kleur één vak vooruit', () => {
    const g = started('sssssss', 'hdh')
    g.flips(3)
    expect(g.s.horses).toEqual({ hearts: 2, diamonds: 1, clubs: 0, spades: 0 })
  })

  it('zijn alle paarden een vak voorbij, dan gaat de baankaart om en één paard terug', () => {
    const g = started('dssssss', 'hdcshdcs')
    g.flips(3)
    expect(g.s.sideDue).toBe(false)
    g.flips(1)
    expect(g.s.sideDue).toBe(true)
    expect(g.s.side).toHaveLength(0)

    g.flips(1) // baankaart 1: ruiten terug naar 0
    expect(g.s.side).toHaveLength(1)
    expect(g.s.lastMove).toEqual({ suit: 'diamonds', delta: -1 })
    expect(g.s.horses).toEqual({ hearts: 1, diamonds: 0, clubs: 1, spades: 1 })

    g.flips(2) // ruiten weer op 1: baankaart 1 is al om, dus niets
    expect(g.s.horses.diamonds).toBe(1)
    expect(g.s.sideDue).toBe(false)
  })
})

describe('halverwege', () => {
  it('stopt één keer bij vak 4 en gaat verder als iedereen koos', () => {
    const g = started('sssssss', 'hhhhddddh')
    g.flips(4)
    expect(g.s.phase).toBe('halfway')
    expect(g.run({ t: 'FLIP_CARD' }).error).toBe('WRONG_PHASE')
    g.run(dbl('a', true))
    expect(g.run(dbl('a', false)).error).toBe('ALREADY_CHOSEN')
    expect(g.s.phase).toBe('halfway')
    g.run(dbl('b', false))
    expect(g.s.phase).toBe('racing')

    g.flips(4) // ruiten haalt ook vak 4: geen tweede keuze
    expect(g.s.horses.diamonds).toBe(4)
    expect(g.s.phase).toBe('racing')
  })
})

describe('uitslag', () => {
  function finish(doubleA: boolean, doubleB: boolean) {
    const g = started()
    g.flips(4)
    g.run(dbl('a', doubleA))
    g.run(dbl('b', doubleB))
    g.flips(4)
    expect(g.s).toMatchObject({ phase: 'payout', winner: 'hearts' })
    return g
  }

  it('zonder verdubbelen: winnaar deelt 2x de inzet, verliezer drinkt de inzet', () => {
    const g = finish(false, false)
    expect(g.s.players[0].toGive).toBe(6)
    expect(g.s.players[1].sipsTotal).toBe(2)
  })

  it('verdubbeld telt twee keer zo zwaar, bij winst en bij verlies', () => {
    const g = finish(true, true)
    expect(g.s.players[0].toGive).toBe(12)
    expect(g.s.players[1].sipsTotal).toBe(4)
  })

  it('uitdelen kan in delen, niet aan jezelf en niet te veel', () => {
    const g = finish(false, false)
    const give = (targetPlayerId: string, amount: number) =>
      g.run({ t: 'GIVE_SIPS', playerId: 'a', targetPlayerId, amount })
    expect(give('a', 1).error).toBe('INVALID_TARGET')
    expect(give('b', 7).error).toBe('INVALID_AMOUNT')
    expect(give('b', -1).error).toBe('INVALID_AMOUNT')
    give('b', 2)
    expect(g.run({ t: 'NEXT_RACE' }).error).toBe('PENDING_INPUT')
    give('b', 4)
    expect(g.s.players[1].sipsTotal).toBe(8)
    expect(give('b', 1).error).toBe('NOT_PENDING')
  })

  it('een nieuwe race wist de inzetten maar houdt de totalen', () => {
    const g = finish(false, false)
    g.run({ t: 'GIVE_SIPS', playerId: 'a', targetPlayerId: 'b', amount: 6 })
    g.run({ t: 'NEXT_RACE' })
    expect(g.s).toMatchObject({ phase: 'betting', race: 2, winner: null, halfwayDone: false, side: [] })
    expect(g.s.horses.hearts).toBe(0)
    expect(g.s.players[1]).toMatchObject({ bet: null, raceSips: 0, sipsTotal: 8 })
  })
})

describe('weggevallen spelers', () => {
  it('overslaan bij het inzetten: de race gaat door zonder die speler', () => {
    const g = game('sssssss', 'hhhhhhhh')
    g.run({ t: 'SKIP_WAITING' })
    expect(g.s.phase).toBe('betting') // de host (A) slaat zichzelf nooit over
    g.run(bet('a', 'h', 1))
    expect(g.s.phase).toBe('racing')
    expect(g.run({ t: 'SKIP_WAITING' }).error).toBe('NOT_PENDING')
    g.flips(4)
    g.run(dbl('a', false)) // B hoeft niet te kiezen
    expect(g.s.phase).toBe('racing')
    g.flips(4)
    expect(g.s.players[1].sipsTotal).toBe(0)
  })

  it('overslaan halverwege laat de inzet staan', () => {
    const g = started()
    g.flips(4)
    g.run(dbl('a', false))
    g.run({ t: 'SKIP_WAITING' })
    expect(g.s.phase).toBe('racing')
    expect(g.s.players[1].bet?.doubled).toBe(false)
  })

  it('overslaan bij het uitdelen laat de rest vervallen', () => {
    const g = game('sssssss', 'dddddddd')
    g.run(bet('a', 'h', 3))
    g.run(bet('b', 'd', 2))
    g.flips(4)
    g.run(dbl('a', false))
    g.run(dbl('b', false))
    g.flips(4)
    expect(g.run({ t: 'NEXT_RACE' }).error).toBe('PENDING_INPUT')
    g.run({ t: 'SKIP_WAITING' })
    expect(g.s.players[1].toGive).toBe(0)
    expect(g.run({ t: 'NEXT_RACE' }).error).toBeUndefined()
  })

  it('een weggevallen winnaar houdt de volgende race niet tegen', () => {
    const g = started()
    g.flips(4)
    g.run(dbl('a', false))
    g.run(dbl('b', false))
    g.flips(4)
    g.run({ t: 'SET_CONNECTED', playerId: 'a', connected: false })
    expect(g.run({ t: 'NEXT_RACE' }).error).toBeUndefined()
  })
})

describe('willekeurige races', () => {
  it('eindigen altijd met een winnaar, met geldige posities', () => {
    const rng = cryptoDeckSource()
    for (let i = 0; i < 300; i++) {
      let s = createGame(A)
      const run = (cmd: Command) => {
        const r = reduce(s, cmd, rng)
        expect(r.error).toBeUndefined()
        s = r.state
      }
      run({ t: 'ADD_PLAYER', profile: B })
      run({ t: 'START_GAME' })
      run(bet('a', 'h', 1))
      run(bet('b', 's', 1))
      while (s.phase !== 'payout') {
        if (s.phase === 'halfway') {
          run(dbl('a', true))
          run(dbl('b', false))
        }
        run({ t: 'FLIP_CARD' })
        expect(Math.min(...Object.values(s.horses))).toBeGreaterThanOrEqual(0)
      }
      expect(s.horses[s.winner!]).toBe(8)
      expect(s.halfwayDone).toBe(true)
    }
  })
})
