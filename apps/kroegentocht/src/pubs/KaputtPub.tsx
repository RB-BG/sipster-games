// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import BeerGlass from '@/components/BeerGlass'
import Dice from '@/dice/Dice'
import { useStrings } from '@/store/localeStore'
import { PRIMARY, type PubProps } from './types'

export default function KaputtPub({ sub, anim, actorName, canAct, onMove }: PubProps<'kaputt'>) {
  const strings = useStrings()
  const [amount, setAmount] = useState(3)
  const { pending } = sub
  const max = sub.rules.maxSlokken

  return (
    <>
      <div className="flex w-full max-w-md gap-1">
        {sub.glasses.map((sips, i) => (
          <BeerGlass
            key={i}
            number={i + 1}
            sips={sips}
            max={max}
            preview={pending?.kind === 'fill' && pending.die === i + 1 ? amount : 0}
            highlight={pending?.die === i + 1 ? pending.kind : undefined}
          />
        ))}
      </div>
      <div className="flex min-h-28 items-center">
        <Dice values={[sub.lastRoll ?? 1]} anim={anim} />
      </div>

      <div className="mt-auto flex w-full max-w-md flex-col gap-2">
        <p className="text-center font-bold text-glow-soft">
          {pending?.kind === 'fill'
            ? strings.kaputt.fill(actorName, pending.die)
            : pending
              ? strings.kaputt.drink(actorName, pending.die)
              : strings.turnOf(actorName)}
        </p>
        {canAct && !pending && (
          <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'ROLL' })}>
            {strings.roll}
          </button>
        )}
        {canAct && pending?.kind === 'drink' && (
          <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'DRINK' })}>
            {strings.kaputt.empty(strings.sips(sub.glasses[pending.die - 1]))}
          </button>
        )}
        {canAct && pending?.kind === 'fill' && (
          <>
            <div className="flex gap-2">
              {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={amount === n}
                  onClick={() => setAmount(n)}
                  className={`flex-1 rounded-lg py-3 text-lg font-bold ${amount === n ? 'bg-beer text-night-950' : 'bg-secondary text-ivory'}`}
                >
                  {n}
                </button>
              ))}
            </div>
            <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'FILL', amount })}>
              {strings.kaputt.pour(strings.sips(amount))}
            </button>
          </>
        )}
      </div>
    </>
  )
}
