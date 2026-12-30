// Copyright © 2026 Kingsen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import type { GameState } from '@/engine/types'
import { nl } from '@/i18n/strings'
import { changeOf } from './changeOf'

const player = (id: string, over: object = {}) => ({ id, name: id, sipsTotal: 0, ...over })
const state = (over: object) =>
  ({ phase: 'playing', kingsDrawn: 0, nextRuleId: 1, activeRules: [], players: [player('Anna')], ...over }) as unknown as GameState

describe('effecten', () => {
  it('elke koning telt mee, de vierde is feest', () => {
    expect(changeOf(state({}), state({ kingsDrawn: 2 }), nl).moment?.text).toBe('👑 Koning 2 van 4')
    expect(changeOf(state({ kingsDrawn: 3 }), state({ kingsDrawn: 4, phase: 'ended' }), nl).moment?.tone).toBe('party')
  })
  it('een nieuwe rol wordt omgeroepen, een vrije regel niet', () => {
    const rule = (text: string) => state({ nextRuleId: 2, activeRules: [{ id: 1, rank: 11, text, byPlayerId: 'Anna' }] })
    expect(changeOf(state({}), rule(''), nl).moment?.text).toMatch(/^👍 Anna: /)
    expect(changeOf(state({}), rule('Niet vloeken'), nl).moment).toBeNull()
  })
})
