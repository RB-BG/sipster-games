// Copyright © 2026 Mexxen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import type { GameState } from '@/engine/types'
import { changeOf } from './changeOf'

const state = (...amounts: number[]) =>
  ({ sipsLog: amounts.map((amount) => ({ playerId: 'Anna', amount })) }) as unknown as GameState

describe('effecten', () => {
  it('alleen nieuwe slokken vliegen naar de drinker', () => {
    expect(changeOf(state(2), state(2, 3)).shots).toEqual([{ playerId: 'Anna', label: '+3' }])
    expect(changeOf(state(2), state(2)).shots).toEqual([])
  })
})
