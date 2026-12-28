// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { createRun, reduce } from '@/engine/reducer'
import { testSource } from '@/engine/testRng'
import type { Anim, Cause, Die, RunState, SipEntry } from '@/engine/types'
import { momentOf } from './moments'

function playing(): RunState {
  const rng = testSource(1)
  let state = createRun({ id: 'a', name: 'A', emoji: '🍺' })
  state = reduce(state, { t: 'ADD_PLAYER', profile: { id: 'b', name: 'B', emoji: '🍺' } }, rng).state
  state = reduce(state, { t: 'START_GAME', hotseat: false }, rng).state
  state = reduce({ ...state, current: 'mexxen' }, { t: 'TIMEOUT', step: state.step }, rng).state
  return state
}
const after = (state: RunState, change: (draft: RunState) => void) => {
  const next = structuredClone(state)
  change(next)
  return next
}
const sip = (playerId: string, amount: number, cause: Cause): SipEntry => ({
  playerId,
  amount,
  cause,
  lost: 0,
  saved: 0,
  byId: null,
})
const dice = (...values: Die[]): Anim => ({ kind: 'dice', dice: values.map((value) => ({ value, rolled: true })), seed: 1 })

describe('momentOf', () => {
  it('niets bijzonders: geen klapper', () => {
    const state = playing()
    expect(momentOf(state, after(state, (d) => d.step++), dice(4, 2))).toBeNull()
  })

  it('mex alleen bij Mexxen, en alleen op een nieuwe worp', () => {
    const state = playing()
    expect(momentOf(state, after(state, (d) => d.step++), dice(2, 1))).toEqual({ kind: 'mex' })
    expect(momentOf(state, after(state, (d) => d.step++), null)).toBeNull()
    const vijver = { ...state, current: 'vijveren' as const }
    expect(momentOf(vijver, after(vijver, (d) => d.step++), dice(2, 1))).toBeNull()
  })

  it('een dreun gaat voor op een statuswissel, en telt alleen slokken van deze zet', () => {
    const state = after(playing(), (d) => d.sips.push(sip('b', 4, { kind: 'deler' })))
    const next = after(state, (d) => {
      d.games!.mexxen.ridderId = 'a'
      d.sips.push(sip('b', 3, { kind: 'deler' }))
    })
    expect(momentOf(state, next, null)).toEqual({ kind: 'ridder', playerId: 'a' })
    next.sips.push(sip('b', 2, { kind: 'deler' }))
    expect(momentOf(state, next, null)).toEqual({ kind: 'heavy', playerId: 'b', amount: 5 })
  })

  it('dieper het water in wel, eruit niet', () => {
    const dry = playing()
    const wet = after(dry, (d) => (d.games!.vijveren.players[1].level = 2))
    expect(momentOf(dry, wet, null)).toMatchObject({ kind: 'water', level: 2 })
    expect(momentOf(wet, dry, null)).toBeNull()
  })

  it('een reeks doorgesijpelde slokken', () => {
    const state = playing()
    const next = after(state, (d) => d.sips.push(sip('a', 1, { kind: 'deler' }), sip('b', 2, { kind: 'water', level: 2 })))
    expect(momentOf(state, next, null)).toEqual({ kind: 'chain', count: 2 })
  })

  it('een nieuwe kroeg is geen moment', () => {
    const state = playing()
    expect(momentOf(state, after(state, (d) => { d.round++; d.games!.mexxen.ridderId = 'a' }), null)).toBeNull()
  })
})
