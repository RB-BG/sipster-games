// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { CHARMS } from '@/engine/charms'
import type { News, PlayerState } from '@/engine/types'
import { useStrings } from '@/store/localeStore'

/** Wie welke streek uithaalde: zonder dader is sabotage niet leuk. */
export default function NewsList({ news, players }: { news: News[]; players: PlayerState[] }) {
  const strings = useStrings()
  if (news.length === 0) return null
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? ''
  return (
    <ul className="flex w-full max-w-md flex-col items-center gap-1 text-center text-sm font-semibold text-signal" aria-live="polite">
      {news.map(({ charm, byId, targetId, blocked }, i) => (
        <li key={i}>
          {CHARMS[charm].icon} {strings.shop.news(charm, nameOf(byId), targetId && nameOf(targetId))}
          {blocked && ` ☂️ ${strings.shop.blocked}`}
        </li>
      ))}
    </ul>
  )
}
