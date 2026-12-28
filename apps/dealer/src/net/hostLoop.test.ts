// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { orderedDeck, scriptedDeck, type DeckSource } from '@/engine/deck'
import type { GameState } from '@/engine/types'
import type { GameEvent } from '@/protocol/messages'
import { createHostLoop } from './hostLoop'
import type { HostTransport } from './transport'

interface FakeTransport extends HostTransport {
  sent: { to: string; event: GameEvent }[]
  broadcasts: GameEvent[]
}

function fakeTransport(livePeers: Set<string> = new Set()): FakeTransport {
  const sent: { to: string; event: GameEvent }[] = []
  const broadcasts: GameEvent[] = []
  return {
    roomCode: 'TEST',
    send: (to, event) => sent.push({ to, event }),
    broadcast: (event) => broadcasts.push(event),
    isConnected: (peerId) => livePeers.has(peerId),
    close: () => {},
    sent,
    broadcasts,
  }
}

const HOST = { id: 'host-1', name: 'Ruben', emoji: '👑' }
const GUEST = { id: 'guest-1', name: 'Sanne', emoji: '🍺' }

function setup(rng: DeckSource = scriptedDeck(orderedDeck()), livePeers?: Set<string>) {
  const transport = fakeTransport(livePeers)
  const states: number[] = []
  const loop = createHostLoop(transport, HOST, (s) => states.push(s.version), rng)
  return { transport, loop, states }
}

describe('hostLoop lobby', () => {
  it('JOIN voegt een speler toe en stuurt die de state', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })

    expect(loop.state.players.map((p) => p.id)).toEqual(['host-1', 'guest-1'])
    const last = transport.sent.at(-1)
    expect(last?.to).toBe('peer-a')
    expect(last?.event.t === 'STATE' && last.event.state.players.length).toBe(2)
  })

  it('een tweede JOIN van dezelfde peer is een resync, geen duplicaat', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    transport.sent.length = 0
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })

    expect(loop.state.players).toHaveLength(2)
    const resync = transport.sent.find((m) => m.to === 'peer-a' && m.event.t === 'STATE')
    expect(resync).toBeDefined()
  })

  it('LEAVE verwijdert de speler', () => {
    const { loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-a', { t: 'LEAVE' })
    expect(loop.state.players.map((p) => p.id)).toEqual(['host-1'])
  })

  it('disconnect in de lobby verwijdert de speler', () => {
    const { loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleDisconnect('peer-a')
    expect(loop.state.players.map((p) => p.id)).toEqual(['host-1'])
  })

  it('een onbekende peer krijgt een foutmelding', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-x', { t: 'GUESS', rank: 5, turn: 0 })
    expect(transport.sent[0]?.event).toEqual({ t: 'ERROR', code: 'UNKNOWN_PLAYER' })
  })

  it('alleen de host mag regels wijzigen', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    const rules = { eersteGok: 4, tweedeGok: 2, missers: 1 }

    loop.handleIntent('peer-a', { t: 'SET_RULES', rules })
    expect(loop.state.rules.eersteGok).toBe(10)
    expect(transport.sent.some((m) => m.to === 'peer-a' && m.event.t === 'ERROR')).toBe(true)

    loop.dispatchLocal({ t: 'SET_RULES', rules })
    expect(loop.state.rules.eersteGok).toBe(4)
  })
})

describe('hostLoop in-game', () => {
  it('de guest raadt, de host deelt; alleen een open kaart geeft een CARD_EVENT', () => {
    const { transport, loop } = setup() // stapel: harten 2, 3, 4, ...
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.dispatchLocal({ t: 'START_GAME' })
    expect(loop.state).toMatchObject({ dealerId: 'host-1', guesserId: 'guest-1' })

    loop.dispatchLocal({ t: 'GUESS', rank: 2, turn: 0 })
    expect(loop.state.table).toHaveLength(0) // de deler mag niet raden

    transport.broadcasts.length = 0
    loop.handleIntent('peer-a', { t: 'GUESS', rank: 9, turn: 0 })
    expect(transport.broadcasts).toHaveLength(0)
    expect(loop.state.hint).toEqual({ guess: 9, direction: 'lower' })

    loop.handleIntent('peer-a', { t: 'GUESS', rank: 5, turn: 0 })
    expect(transport.broadcasts[0]).toMatchObject({ t: 'CARD_EVENT', kind: 'flip' })
    expect(loop.state.players[1].sipsTotal).toBe(3)
  })

  it('een guest kan het spel niet starten', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-a', { t: 'START_GAME' })
    expect(loop.state.phase).toBe('lobby')
    expect(transport.sent.at(-1)?.event).toEqual({ t: 'ERROR', code: 'HOST_ONLY' })
  })

  it('REQUEST_SYNC stuurt de volledige state naar één peer', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    transport.sent.length = 0
    loop.handleIntent('peer-a', { t: 'REQUEST_SYNC' })
    expect(transport.sent[0]?.to).toBe('peer-a')
    expect(transport.sent[0]?.event.t).toBe('STATE')
  })

  it('LEAVE midden in een potje markeert offline in plaats van verwijderen', () => {
    const { loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.dispatchLocal({ t: 'START_GAME' })
    loop.handleIntent('peer-a', { t: 'LEAVE' })

    expect(loop.state.players).toHaveLength(2)
    expect(loop.state.players[1].connected).toBe(false)
  })

  it('de host-stoel is niet via JOIN te kapen', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-x', { t: 'JOIN', profile: { ...HOST } })

    expect(transport.sent.at(-1)?.event).toEqual({ t: 'ERROR', code: 'ALREADY_JOINED' })
    loop.handleIntent('peer-x', { t: 'START_GAME' })
    expect(loop.state.phase).toBe('lobby')
  })

  it('een stoel die live bezet is, is niet vanaf een andere peer te claimen', () => {
    const { transport, loop } = setup(undefined, new Set(['peer-a']))
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-b', { t: 'JOIN', profile: { ...GUEST, name: 'Kaper' } })

    expect(transport.sent.at(-1)).toEqual({
      to: 'peer-b',
      event: { t: 'ERROR', code: 'ALREADY_JOINED' },
    })
    expect(loop.state.players).toHaveLength(2)
  })

  it('na een disconnect mag dezelfde speler wél opnieuw joinen', () => {
    const { loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.dispatchLocal({ t: 'START_GAME' })
    loop.handleDisconnect('peer-a')
    expect(loop.state.players[1].connected).toBe(false)

    loop.handleIntent('peer-a2', { t: 'JOIN', profile: GUEST })
    expect(loop.state.players[1].connected).toBe(true)
  })

  it('SKIP_TURN is host-only', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-b', { t: 'JOIN', profile: { ...GUEST, id: 'guest-2' } })
    loop.dispatchLocal({ t: 'START_GAME' })
    loop.handleIntent('peer-b', { t: 'SKIP_TURN' })
    expect(transport.sent.at(-1)?.event).toEqual({ t: 'ERROR', code: 'HOST_ONLY' })
    loop.dispatchLocal({ t: 'SKIP_TURN' })
    expect(loop.state.guesserId).toBe('guest-2')
  })
})

