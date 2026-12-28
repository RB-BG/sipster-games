// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { card, cryptoDeckSource, RANKS, scriptedDeck } from './deck'
import { createGame, reduce, viewFor } from './reducer'
import { DEFAULT_RULES, type Command, type GameState, type Rank } from './types'
import { fitsHint } from './validate'

const profile = (id: string) => ({ id, name: id.toUpperCase(), emoji: '🃏' })

/** Spelers a (deler), b, c, ... met een stapel van deze waarden. */
function game(ranks: Rank[], ids = ['a', 'b', 'c', 'd'], rules = DEFAULT_RULES) {
  const rng = scriptedDeck(ranks.map((r) => card(r, 'hearts')))
  let state = createGame(profile(ids[0]), rules)
  const run = (cmd: Command) => {
    const result = reduce(state, cmd, rng)
    state = result.state
    return result
  }
  for (const id of ids.slice(1)) run({ t: 'ADD_PLAYER', profile: profile(id) })
  run({ t: 'START_GAME' })
  return {
    run,
    get s(): GameState { return state },
    guess: (rank: Rank) =>
      run({ t: 'GUESS', playerId: state.guesserId!, rank, turn: state.table.length }),
    sips: (id: string) => state.players.find((p) => p.id === id)!.sipsTotal,
  }
}

describe('een beurt', () => {
  it('de speler links van de deler begint', () => {
    expect(game([5, 6]).s).toMatchObject({ phase: 'guessing', dealerId: 'a', guesserId: 'b' })
  })

  it('in één keer goed: de deler drinkt 10', () => {
    const g = game([9, 6])
    expect(g.guess(9).events[0]).toMatchObject({ t: 'CARD_FLIPPED' })
    expect(g.sips('a')).toBe(10)
    expect(g.s).toMatchObject({ guesserId: 'c', hint: null, lastResult: { outcome: 'first' } })
    expect(g.s.table).toHaveLength(1)
  })

  it('eerste gok fout: een hint, nog geen kaart en geen slokken', () => {
    const g = game([9, 6])
    expect(g.guess(4).events).toEqual([])
    expect(g.s).toMatchObject({ guesserId: 'b', hint: { guess: 4, direction: 'higher' } })
    expect(g.s.table).toHaveLength(0)
    const h = game([9, 6])
    h.guess(14)
    expect(h.s.hint?.direction).toBe('lower')
  })

  it('tweede gok goed: de deler drinkt 5', () => {
    const g = game([9, 6])
    g.guess(4)
    g.guess(9)
    expect(g.sips('a')).toBe(5)
    expect(g.sips('b')).toBe(0)
  })

  it('tweede gok fout: de speler drinkt het verschil met de tweede gok', () => {
    const g = game([11, 6])
    g.guess(4)
    g.guess(9)
    expect(g.sips('b')).toBe(2)
    expect(g.sips('a')).toBe(0)
    expect(g.s.lastResult).toMatchObject({ outcome: 'miss', drinkerId: 'b', sips: 2 })
  })

  it('de tweede gok moet de hint volgen', () => {
    const g = game([9, 6])
    g.guess(4)
    expect(g.guess(4).error).toBe('INVALID_GUESS')
    expect(g.guess(3).error).toBe('INVALID_GUESS')
    expect(g.guess(99 as Rank).error).toBe('INVALID_GUESS')
  })

  it('een late of dubbele tik telt niet als gok op de volgende kaart', () => {
    const g = game([9, 9, 9], ['a', 'b']) // twee spelers: b blijft aan de beurt
    g.guess(9)
    expect(g.s.guesserId).toBe('b')
    expect(g.run({ t: 'GUESS', playerId: 'b', rank: 9, turn: 0 }).error).toBe('STALE_GUESS')
    expect(g.run({ t: 'GUESS', playerId: 'a', rank: 9, turn: 1 }).error).toBe('NOT_YOUR_TURN')
  })
})

