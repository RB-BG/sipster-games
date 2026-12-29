// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { rankLabel, scoreLabel } from '@sipster/mexxen/engine/score'
import GiveGrid from '@/components/GiveGrid'
import Dice from '@/dice/Dice'
import { useStrings } from '@/store/localeStore'
import { ACTIONS, PRIMARY, SECONDARY, type PubProps } from './types'

export default function MexxenPub({ sub, anim, actorName, canAct, onMove }: PubProps<'mexxen'>) {
  const strings = useStrings()
  const { turn, tiebreak } = sub
  const dice = turn?.dice
  const score = dice ? scoreLabel(dice[0].value, dice[1].value) : null
  const scored = sub.players.filter((p) => p.roundScore !== null)

  return (
    <>
      <div className="flex min-h-36 flex-col items-center justify-center gap-2">
        {tiebreak ? (
          <Dice key="kamp" values={[lastTiebreak(tiebreak)]} anim={anim} />
        ) : (
          <Dice
            key={turn?.playerId ?? 'klaar'}
            values={dice ? [dice[0].value, dice[1].value] : [1, 2]}
            anim={anim}
            held={dice?.map((d) => d.onTable && d.vers !== 'stale')}
            dieLabel={strings.dieLabel}
            onDieClick={
              canAct && dice && !turn.pending31
                ? (i) => {
                    // Een verse 1 of 2 ligt verplicht vast; daar valt niets te kiezen.
                    if (dice[i].vers === null) onMove({ t: 'HOLD', dieId: i, hold: !dice[i].onTable })
                  }
                : undefined
            }
          />
        )}
        <p className="min-h-7 text-xl font-bold text-glow-soft" aria-live="polite">
          {tiebreak
            ? strings.mexxen.tiebreak(sub.rules.tiebreakHoogsteVerliest)
            : dice
              ? strings.mexxen.score(score!, turn.throwsUsed, turn.maxThrows)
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
              <button
                type="button"
                className={`${PRIMARY} flex-1`}
                // Na de laatste worp blijft alleen een 65 nog liggen, om om te draaien.
                disabled={
                  !!dice && (turn.throwsUsed >= turn.maxThrows || dice.every((d) => d.onTable && d.vers !== 'stale'))
                }
                onClick={() => onMove({ t: 'ROLL' })}
              >
                {strings.roll}
              </button>
              {score !== null && score !== '31' && (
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
