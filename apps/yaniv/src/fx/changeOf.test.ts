// Copyright © 2026 Yaniv. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import type { GameState } from '@/engine/types'
import { nl } from '@/i18n/strings'
import { changeOf } from './changeOf'

const state = (over: object, score = 25, sips = 0) =>
  ({
    phase: 'roundEnd',
    roundResult: null,
    finalTurns: null,
    players: [{ id: 'Anna', name: 'Anna', score, sips }],
    ...over,
  }) as unknown as GameState

describe('effecten', () => {
  it('de roep en de uitslag van de ronde', () => {
    const playing = state({ phase: 'playing' })
    expect(changeOf(playing, state({ phase: 'playing', finalTurns: { callerId: 'Anna' } }), nl).moment?.tone).toBe('honour')
    expect(changeOf(playing, state({ roundResult: { assaf: true } }), nl).moment?.tone).toBe('heavy')
    expect(changeOf(playing, state({ roundResult: { assaf: false } }), nl).moment?.tone).toBe('party')
  })
  it('een bak is een dreun, afkopen alleen slokken', () => {
    expect(changeOf(state({}), state({}, 5), nl).moment?.tone).toBe('heavy')
    expect(changeOf(state({}), state({}, 15, 10), nl)).toEqual({ shots: [{ playerId: 'Anna', label: '+10' }], moment: null })
  })
})