describe('de deler wisselt', () => {
  const miss = (g: ReturnType<typeof game>) => {
    g.guess(2)
    g.guess(3)
  }

  it('na 3 missers op rij; daarna raadt de speler links van de nieuwe deler', () => {
    const g = game([9, 9, 9, 9])
    miss(g)
    miss(g)
    expect(g.s).toMatchObject({ dealerId: 'a', missStreak: 2 })
    miss(g)
    expect(g.s).toMatchObject({ dealerId: 'b', guesserId: 'c', missStreak: 0 })
    expect(g.s.lastResult?.newDealerId).toBe('b')
  })

  it('een goede gok zet de teller terug', () => {
    const g = game([9, 9, 9, 9, 9])
    miss(g)
    miss(g)
    g.guess(9)
    expect(g.s).toMatchObject({ dealerId: 'a', missStreak: 0, guesserId: 'b' }) // d -> (a deelt) -> b
    miss(g)
    expect(g.s.dealerId).toBe('a')
  })

  it('een weggevallen speler wordt geen rader en geen deler', () => {
    const g = game([9, 9, 9, 9])
    g.run({ t: 'SET_CONNECTED', playerId: 'c', connected: false })
    miss(g)
    expect(g.s.guesserId).toBe('d')
    g.run({ t: 'SET_CONNECTED', playerId: 'b', connected: false })
    miss(g)
    miss(g)
    expect(g.s).toMatchObject({ dealerId: 'd', guesserId: 'a' })
  })
})

describe('overslaan', () => {
  it('vóór de hint blijft de kaart liggen', () => {
    const g = game([9, 6])
    g.run({ t: 'SKIP_TURN' })
    expect(g.s.guesserId).toBe('c')
    expect(g.s.deck[0].rank).toBe(9)
  })

  it('na de hint gaat de kaart onder op de stapel', () => {
    const g = game([9, 6, 7])
    g.guess(4)
    g.run({ t: 'SKIP_TURN' })
    expect(g.s).toMatchObject({ guesserId: 'c', hint: null })
    expect(g.s.deck.map((c) => c.rank)).toEqual([6, 7, 9])
  })
})

describe('wat een speler ziet', () => {
  it('alleen de deler ziet de bovenste kaart, niemand de stapel', () => {
    const g = game([9, 6])
    expect(viewFor(g.s, 'a').peek?.rank).toBe(9)
    expect(viewFor(g.s, 'b').peek).toBeNull()
    expect(viewFor(g.s, 'a').deck).toEqual([])
    expect(g.s.deck).toHaveLength(2)
  })

  it('na het einde is er niets meer te zien', () => {
    const g = game([9, 6])
    g.guess(9)
    g.guess(6)
    expect(g.s).toMatchObject({ phase: 'ended', guesserId: null })
    expect(viewFor(g.s, 'a').peek).toBeNull()
  })
})

describe('regels', () => {
  it('eigen slokken en missers gelden; onzin wordt geweigerd', () => {
    const g = game([9, 6, 7], ['a', 'b', 'c'], { eersteGok: 4, tweedeGok: 2, missers: 1 })
    g.guess(9)
    expect(g.sips('a')).toBe(4)
    g.guess(2)
    g.guess(3)
    expect(g.s.dealerId).toBe('b')

    const lobby = createGame(profile('a'))
    const set = (missers: number) =>
      reduce(lobby, { t: 'SET_RULES', rules: { ...DEFAULT_RULES, missers } }, cryptoDeckSource()).error
    expect(set(0)).toBe('INVALID_RULES')
    expect(set(2)).toBeUndefined()
  })
})

describe('willekeurige potjes', () => {
  it('leggen altijd precies 52 kaarten open', () => {
    const rng = cryptoDeckSource()
    for (let i = 0; i < 100; i++) {
      let s = createGame(profile('a'))
      const run = (cmd: Command) => {
        const r = reduce(s, cmd, rng)
        expect(r.error).toBeUndefined()
        s = r.state
      }
      for (const id of ['b', 'c', 'd']) run({ t: 'ADD_PLAYER', profile: profile(id) })
      run({ t: 'START_GAME' })
      while (s.phase === 'guessing') {
        expect(s.guesserId).not.toBe(s.dealerId)
        const options = RANKS.filter((r) => fitsHint(s.hint, r))
        const rank = options[Math.floor(Math.random() * options.length)]
        run({ t: 'GUESS', playerId: s.guesserId!, rank, turn: s.table.length })
      }
      expect(new Set(s.table.map((c) => `${c.suit}${c.rank}`)).size).toBe(52)
    }
  })
})
