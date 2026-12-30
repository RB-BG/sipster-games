// Copyright © 2026 Mexxen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import MomentSign from '@sipster/core/fx/MomentSign'
import type { Strings } from '@/i18n/strings'
import { useStrings } from '@/store/localeStore'

export type PopKind = 'mex' | '32' | '31' | 'ridder' | 'ridderDubbel'

export interface Pop {
  id: number
  kind: PopKind
  /** Spelersnaam, alleen voor de ridder-varianten. */
  name?: string
}

/** Knal voor bijzondere momenten: mex, 32, 31 en de ridderslag. */
export default function ScorePop({ pop }: { pop: Pop | null }) {
  const strings = useStrings()
  return <MomentSign sign={pop && { id: pop.id, text: textOf(pop, strings), party: pop.kind === 'mex' }} />
}

function textOf({ kind, name = '' }: Pop, strings: Strings): string {
  switch (kind) {
    case 'mex':
      return '🎲 MEX!'
    case '32':
      return `32: ${strings.pop32Sub}`
    case '31':
      return `31: ${strings.pop31Sub}`
    case 'ridder':
      return `🛡️ ${strings.ridderPop(name)}`
    case 'ridderDubbel':
      return `🛡️ ${strings.ridderDubbelPop(name)}`
  }
}
