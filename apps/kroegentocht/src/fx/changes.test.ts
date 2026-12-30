// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { describe, expect, it } from 'vitest'
import { heavyMoment, sipGains, sipShots } from '@sipster/core/fx/changes'

const anna = (sipsTotal: number) => ({ id: 'a', name: 'Anna', sipsTotal })
const bram = (sipsTotal: number) => ({ id: 'b', name: 'Bram', sipsTotal })
const text = (name: string, n: number) => `${name} ${n}`

describe('wat er bij kwam', () => {
  it('alleen wie dronk krijgt een inslag', () => {
    expect(sipShots([anna(1), bram(2)], [anna(1), bram(5)])).toEqual([{ playerId: 'b', label: '+3' }])
  })
  it('een correctie omlaag of een nieuwe speler is geen slok', () => {
    expect(sipGains([anna(4)], [anna(2), bram(7)])).toEqual([])
  })
  it('een dreun vanaf vijf slokken, voor wie het meest dronk', () => {
    expect(heavyMoment([anna(0), bram(0)], [anna(4), bram(4)], text)).toBeNull()
    expect(heavyMoment([anna(0), bram(0)], [anna(5), bram(8)], text)).toEqual({ text: '💥 Bram 8', tone: 'heavy' })
  })
})
