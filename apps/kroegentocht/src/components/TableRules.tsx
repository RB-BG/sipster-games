// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { KingsenState } from '@/engine/types'
import { useStrings } from '@/store/localeStore'

const ROLE_ICON: Record<number, string> = { 11: '👍', 12: '❓' }

/** De regels en rollen uit Kingsen; die gelden in elke kroeg. */
export default function TableRules({ game }: { game: KingsenState['game'] }) {
  const strings = useStrings()
  if (game.activeRules.length === 0) return null
  const nameOf = (id: string) => game.players.find((p) => p.id === id)?.name ?? ''
  return (
    <ul className="flex w-full max-w-md flex-wrap justify-center gap-1.5 text-xs text-ivory">
      {game.activeRules.map((rule) => (
        <li key={rule.id} className="max-w-full rounded-2xl bg-white/10 px-2.5 py-1 break-words">
          {ROLE_ICON[rule.rank] ?? '📜'}{' '}
          {rule.text || strings.kingsen.role(rule.rank, nameOf(rule.byPlayerId))}
        </li>
      ))}
    </ul>
  )
}
