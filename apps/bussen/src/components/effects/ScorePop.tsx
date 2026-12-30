// Copyright © 2026 Bussen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import MomentSign from '@sipster/core/fx/MomentSign'
import { useStrings } from '@/store/localeStore'

export type PopKind = 'correct' | 'fout' | 'bluf-betrapt' | 'bluf-mis' | 'bus-af' | 'bus-uit' | 'klaar'

export interface Pop {
  id: number
  kind: PopKind
  /** Spelersnaam, voor de bluf-varianten. */
  name?: string
}

/** Icoon per knal-soort. */
const GLYPH: Record<PopKind, string> = {
  correct: '✓',
  fout: '✗',
  'bluf-betrapt': '🃏',
  'bluf-mis': '🃏',
  'bus-af': '🚌',
  'bus-uit': '🎉',
  klaar: '🎉',
}

/** Knal voor de spelmomenten: goed/fout, call bluff en de bus. */
export default function ScorePop({ pop }: { pop: Pop | null }) {
  const strings = useStrings()
  const sign = pop && {
    id: pop.id,
    text: `${GLYPH[pop.kind]} ${strings.popText(pop.kind, pop.name ?? '')}`,
    party: pop.kind === 'bus-uit' || pop.kind === 'klaar',
  }
  return <MomentSign sign={sign} />
}
