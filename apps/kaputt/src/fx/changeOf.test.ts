// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import type { GameState } from '@/engine/types'
import { nl } from '@/i18n/strings'
import { changeOf } from './changeOf'

const player = (id: string, over: object = {}) => ({ id, name: id, sipsTotal: 0, ...over })
const state = (over: object) =>
  ({ glasses: [0, 3], players: [player('Anna')], ...over }) as unknown as GameState

describe('effecten', () => {
  it('een leeggedronken glas, en vanaf vijf slokken een dreun', () => {
    const empty = (sipsTotal: number) => state({ glasses: [0, 0], players: [player('Anna', { sipsTotal })] })
    expect(changeOf(state({}), empty(3), nl)).toEqual({
      shots: [{ playerId: 'Anna', label: '+3' }],
      moment: { text: '🍺 Glas leeg!', tone: 'plain' },
    })
    expect(changeOf(state({}), empty(6), nl).moment).toEqual({ text: '💥 Anna: 6 slokken!', tone: 'heavy' })
  })
  it('een glas vullen is geen moment', () => {
    expect(changeOf(state({}), state({ glasses: [2, 3] }), nl)).toEqual({ shots: [], moment: null })
  })
})
