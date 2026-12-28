// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { currentActor } from '@/engine/reducer'
import { testSource } from '@/engine/testRng'
import type { RunState } from '@/engine/types'
import type { GameEvent } from '@/protocol/messages'
import { createHostLoop, type HostLoop, type HostLoopOptions } from './hostLoop'
import type { HostTransport } from './transport'

const HOST = { id: 'host-1', name: 'Host', emoji: '👑' }
const GUEST = { id: 'guest-1', name: 'Gast', emoji: '🍺' }

function setup(options: Partial<HostLoopOptions> = {}, live = new Set<string>()) {
  const sent: { to: string; event: GameEvent }[] = []
  const broadcasts: GameEvent[] = []
  const transport: HostTransport = {
    roomCode: 'TEST',
    send: (to, event) => sent.push({ to, event }),
    broadcast: (event) => broadcasts.push(event),
    isConnected: (peerId) => live.has(peerId),
    close: () => {},
  }
  const views: RunState[] = []
  const loop = createHostLoop(transport, HOST, { onState: (s) => views.push(s), rng: testSource(4), ...options })
  return { loop, sent, broadcasts, views }
}

function started(options: Partial<HostLoopOptions> = {}) {
  const ctx = setup(options)
  ctx.loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
  ctx.loop.dispatchLocal({ t: 'START_GAME' })
  return ctx
}

/** Laat de klok lopen; op de tussenschermen tikt de host door. */
function run(loop: HostLoop, seconds: number) {
  for (let i = 0; i < seconds; i++) {
    if (loop.state.phase !== 'playing') loop.dispatchLocal({ t: 'SKIP', step: loop.state.step })
    vi.advanceTimersByTime(1000)
  }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('hostLoop', () => {
  it('lobby: joinen, opnieuw joinen, weggaan', () => {
    const { loop, sent } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    expect(loop.state.players.map((p) => p.id)).toEqual(['host-1', 'guest-1'])
    expect(sent.at(-1)?.event.t).toBe('STATE')
    loop.handleDisconnect('peer-a')
    expect(loop.state.players).toHaveLength(1)
  })

  it.each(['START_GAME', 'PAUSE', 'RESUME', 'END_GAME'] as const)('%s mag alleen de host', (t) => {
    const { loop, sent } = setup()
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-a', { t })
    expect(sent.at(-1)?.event).toEqual({ t: 'ERROR', code: 'HOST_ONLY' })
  })

  it('misvormde berichten slopen de loop niet', () => {
    const { loop, sent } = started()
    const bad = [
      { t: 'PLAY', step: 1 },
      { t: 'PLAY', step: 1, move: { t: 'GUESS', rank: 'veel' } },
      { t: 'PLAY', step: 1, move: { t: 'HOLD', dieId: 7, hold: true } },
      { t: 'HACK' },
    ]
    for (const intent of bad) {
      loop.handleIntent('peer-a', intent as never)
      expect(sent.at(-1)?.event).toEqual({ t: 'ERROR', code: 'MALFORMED' })
    }
  })

  it('stoelen zijn niet te kapen', () => {
    const { loop, sent } = setup({}, new Set(['peer-a']))
    loop.handleIntent('peer-a', { t: 'JOIN', profile: GUEST })
    loop.handleIntent('peer-b', { t: 'JOIN', profile: GUEST })
    expect(sent.at(-1)).toEqual({ to: 'peer-b', event: { t: 'ERROR', code: 'ALREADY_JOINED' } })
    loop.handleIntent('peer-c', { t: 'JOIN', profile: HOST })
    expect(sent.at(-1)).toEqual({ to: 'peer-c', event: { t: 'ERROR', code: 'ALREADY_JOINED' } })
  })

  it('de klok speelt een hele ronde uit als niemand iets doet', () => {
    const { loop } = started()
    vi.advanceTimersByTime(10 * 60_000)
    expect(loop.state.phase).toBe('intro')
    run(loop, 1)
    vi.advanceTimersByTime(10 * 60_000)
    expect(loop.state).toMatchObject({ phase: 'settle', round: 1 })
  })

  it('pauze en sluiten stoppen de klok', () => {
    const { loop } = started()
    run(loop, 1)
    loop.dispatchLocal({ t: 'PAUSE' })
    const { step } = loop.state
    vi.advanceTimersByTime(60_000)
    expect(loop.state.step).toBe(step)
    loop.dispatchLocal({ t: 'RESUME' })
    loop.close()
    vi.advanceTimersByTime(60_000)
    expect(loop.state.step).toBe(step + 1)
  })

  it('een gast speelt alleen namens zichzelf', () => {
    const { loop, sent } = started()
    run(loop, 1)
    while (currentActor(loop.state) !== 'host-1') loop.dispatchLocal({ t: 'SKIP', step: loop.state.step })
    loop.handleIntent('peer-a', { t: 'PLAY', step: loop.state.step, move: { t: 'ROLL' } })
    expect(sent.at(-1)?.event).toEqual({ t: 'ERROR', code: 'NOT_YOUR_TURN' })
  })

  it('stapel en volgende kroeg verlaten de host nooit', () => {
    const { loop, views, sent, broadcasts } = started()
    run(loop, 5 * 60)
    const states = [...views, ...sent.flatMap(({ event }) => (event.t === 'STATE' ? [event.state] : []))]
    expect(states.length).toBeGreaterThan(50)
    expect(states.every((s) => s.bag.length === 0 && (s.games?.dealer.deck.length ?? 0) === 0)).toBe(true)
    expect(broadcasts.every((e) => e.t === 'ANIM')).toBe(true)
  })

  it('hervatten: op pauze, gasten offline, en via hun profiel terug op hun stoel', () => {
    let saved: RunState | null = null
    const first = started({ onSave: (s) => (saved = s) })
    run(first.loop, 60)
    first.loop.close()
    const resume = JSON.parse(JSON.stringify(saved)) as RunState

    const { loop, sent } = setup({ resume })
    expect(loop.state).toMatchObject({ paused: true, round: resume.round, current: resume.current })
    expect(loop.state.players.map((p) => p.connected)).toEqual([true, false])
    loop.handleIntent('peer-nieuw', { t: 'JOIN', profile: GUEST })
    expect(loop.state.players.map((p) => p.connected)).toEqual([true, true])
    expect(sent.at(-1)?.event.t).toBe('STATE')
    loop.dispatchLocal({ t: 'RESUME' })
    run(loop, 5 * 60)
    expect(loop.state.round).toBeGreaterThan(resume.round)
  })
})
