// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import Card, { StaticCard } from '@/cards/Card'
import GiveGrid from '@/components/GiveGrid'
import { CHOICES, claimant } from '@/engine/adapters/bussen'
import { useStrings } from '@/store/localeStore'
import { rankLabel } from '@sipster/core/cards/display'
import { ACTIONS, PRIMARY, type PubProps } from './types'
import { useCardFlip } from './useCardFlip'

export default function BussenPub({ sub, anim, actorName, canAct, onMove }: PubProps<'bussen'>) {
  const strings = useStrings()
  const flip = useCardFlip(anim)
  const { turn, pyramid } = sub
  const owner = claimant(sub)
  const giver = sub.pendingGive ?? (owner && { playerId: owner.id, amount: pyramid!.currentRowValue * sub.rules.standaardSlokken })
  const player = sub.players.find((p) => p.id === turn?.playerId)

  return (
    <>
      <Card flip={flip} faceDown={flip === null} size={pyramid ? 64 : 88} />
      {pyramid ? (
        <>
          <div className="flex flex-col-reverse items-center gap-1">
            {pyramid.rows.map((row, r) => {
              const before = pyramid.rows.slice(0, r).reduce((n, other) => n + other.length, 0)
              return (
                <div key={r} className="flex gap-1">
                  {row.map((card, i) => (
                    <StaticCard
                      key={i}
                      card={card}
                      faceDown={before + i >= pyramid.flipIndex}
                      size={30}
                      dim={before + i < pyramid.flipIndex - 1}
                    />
                  ))}
                </div>
              )
            })}
          </div>
          <ul className="flex flex-wrap justify-center gap-1.5 text-xs text-ivory">
            {sub.players.map((p) => (
              <li key={p.id} className="rounded-full bg-white/10 px-2.5 py-1">
                {p.name} <b>{p.hand.map((c) => rankLabel(c.rank)).join(' ') || '–'}</b>
              </li>
            ))}
          </ul>
        </>
      ) : (
        player &&
        player.hand.length > 0 && (
          <div className="flex flex-col items-center gap-1.5">
            <p className="text-sm text-ivory">{strings.bussen.hand(player.name)}</p>
            <div className="flex gap-1.5">
              {player.hand.map((card, i) => (
                <StaticCard key={i} card={card} size={52} />
              ))}
            </div>
          </div>
        )
      )}

      <div className={ACTIONS}>
        <p className="text-center font-bold text-glow-soft">
          {giver
            ? strings.giveTitle(actorName, strings.sips(giver.amount))
            : turn
              ? strings.bussen.question(actorName, turn.questionIndex)
              : strings.turnOf(actorName)}
        </p>
        {canAct && giver && (
          <GiveGrid players={sub.players} giverId={giver.playerId} onGive={(targetId) => onMove({ t: 'GIVE', targetId })} />
        )}
        {canAct && !giver && turn && (
          <div className="flex gap-2">
            {CHOICES[turn.questionIndex].map((choice) => (
              <button key={choice} type="button" className={`${PRIMARY} flex-1`} onClick={() => onMove({ t: 'ANSWER', choice })}>
                {strings.bussen.answers[choice]}
              </button>
            ))}
          </div>
        )}
        {canAct && !giver && !turn && (
          <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'FLIP' })}>
            {strings.flip}
          </button>
        )}
      </div>
    </>
  )
}
