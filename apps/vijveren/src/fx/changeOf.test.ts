// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import type { GameState } from '@/engine/types'
import { nl } from '@/i18n/strings'
import { changeOf } from './changeOf'

const player = (id: string, over: object = {}) => ({ id, name: id, sipsTotal: 0, ...over })
const state = (over: object) =>
  ({ players: [player('Anna', { level: 1, laps: 0 })], ...over }) as unknown as GameState

describe('effecten', () => {
  const anna = (over: object) => state({ players: [player('Anna', { level: 1, laps: 0, ...over })] })
  it('dieper het water in is een plons', () => {
    expect(changeOf(state({}), anna({ level: 2 }), nl).moment).toEqual({ text: '🌊 Plons! Anna: Meer', tone: 'splash' })
  })
  it('uit de oceaan klimmen is feest, en eruit gegooid worden geen plons', () => {
    expect(changeOf(anna({ level: 5 }), anna({ level: 0, laps: 1 }), nl).moment?.tone).toBe('party')
    expect(changeOf(state({}), anna({ level: 0 }), nl).moment).toBeNull()
  })
})
