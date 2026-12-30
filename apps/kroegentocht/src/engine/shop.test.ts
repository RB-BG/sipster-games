// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { CHARMS, CHARM_IDS } from './charms'
import { bookFollowers, bookSips, effectsFor } from './effects'
import { createRun, currentActor, reduce, viewFor } from './reducer'
import type { RunSource } from './rng'
import { pubsUntilShop, rerollPrice, targetsFor } from './shop'
import { testSource } from './testRng'
import type { CharmId, Command, Die, GameId, Move, RunState, ShopAction } from './types'

const IDS = ['a', 'b', 'c']

function ok(state: RunState, cmd: Command, rng: RunSource): RunState {
  const result = reduce(state, cmd, rng)
  if (result.error) throw new Error(`${cmd.t}: ${result.error}`)
  return result.state
}

function start(rng: RunSource): RunState {
  let state = createRun({ id: 'a', name: 'A', emoji: '🍺' })
  for (const id of IDS.slice(1)) state = ok(state, { t: 'ADD_PLAYER', profile: { id, name: id, emoji: '🍺' } }, rng)
  return { ...ok(state, { t: 'START_GAME', hotseat: false }, rng), round: 1 }
}

/** Een tocht waarin deze spelers deze charms dragen. */
function withCharms(charms: Record<string, CharmId[]>, rng = testSource(1)): RunState {
  const state = start(rng)
  for (const p of state.players) p.charms = charms[p.id] ?? []
  // Zonder statussen, zodat alleen de charm telt.
  state.games!.dealer.dealerId = null
  return state
}

const player = (state: RunState, id: string) => state.players.find((p) => p.id === id)!
/** Na kroeg 3 is de winkel open. */
const SHOP_ROUND = 3
const enter = (state: RunState, game: GameId, rng: RunSource, round = 1) =>
  ok({ ...state, phase: 'intro', current: game, round }, { t: 'TIMEOUT', step: state.step }, rng)
const act = (state: RunState, move: Move, rng: RunSource) =>
  ok(state, { t: 'PLAY', playerId: currentActor(state)!, step: state.step, move }, rng)
function finish(state: RunState, rng: RunSource) {
  while (state.phase === 'playing') state = ok(state, { t: 'TIMEOUT', step: state.step }, rng)
  return state
}
/** Afrekening met een gevulde knip. */
function settled(charms: Record<string, CharmId[]> = {}, coins = 20): { state: RunState; rng: RunSource } {
  const rng = testSource(7)
  const state = finish(enter(withCharms(charms, rng), 'kaputt', rng, SHOP_ROUND), rng)
  for (const p of state.players) p.coins = coins
  return { state, rng }
}
const shopCmd = (state: RunState, playerId: string, action: ShopAction): Command => ({ t: 'SHOP', playerId, step: state.step, action })
const game = { kind: 'game', game: 'kaputt' } as const

describe('munten', () => {
  it('elke geboekte slok is een munt; wat vervalt levert niets op', () => {
    const state = withCharms({})
    bookSips(state, { playerId: 'a', amount: 10, cause: game, byId: null })
    expect(player(state, 'a')).toMatchObject({ sipsTotal: 8, coins: 11, earned: 8 })
  })

  it('rente: 1 per 5 munten, hooguit 2, en niet voor wie weg is', () => {
    const rng = testSource(3)
    let state = enter(withCharms({}, rng), 'dealer', rng, SHOP_ROUND)
    state.players.forEach((p, i) => (p.coins = [4, 7, 100][i]))
    state.players[2].connected = false
    state = finish(state, rng)
    for (const [id, coins, rente] of [['a', 4, 0], ['b', 7, 1], ['c', 100, 0]] as const) {
      const p = player(state, id)
      const bank = Math.min(2, Math.floor((coins + p.sipsTotal) / 5))
      expect(p.coins).toBe(coins + p.sipsTotal + (id === 'c' ? 0 : bank))
      if (p.sipsTotal === 0) expect(p.earned).toBe(rente)
    }
  })

  it('een ingetrokken boete kost de munt weer', () => {
    const { state, rng } = settled()
    state.games!.kingsen.game.activeRules = [{ id: 1, rank: 5, byPlayerId: 'a', text: 'x' }]
    const fine: Command = { t: 'FINE', playerId: 'b', step: state.step }
    const once = ok(state, fine, rng)
    expect(player(once, 'b').coins).toBe(21)
    expect(player(ok(once, fine, rng), 'b').coins).toBe(20)
  })
})

