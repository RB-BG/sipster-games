// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { afterEach, describe, expect, it, vi } from 'vitest'
import { newPlayerId } from './storage'

afterEach(() => vi.unstubAllGlobals())

describe('newPlayerId', () => {
  it('werkt ook zonder randomUUID (http via het wifi-adres)', () => {
    const { crypto } = globalThis
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
    const a = newPlayerId()
    expect(a).toMatch(/^[0-9a-f]{32}$/)
    expect(newPlayerId()).not.toBe(a)
  })
})