describe('hostLoop hardening (review-fixes)', () => {
  it('een malformed intent crasht de loop niet en krijgt MALFORMED terug', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.dispatchLocal({ t: 'START_GAME' })

    loop.handleIntent('peer-a', { t: 'GUESS', rank: 'veel', turn: 0 } as never)
    loop.handleIntent('peer-a', { t: 'SET_RULES', rules: { eersteGok: 1 } } as never)
    loop.handleIntent('peer-a', { t: 'HACK_THE_PLANET' } as never)
    loop.handleIntent('peer-a', { t: 'JOIN', profile: { id: 7 } } as never)

    const errors = transport.sent.filter((m) => m.event.t === 'ERROR').map((m) => m.event)
    expect(errors).toHaveLength(4)
    for (const e of errors) expect(e).toEqual({ t: 'ERROR', code: 'MALFORMED' })
    expect(loop.state.phase).toBe('guessing')
  })

  it('een mid-game joiner wordt niet gemapt: geen sync, geen spook-disconnect', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.dispatchLocal({ t: 'START_GAME' })

    loop.handleIntent('peer-late', { t: 'JOIN', profile: { id: 'late-1', name: 'Laat', emoji: '🐌' } })
    expect(transport.sent.at(-1)).toEqual({
      to: 'peer-late',
      event: { t: 'ERROR', code: 'WRONG_PHASE' },
    })
    loop.handleIntent('peer-late', { t: 'REQUEST_SYNC' })
    expect(transport.sent.at(-1)).toEqual({
      to: 'peer-late',
      event: { t: 'ERROR', code: 'UNKNOWN_PLAYER' },
    })
    const before = transport.broadcasts.length
    loop.handleDisconnect('peer-late')
    expect(transport.broadcasts.length).toBe(before)
  })

  it('één stoel per peer: een tweede JOIN met een andere id wordt geweigerd', () => {
    const { transport, loop } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-a', { t: 'JOIN', profile: { id: 'nep-2', name: 'Nep', emoji: '👻' } })

    expect(transport.sent.at(-1)).toEqual({
      to: 'peer-a',
      event: { t: 'ERROR', code: 'ALREADY_JOINED' },
    })
    expect(loop.state.players).toHaveLength(2)
  })

  it('profielvelden worden gesaneerd: lange namen worden afgekapt', () => {
    const { loop } = setup()
    loop.handleIntent('peer-a', {
      t: 'JOIN',
      profile: { id: 'guest-2', name: `  ${'x'.repeat(500)}`, emoji: '🍺' },
    })
    const joined = loop.state.players.find((p) => p.id === 'guest-2')
    expect(joined?.name.length).toBe(24)
  })

  it('alleen de deler krijgt de bovenste kaart te zien, niemand de stapel', () => {
    const transport = fakeTransport()
    const views: GameState[] = []
    const rules = { eersteGok: 10, tweedeGok: 5, missers: 1 }
    const loop = createHostLoop(
      transport, HOST, (s) => views.push(s), scriptedDeck(orderedDeck()), undefined, rules,
    )
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.dispatchLocal({ t: 'START_GAME' })
    const guestView = () => {
      const event = transport.sent.filter((m) => m.event.t === 'STATE').at(-1)!.event
      return event.t === 'STATE' ? event.state : null
    }
    expect(views.at(-1)?.peek?.rank).toBe(2)
    expect(guestView()?.peek).toBeNull()

    // Eén misser: de guest wordt deler, en dan draait het om.
    loop.handleIntent('peer-a', { t: 'GUESS', rank: 9, turn: 0 })
    loop.handleIntent('peer-a', { t: 'GUESS', rank: 5, turn: 0 })
    expect(loop.state.dealerId).toBe('guest-1')
    expect(guestView()?.peek?.rank).toBe(3)
    expect(views.at(-1)?.peek).toBeNull()

    // De stapel zelf verlaat de host-loop nooit, ook niet via een resync of broadcast.
    loop.handleIntent('peer-a', { t: 'REQUEST_SYNC' })
    const states = transport.sent.flatMap((m) => (m.event.t === 'STATE' ? [m.event.state] : []))
    expect([...states, ...views].every((s) => s.deck.length === 0)).toBe(true)
    expect(transport.broadcasts.some((e) => e.t === 'STATE')).toBe(false)
    expect(loop.state.deck).toHaveLength(51)
  })
})
