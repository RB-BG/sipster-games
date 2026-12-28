// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { SipTotal } from '@/engine/effects'
import type { PlayerState, SipEntry } from '@/engine/types'
import { useStrings } from '@/store/localeStore'

const ICON = { game: '🍺', water: '🌊', ridder: '🛡️', deler: '🎩', maatje: '🤝', regel: '📜', rondje: '🍻', zwaan: '🦢' } as const

/** Eén drinkmoment met de reden erbij: zonder uitleg voelt doorsijpelen als willekeur. */
export default function SipLine({ entry, players }: { entry: SipEntry; players: PlayerState[] }) {
  const strings = useStrings()
  const nameOf = (id: string | null) => players.find((p) => p.id === id)?.name ?? ''
  return (
    <span>
      {ICON[entry.cause.kind]} <b>{nameOf(entry.playerId)}</b> {strings.sips(entry.amount)}
      <span className="opacity-75">
        {' '}
        · {strings.cause(entry.cause)}
        {entry.byId && ` (${strings.by(nameOf(entry.byId))})`}
        {entry.saved > 0 && ` · ${strings.saved(entry.saved)}`}
        {entry.lost > 0 && ` · ${strings.capped(entry.lost)}`}
      </span>
    </span>
  )
}

/** Afrekenregel: alle slokken met dezelfde oorzaak bij elkaar. */
export function CauseLine({ line }: { line: SipTotal }) {
  const strings = useStrings()
  return (
    <span>
      {ICON[line.cause.kind]} {strings.sips(line.amount)}
      <span className="opacity-75">
        {' '}
        · {strings.cause(line.cause)}
        {line.saved > 0 && ` · ${strings.saved(line.saved)}`}
        {line.lost > 0 && ` · ${strings.capped(line.lost)}`}
      </span>
    </span>
  )
}
