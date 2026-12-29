// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { ChevronRight } from 'lucide-react'
import { isCustom } from '@/engine/house'
import type { RuleConfig } from '@/engine/types'
import { useStrings } from '@/store/localeStore'

/** De gekozen kroegen in het kort; opent het keuzescherm. */
export default function RouteCard({ rules, onOpen }: { rules: RuleConfig; onOpen: () => void }) {
  const strings = useStrings()
  const custom = rules.pubs.some((id) => isCustom(rules.house, id))
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex items-center gap-3 rounded-2xl border-2 border-glow/60 bg-card p-4 text-left shadow-lg active:scale-[0.98]"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-bold text-ivory">{strings.route.title}</span>
        <span className="text-xl leading-snug" aria-hidden>
          {rules.pubs.map((id) => strings.games[id].icon).join(' ')}
        </span>
        <span className="text-sm text-muted-foreground">
          {strings.route.count(rules.pubs.length)}
          {custom && ` · ${strings.route.customRules}`}
        </span>
      </span>
      <ChevronRight className="size-6 shrink-0 text-glow-soft" />
    </button>
  )
}
