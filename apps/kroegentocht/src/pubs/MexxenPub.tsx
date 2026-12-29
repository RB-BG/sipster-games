// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import { rankLabel, scoreLabel } from '@sipster/mexxen/engine/score'
import GiveGrid from '@/components/GiveGrid'
import Dice from '@/dice/Dice'
import { canStand } from '@/engine/adapters/mexxen'
import type { Die } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'
import { ACTIONS, PRIMARY, SECONDARY, type PubProps } from './types'

export default function MexxenPub({ sub, anim, actorName, canAct, onMove }: PubProps<'mexxen'>) {
  const strings = useStrings()
  // Alleen worpen uit dit bezoek; bij binnenkomst kan er nog een van de vorige kroeg liggen.
  const [oldAnim] = useState(anim?.id)
  const { turn, tiebreak } = sub
  const dice = turn?.dice
  const thrown = anim && anim.id !== oldAnim && anim.anim.kind === 'dice' ? anim.anim.dice.map((d) => d.value) : null
  // Tot de volgende gooit, blijft de vorige worp liggen.
  const values: Die[] = dice ? [dice[0].value, dice[1].value] : tiebreak ? [lastTiebreak(tiebreak)] : (thrown ?? [1, 2])
  const score = dice ? scoreLabel(dice[0].value, dice[1].value) : null
  const scored = sub.players.filter((p) => p.roundScore !== null)
  const previous = scored.find((p) => p.id === sub.lastTurnSummary?.playerId)
  const throwsLeft = !!turn && turn.throwsUsed < turn.maxThrows

  return (
    <>
      <div className="flex min-h-36 flex-col items-center justify-center gap-2">
        <div className={cn('transition-opacity', !dice && !tiebreak && !thrown && 'opacity-35')}>
          <Dice
            key={values.length}
            values={values}
            anim={anim}
            held={dice?.map((d) => d.onTable && d.vers === 'fresh')}
            dieLabel={strings.dieLabel}
          />
        </div>
        <p className="min-h-7 text-xl font-bold text-glow-soft" aria-live="polite">
          {tiebreak
            ? strings.mexxen.tiebreak(sub.rules.tiebreakHoogsteVerliest)
            : score
              ? strings.mexxen.score(score, turn!.throwsUsed, turn!.maxThrows)
              : previous && values.length === 2
                ? strings.mexxen.previous(previous.name, rankLabel(previous.roundScore!))
                : ''}
        </p>
      </div>

      {scored.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-2 text-sm text-ivory">
          {scored.map((p) => (
            <li key={p.id} className="rounded-full bg-white/10 px-3 py-1">
              {p.name} <b>{rankLabel(p.roundScore!)}</b>
            </li>
          ))}
        </ul>
      )}

      <div className={ACTIONS}>
        <p className="text-center font-bold text-glow-soft">
          {canAct && turn?.pending31 ? strings.mexxen.give(actorName) : strings.turnOf(actorName)}
        </p>
        {canAct &&
          (turn?.pending31 ? (
            <GiveGrid players={sub.players} giverId={turn.playerId} onGive={(targetId) => onMove({ t: 'GIVE', targetId })} />
          ) : (
            <div className="flex gap-2">
              {score === '65' && sub.rules.omgekeerdeMex && (
                <button type="button" className={`${PRIMARY} flex-1`} onClick={() => onMove({ t: 'TURN65' })}>
                  {strings.mexxen.turn65}
                </button>
              )}
              {(tiebreak || throwsLeft) && (
                <button type="button" className={`${PRIMARY} flex-1`} onClick={() => onMove({ t: 'ROLL' })}>
                  {strings.roll}
                </button>
              )}
              {canStand(sub) && (
                <button type="button" className={`${SECONDARY} flex-1`} onClick={() => onMove({ t: 'STAND' })}>
                  {strings.mexxen.stand}
                </button>
              )}
            </div>
          ))}
      </div>
    </>
  )
}

/** De laatst gegooide steen van de kamp; vóór de eerste worp een neutrale 1. */
function lastTiebreak(tiebreak: NonNullable<PubProps<'mexxen'>['sub']['tiebreak']>) {
  return tiebreak.playerIds.map((id) => tiebreak.rolls[id]).findLast((roll) => roll !== null) ?? 1
}