describe('nachtwinkel', () => {
  it('is open na kroeg 3 en 5 van elke straat; anders geen aanbod, rente of verkoop', () => {
    expect([1, 2, 3, 4, 5, 6, 8, 10].map(pubsUntilShop)).toEqual([2, 1, 0, 1, 0, 2, 0, 0])
    const rng = testSource(7)
    let state = withCharms({ a: ['paraplu'] }, rng)
    for (const p of state.players) p.coins = 20
    state = finish(enter(state, 'kaputt', rng, 4), rng)
    for (const p of state.players) {
      expect(p.offer).toEqual([])
      expect(p.coins).toBe(20 + p.sipsTotal)
    }
    expect(reduce(state, shopCmd(state, 'a', { t: 'SELL', charm: 'paraplu' }), rng).error).toBe('WRONG_PHASE')
  })

  it('kopen kost munten en een plek; verkopen levert de helft op', () => {
    const { state, rng } = settled()
    const charm = player(state, 'a').offer[0]
    const bought = ok(state, shopCmd(state, 'a', { t: 'BUY', charm }), rng)
    expect(player(bought, 'a')).toMatchObject({ coins: 20 - CHARMS[charm].price, charms: [charm] })
    expect(player(bought, 'a').offer).not.toContain(charm)
    expect(reduce(bought, shopCmd(bought, 'a', { t: 'BUY', charm }), rng).error).toBe('INVALID_MOVE')
    const sold = ok(bought, shopCmd(bought, 'a', { t: 'SELL', charm }), rng)
    expect(player(sold, 'a')).toMatchObject({ coins: 20 - Math.ceil(CHARMS[charm].price / 2), charms: [] })
  })

  it('weigert zonder geld, zonder plek en buiten de afrekening', () => {
    const { state, rng } = settled({ b: ['fooi', 'bob', 'ketting', 'harnas'] })
    player(state, 'a').coins = 0
    const buy = (id: string) => shopCmd(state, id, { t: 'BUY', charm: player(state, id).offer[0] })
    expect(reduce(state, buy('a'), rng).error).toBe('NO_COINS')
    expect(reduce(state, buy('b'), rng).error).toBe('NO_SLOT')
    const next = ok(state, { t: 'TIMEOUT', step: state.step }, rng)
    expect(reduce(next, shopCmd(next, 'a', { t: 'READY' }), rng).error).toBe('WRONG_PHASE')
  })

  it('verversen wordt duurder, en een dubbele tik betaalt één keer', () => {
    const { state, rng } = settled()
    const cmd = shopCmd(state, 'a', { t: 'REROLL', price: 1 })
    const next = ok(state, cmd, rng)
    expect(player(next, 'a').coins).toBe(19)
    expect(rerollPrice(player(next, 'a'))).toBe(2)
    expect(reduce(next, cmd, rng).error).toBe('STALE_STEP')
  })

  it('biedt drie verschillende charms aan die je nog niet hebt', () => {
    const { state } = settled({ a: ['fooi', 'bob'] })
    const { offer } = player(state, 'a')
    expect(new Set(offer).size).toBe(3)
    expect(offer.some((id) => id === 'fooi' || id === 'bob')).toBe(false)
  })

  it('andermans aanbod en het spiekbriefje blijven geheim', () => {
    const rng = testSource(1)
    const { state } = settled()
    expect(viewFor(state, 'a').players.map((p) => p.offer.length)).toEqual([3, 0, 0])
    const guessing = enter(withCharms({ a: ['spiek'], b: ['spiek'], c: ['spiek'] }, rng), 'dealer', rng)
    const actor = currentActor(guessing)!
    const other = IDS.find((id) => id !== actor)!
    expect(viewFor(guessing, actor).hint).toBe(guessing.games!.dealer.deck[0].rank <= 8 ? 'low' : 'high')
    expect(viewFor(guessing, other).hint).toBeNull()
  })
})

