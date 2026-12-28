// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import WaterLadder from '@/components/WaterLadder'
import Dice from '@/dice/Dice'
import { useStrings } from '@/store/localeStore'
import { PRIMARY, type PubProps } from './types'

export default function VijverenPub({ sub, anim, actorName, canAct, onMove }: PubProps<'vijveren'>) {
  const strings = useStrings()
  const outcome = sub.lastOutcome
  const thrower = sub.players.find((p) => p.id === outcome?.playerId)?.name ?? ''

  return (
    <>
      <WaterLadder players={sub.players} activeId={sub.turn?.playerId ?? null} />
      <div className="flex min-h-16 items-center">
        <Dice values={outcome?.dice ?? [1, 2]} anim={anim} size={60} />
      </div>
      <p className="min-h-6 text-center text-sm text-ivory" aria-live="polite">
        {outcome && strings.vijveren.outcome(thrower, outcome.points, outcome.movedTo)}
      </p>

      <div className="mt-auto flex w-full max-w-md flex-col gap-2">
        <p className="text-center font-bold text-glow-soft">
          {strings.turnOf(actorName)} · {strings.vijveren.points(sub.turn?.points ?? 0)}
        </p>
        {canAct && (
          <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'ROLL' })}>
            {strings.roll}
          </button>
        )}
      </div>
    </>
  )
}
