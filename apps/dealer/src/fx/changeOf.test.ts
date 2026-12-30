// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import type { GameState } from '@/engine/types'
import { nl } from '@/i18n/strings'
import { changeOf } from './changeOf'

const player = (id: string, over: object = {}) => ({ id, name: id, sipsTotal: 0, ...over })
const state = (over: object) =>
  ({ dealerId: 'Anna', players: [player('Anna'), player('Bram')], ...over }) as unknown as GameState

describe('effecten', () => {
  it('een nieuwe deler krijgt een moment, de eerste niet', () => {
    expect(changeOf(state({}), state({ dealerId: 'Bram' }), nl).moment).toEqual({
      text: '🎩 Bram is nu de deler',
      tone: 'honour',
    })
    expect(changeOf(state({ dealerId: null }), state({}), nl).moment).toBeNull()
  })
})
