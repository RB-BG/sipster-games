// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import type { GameState } from '@/engine/types'
import { nl } from '@/i18n/strings'
import { changeOf } from './changeOf'

const player = (id: string, over: object = {}) => ({ id, name: id, sipsTotal: 0, ...over })
const state = (over: object) =>
  ({ winner: null, players: [player('Anna')], ...over }) as unknown as GameState

describe('effecten', () => {
  it('de winnaar gaat voor op een zware slok', () => {
    const after = state({ winner: 'hearts', players: [player('Anna', { sipsTotal: 6 })] })
    expect(changeOf(state({}), after, nl).moment?.tone).toBe('party')
    expect(changeOf(state({ winner: 'hearts' }), after, nl).moment?.tone).toBe('heavy')
  })
})