describe('charms: kans', () => {
  it('geladen steen: de beste van twee worpen, alleen de eerste keer', () => {
    // Zonder charm telt de eerste worp (2 is vol), met charm de tweede (3 is leeg).
    const roll = (charms: CharmId[]) => {
      const state = enter(withCharms({ a: charms }), 'kaputt', testSource(1))
      state.games!.kaputt.glasses = [0, 4, 0, 0, 0, 0]
      return act(state, { t: 'ROLL' }, testSource(1, [2, 3] as Die[]))
    }
    expect(roll([]).games!.kaputt.pending).toMatchObject({ kind: 'drink', die: 2 })
    const lucky = roll(['steen'])
    expect(lucky.games!.kaputt.pending).toMatchObject({ kind: 'fill', die: 3 })
    expect(lucky.used).toEqual(['a:steen'])
  })

  it('geladen steen: bij Vijveren telt de worp die je het minst diep het water in duwt', () => {
    // Eerst dubbel 5 (punten), dan 1 en 2 (niets).
    const rng = testSource(1, [5, 5, 1, 2] as Die[])
    const state = act(enter(withCharms({ a: ['steen'] }), 'vijveren', testSource(1)), { t: 'ROLL' }, rng)
    expect(state.games!.vijveren.lastOutcome).toMatchObject({ dice: [1, 2], points: 0 })
  })

  it('geluksvijf: munt voor je eigen 5, en geen water; dat van een ander telt wel', () => {
    const rng = testSource(1, [5] as Die[])
    let state = withCharms({ a: ['vijf'] })
    for (const p of state.games!.vijveren.players) p.level = 2
    state = act(enter(state, 'kaputt', rng), { t: 'ROLL' }, rng)
    expect(state.sips.map((s) => s.playerId)).toEqual(['b', 'c'])
    expect(player(state, 'a').coins).toBe(4)
    expect(effectsFor(state, 'kaputt', [{ t: 'die', value: 5, byId: 'b' }]).map((e) => e.playerId)).toContain('a')
  })

  it('extra tijd: vijf seconden erbij voor wie hem draagt', () => {
    const rng = testSource(1)
    expect(enter(withCharms({ a: ['tijd'] }), 'kaputt', rng).clock?.ms).toBe(15_000)
    expect(enter(withCharms({ b: ['tijd'] }), 'kaputt', rng).clock?.ms).toBe(10_000)
  })
})

describe('charms: bescherming', () => {
  it('bitterbal: de eerste slok per kroeg vervalt, daarna niet meer', () => {
    const state = withCharms({ a: ['bitterbal'] })
    bookSips(state, { playerId: 'a', amount: 3, cause: game, byId: null })
    bookSips(state, { playerId: 'a', amount: 3, cause: game, byId: null })
    expect(state.sips.map((s) => [s.amount, s.saved])).toEqual([[2, 1], [3, 0]])
  })

  it('zwembandje halveert water, harnas begrenst de ridder', () => {
    const state = withCharms({ a: ['zwemband', 'harnas'] })
    bookSips(state, { playerId: 'a', amount: 5, cause: { kind: 'water', level: 5 }, byId: 'b' })
    bookSips(state, { playerId: 'a', amount: 6, cause: { kind: 'ridder', value: 6 }, byId: 'b' })
    expect(state.sips.map((s) => s.amount)).toEqual([2, 2])
  })

  it('paraplu houdt één streek tegen en is dan op', () => {
    const { state, rng } = settled({ a: ['zwaan'], b: ['paraplu'] })
    const next = ok(state, shopCmd(state, 'a', { t: 'USE', charm: 'zwaan', targetId: 'b' }), rng)
    expect(next.hexes).toEqual([])
    expect(next.news).toEqual([{ charm: 'zwaan', byId: 'a', targetId: 'b', blocked: true }])
    expect([player(next, 'a').charms, player(next, 'b').charms]).toEqual([[], []])
  })
})

