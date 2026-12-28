// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import Card, { StaticCard } from '@/cards/Card'
import TableBoard from '@/components/TableBoard'
import type { Rank } from '@/engine/types'
import { useStrings } from '@/store/localeStore'
import { PRIMARY, type PubProps } from './types'

export default function DealerPub({ sub, anim, actorName, canAct, onMove }: PubProps<'dealer'>) {
  const strings = useStrings()
  // Een gekozen kaart hoort bij één gok; bij een nieuwe beurt of hint vervalt die.
  const guessKey = `${sub.table.length}-${sub.hint?.guess ?? ''}`
  const [selection, setSelection] = useState<{ key: string; rank: Rank } | null>(null)
  const selected = selection?.key === guessKey ? selection.rank : null
  // Een kaart van een vorig bezoek draait niet opnieuw.
  const [openedAt] = useState(anim?.id ?? 0)
  const flip =
    anim && anim.id > openedAt && anim.anim.kind === 'card'
      ? { id: anim.id, card: anim.anim.card, animSeed: anim.anim.seed }
      : null
  const result = sub.lastResult

  return (
    <>
      <div className="flex items-center gap-4">
        <Card flip={flip} faceDown={flip === null} size={92} />
        <p className="w-44 text-sm text-ivory" aria-live="polite">
          {result
            ? strings.dealer.result(
                result.outcome,
                sub.players.find((p) => p.id === result.guesserId)?.name ?? '',
                strings.rankName(result.card.rank),
              )
            : strings.dealer.kickoff(sub.players.find((p) => p.id === sub.dealerId)?.name ?? '')}
        </p>
      </div>
      <TableBoard
        table={sub.table}
        hint={sub.hint}
        selected={selected}
        onSelect={canAct ? (rank) => setSelection({ key: guessKey, rank }) : undefined}
      />

      <div className="mt-auto flex w-full max-w-md flex-col gap-2">
        {sub.peek && (
          <div className="flex items-center justify-center gap-3 text-sm font-bold text-glow-soft">
            <StaticCard card={sub.peek} size={64} />
            {strings.dealer.youDeal}
          </div>
        )}
        <p className="text-center font-bold text-glow-soft">
          {sub.hint
            ? strings.dealer.hint(actorName, sub.hint.direction, strings.rankName(sub.hint.guess))
            : strings.dealer.guess(actorName)}
        </p>
        {canAct && (
          <button
            type="button"
            className={PRIMARY}
            disabled={selected === null}
            onClick={() => selected !== null && onMove({ t: 'GUESS', rank: selected })}
          >
            {selected === null ? strings.dealer.pick : strings.dealer.confirm(strings.rankName(selected))}
          </button>
        )}
      </div>
    </>
  )
}
