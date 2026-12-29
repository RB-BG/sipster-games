// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useState } from 'react'
import Card from '@/cards/Card'
import CupMeter from '@/components/CupMeter'
import GiveGrid from '@/components/GiveGrid'
import TableRules from '@/components/TableRules'
import { taskKind } from '@/engine/adapters/kingsen'
import type { HouseRules } from '@/engine/house'
import type { Move, PlayerProfile } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'
import { MAX_RULE_LENGTH } from '@sipster/kingsen/engine/validate'
import { ACTIONS, PRIMARY, SECONDARY, type PubProps } from './types'
import { useCardFlip } from './useCardFlip'

interface KingsenPubProps extends PubProps<'kingsen'> {
  house: HouseRules['kingsen']
}

export default function KingsenPub({ sub, house, anim, actorName, canAct, onMove }: KingsenPubProps) {
  const strings = useStrings()
  const taskSips = strings.sips(house.slokken)
  const flip = useCardFlip(anim)
  const { game, task } = sub
  // De tekst hoort bij de kaart die er nu ligt; bij de volgende beurt mag hij weg.
  const rank = task?.rank ?? (game.pending ? game.currentCard?.rank : undefined)
  const kind = task ? taskKind(task.rank) : null

  return (
    <>
      <div className="flex items-center justify-center gap-5">
        <Card flip={flip} faceDown={flip === null} size={104} />
        <CupMeter sips={game.cup} kings={game.kingsDrawn} />
      </div>
      <div className="min-h-16 max-w-sm text-center" aria-live="polite">
        {rank && (
          <>
            <p className="text-xl font-black text-glow-soft">{strings.kingsen.card(rank, taskSips)[0]}</p>
            <p className="text-sm text-ivory">
              {rank === 13 && task ? strings.kingsen.lastKing(strings.sips(game.cup)) : strings.kingsen.card(rank, taskSips)[1]}
            </p>
          </>
        )}
      </div>
      <TableRules game={game} />

      <div className={ACTIONS}>
        <p className="text-center font-bold text-glow-soft">{strings.turnOf(actorName)}</p>
        {canAct && !task && !game.pending && (
          <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'FLIP' })}>
            {strings.flip}
          </button>
        )}
        {canAct && kind === 'drink' && (
          <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'DRINK' })}>
            {strings.kingsen.done}
          </button>
        )}
        {canAct && task && (kind === 'target' || kind === 'mate') && (
          <GiveGrid players={game.players} giverId={task.playerId} onGive={(targetId) => onMove({ t: 'GIVE', targetId })} />
        )}
        {canAct && kind === 'table' && <Losers key={game.drawIndex} taskSips={taskSips} players={game.players} onMove={onMove} />}
        {canAct && game.pending?.kind === 'cup' && (
          <div className="flex gap-2">
            {Array.from({ length: house.schenken }, (_, i) => i + 1).map((amount) => (
              <button
                key={amount}
                type="button"
                aria-label={strings.kaputt.pour(strings.sips(amount))}
                onClick={() => onMove({ t: 'FILL', amount })}
                className="flex-1 rounded-lg bg-beer py-3 text-lg font-bold text-night-950 active:scale-95"
              >
                {amount}
              </button>
            ))}
          </div>
        )}
        {canAct && game.pending?.kind === 'rule' && <NewRule key={game.drawIndex} onMove={onMove} />}
      </div>
    </>
  )
}

/** De tafel speelt de opdracht in het echt; hier tik je aan wie drinkt. */
function Losers({
  players,
  taskSips,
  onMove,
}: {
  players: PlayerProfile[]
  taskSips: string
  onMove: (move: Move) => void
}) {
  const strings = useStrings()
  const [ids, setIds] = useState<string[]>([])
  return (
    <>
      <div className={cn('grid gap-2', players.length > 4 ? 'grid-cols-3 text-sm' : 'grid-cols-2')}>
        {players.map((p) => {
          const on = ids.includes(p.id)
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => setIds(on ? ids.filter((id) => id !== p.id) : [...ids, p.id])}
              className={cn('truncate rounded-lg px-2 py-2.5 font-semibold', on ? 'bg-beer text-night-950' : 'bg-secondary text-ivory')}
            >
              {p.emoji} {p.name}
            </button>
          )
        })}
      </div>
      <button type="button" className={PRIMARY} onClick={() => onMove({ t: 'LOSERS', ids })}>
        {strings.kingsen.losers(ids.length, taskSips)}
      </button>
    </>
  )
}

function NewRule({ onMove }: { onMove: (move: Move) => void }) {
  const strings = useStrings()
  const [text, setText] = useState('')
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) onMove({ t: 'RULE', text })
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label={strings.kingsen.card(5, '')[0]}
        placeholder={strings.kingsen.rulePlaceholder}
        maxLength={MAX_RULE_LENGTH}
        className="rounded-lg border border-input bg-night-950/40 px-3 py-3 text-base text-ivory placeholder:text-muted-foreground"
      />
      <div className="flex gap-2">
        <button type="button" className={`${SECONDARY} flex-1`} onClick={() => onMove({ t: 'RULE', text: '' })}>
          {strings.kingsen.noRule}
        </button>
        <button type="submit" className={`${PRIMARY} flex-1`} disabled={!text.trim()}>
          {strings.kingsen.saveRule}
        </button>
      </div>
    </form>
  )
}