describe('charms: sabotage', () => {
  it('rondje: het slachtoffer drinkt jouw slokken van het spel, niet die van het doorsijpelen', () => {
    const state = withCharms({})
    state.hexes = [{ kind: 'rondje', fromId: 'a', targetId: 'b' }]
    bookSips(state, { playerId: 'a', amount: 3, cause: game, byId: null })
    bookSips(state, { playerId: 'a', amount: 1, cause: { kind: 'deler' }, byId: 'c' })
    expect(state.sips).toMatchObject([
      { playerId: 'b', amount: 3, cause: { kind: 'rondje' }, byId: 'a' },
      { playerId: 'a', amount: 1 },
    ])
  })

  it('twee rondjes naar elkaar draaien niet eindeloos rond', () => {
    const state = withCharms({})
    state.hexes = [
      { kind: 'rondje', fromId: 'a', targetId: 'b' },
      { kind: 'rondje', fromId: 'b', targetId: 'a' },
    ]
    bookSips(state, { playerId: 'a', amount: 3, cause: game, byId: null })
    expect(state.sips).toHaveLength(1)
  })

  it('zwaan drinkt evenveel mee, zonder kettingreactie', () => {
    const state = withCharms({})
    state.hexes = [
      { kind: 'zwaan', fromId: 'a', targetId: 'b' },
      { kind: 'zwaan', fromId: 'b', targetId: 'a' },
    ]
    bookSips(state, { playerId: 'a', amount: 3, cause: game, byId: null })
    bookFollowers(state, 0)
    expect(state.sips.map((s) => [s.playerId, s.amount])).toEqual([['a', 3], ['b', 3]])
  })

  it('een streek geldt precies één kroeg', () => {
    const { state, rng } = settled({ a: ['zwaan'] })
    let next = ok(state, shopCmd(state, 'a', { t: 'USE', charm: 'zwaan', targetId: 'b' }), rng)
    next = ok(next, { t: 'TIMEOUT', step: next.step }, rng)
    expect(next.hexes).toHaveLength(1)
    next = finish(ok(next, { t: 'TIMEOUT', step: next.step }, rng), rng)
    expect([next.hexes, next.news]).toEqual([[], []])
  })

  it('duw zet een stelsel dieper, maar niet voorbij de oceaan; barman vult tot de rand', () => {
    const { state, rng } = settled({ a: ['duw', 'barman'] })
    const levels = state.games!.vijveren.players
    levels.find((p) => p.id === 'b')!.level = 5
    state.games!.kaputt.glasses = [0, 1, 2, 3, 4, 5]
    expect(targetsFor(state, 'a', 'duw')).toEqual(['c'])
    expect(reduce(state, shopCmd(state, 'a', { t: 'USE', charm: 'duw', targetId: 'b' }), rng).error).toBe('INVALID_MOVE')
    let next = ok(state, shopCmd(state, 'a', { t: 'USE', charm: 'duw', targetId: 'c' }), rng)
    next = ok(next, shopCmd(next, 'a', { t: 'USE', charm: 'barman', targetId: null }), rng)
    expect(next.games!.vijveren.players.find((p) => p.id === 'c')!.level).toBe(1)
    expect(next.games!.kaputt.glasses).toEqual([1, 2, 3, 4, 5, 5])
    expect(player(next, 'a').charms).toEqual([])
  })

  it('duw naar een bezet stelsel: wie er zat, gaat naar de kant', () => {
    const { state, rng } = settled({ a: ['duw'] })
    const levels = state.games!.vijveren.players
    levels.find((p) => p.id === 'b')!.level = 2
    levels.find((p) => p.id === 'c')!.level = 1
    const next = ok(state, shopCmd(state, 'a', { t: 'USE', charm: 'duw', targetId: 'c' }), rng)
    expect(next.games!.vijveren.players.map((p) => p.level)).toEqual([0, 0, 2])
  })

  it('een passieve charm kun je niet gebruiken', () => {
    const { state, rng } = settled({ a: ['fooi'] })
    expect(reduce(state, shopCmd(state, 'a', { t: 'USE', charm: 'fooi', targetId: 'b' }), rng).error).toBe('INVALID_MOVE')
  })
})

describe('charms: motor', () => {
  it('statiegeld bij elk leeg glas', () => {
    const rng = testSource(1, [2] as Die[])
    let state = enter(withCharms({ b: ['statiegeld'] }), 'kaputt', rng)
    state.games!.kaputt.glasses = [0, 3, 0, 0, 0, 0]
    state = act(act(state, { t: 'ROLL' }, rng), { t: 'DRINK' }, rng)
    expect(player(state, 'b').coins).toBe(5)
  })

  it('fooienpot en Bob betalen bij de afrekening uit', () => {
    const rng = testSource(1, [1, 2, 3] as Die[])
    let state = enter(withCharms({ a: ['fooi', 'bob'], b: ['bob'] }), 'kaputt', rng)
    bookSips(state, { playerId: 'b', amount: 1, cause: game, byId: null })
    state = finish(state, rng)
    expect(state.players.map((p) => p.coins)).toEqual([6, 4, 3])
  })

  it('kettingreactie betaalt bij doorsijpelen, niet bij het spel zelf', () => {
    const state = withCharms({ a: ['ketting'] })
    bookSips(state, { playerId: 'a', amount: 1, cause: { kind: 'deler' }, byId: 'b' })
    bookSips(state, { playerId: 'a', amount: 1, cause: game, byId: null })
    expect(player(state, 'a').coins).toBe(6)
  })
})

it('elke charm heeft een prijs die je binnen een paar kroegen verdient', () => {
  expect(CHARM_IDS).toHaveLength(16)
  for (const id of CHARM_IDS) expect(CHARMS[id].price).toBeGreaterThanOrEqual(3)
})
