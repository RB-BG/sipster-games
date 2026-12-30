// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'
import { Volume2, VolumeX, X } from 'lucide-react'
import Ambience from '@sipster/core/fx/Ambience'
import Confetti from '@sipster/core/fx/Confetti'
import CountUp from '@sipster/core/fx/CountUp'
import FxLayer from '@sipster/core/fx/FxLayer'
import Opening from '@sipster/core/fx/Opening'
import Card, { StaticCard } from '@/cards/Card'
import Coaster from '@/components/Coaster'
import PlayerChip from '@/components/PlayerChip'
import TableBoard from '@/components/TableBoard'
import type { GameState, PlayerState, Rank, TurnResult } from '@/engine/types'
import { changeOf } from '@/fx/changeOf'
import { useGameAdapter } from '@/hooks/useGameAdapter'
import { useWakeLock } from '@/hooks/useWakeLock'
import { hapticDeal, hapticFanfare } from '@/lib/haptics'
import { isMuted, playDeal, playFanfare, setMuted } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'

const PRIMARY =
  'rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground btn-3d'

export default function GameScreen() {
  const strings = useStrings()
  const { state, myPlayerId, isHost, animating, cardAnim, lastError, connection, dispatch, onRollSettled, leave } =
    useGameAdapter()

  useWakeLock()

  // Kaart-geluid bij een nieuwe reveal.
  const animId = cardAnim?.id ?? 0
  useEffect(() => {
    if (animId === 0) return
    playDeal()
    hapticDeal()
  }, [animId])

  // De deler moet drinken: fanfare. Pas na de flip, want viewState loopt achter.
  const turn = state?.table.length ?? 0
  const outcome = state?.lastResult?.outcome
  useEffect(() => {
    if (turn === 0 || !outcome || outcome === 'miss') return
    playFanfare()
    hapticFanfare()
  }, [turn, outcome])

  // De gekozen kaart hoort bij één gok; bij een nieuwe beurt of hint vervalt die.
  const guessKey = `${turn}-${state?.guesserId}-${state?.hint?.guess ?? ''}`
  const [selection, setSelection] = useState<{ key: string; rank: Rank } | null>(null)

  const [muted, setMutedState] = useState(isMuted)
  function toggleMuted() {
    setMuted(!muted)
    setMutedState(!muted)
  }

  if (!state) return null

  const nameOf = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? ''
  const guesserName = nameOf(state.guesserId)
  const guessing = state.phase === 'guessing' && !animating
  const myTurn = guessing && (myPlayerId === null || state.guesserId === myPlayerId)
  const selected = selection?.key === guessKey ? selection.rank : null
  const flip = cardAnim
    ? { id: cardAnim.id, card: cardAnim.card, animSeed: cardAnim.animSeed }
    : null

  return (
    <>
      {/* Buiten <main>: die schudt, en dan zouden vaste lagen meeverspringen. */}
      <Ambience />
      <FxLayer view={state} diff={(before, after) => changeOf(before, after, strings)} />
      <Opening icon="🎩" title={strings.fx.opening} />
    <main className="relative flex h-dvh flex-col px-safe pt-safe pb-safe">
      <header className="flex items-center justify-between px-4 py-2">
        <div className="min-w-0">
          <h1 className="neon truncate font-bold">{strings.appName}</h1>
          <p className="text-xs text-muted-foreground">
            {strings.cardsLeft(52 - state.table.length)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMuted}
            aria-label={muted ? strings.soundOn : strings.soundOff}
            className="rounded-full bg-white/10 p-2 text-muted-foreground active:scale-90"
          >
            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
          </button>
          <button
            type="button"
            onClick={leave}
            aria-label={strings.stopGame}
            className="rounded-full bg-white/10 p-2 text-muted-foreground active:scale-90"
          >
            <X className="size-5" />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto px-4 pt-1 pb-2">
        <div className="flex flex-wrap justify-center gap-2">
          {state.players.map((player) => (
            <PlayerChip
              key={player.id}
              player={player}
              active={player.id === state.guesserId}
              dealer={player.id === state.dealerId}
            />
          ))}
        </div>

        <div className="flex items-center gap-4">
          <Card flip={flip} faceDown={flip === null} size={104} onSettled={onRollSettled} />
          <div className="w-44 text-sm text-ivory" aria-live="polite">
            {animating ? (
              strings.dealing
            ) : state.lastResult ? (
              <ResultText result={state.lastResult} nameOf={nameOf} />
            ) : (
              strings.kickoff(nameOf(state.dealerId))
            )}
          </div>
        </div>

        <TableBoard
          table={state.table}
          hint={state.hint}
          selected={selected}
          onSelect={myTurn ? (rank) => setSelection({ key: guessKey, rank }) : undefined}
        />
        <p className="text-xs text-muted-foreground">
          {strings.missStreak(state.missStreak, state.rules.missers)}
        </p>
      </div>

      {guessing && (
        <section className="mx-auto flex w-full max-w-md flex-col gap-2 p-4">
          {lastError && <p className="text-center text-sm text-destructive">{strings.errors[lastError]}</p>}
          {myTurn ? (
            <>
              <p className="text-center font-bold text-bone-soft">
                {state.hint
                  ? strings.hintPrompt(guesserName, state.hint.direction, strings.rankName(state.hint.guess))
                  : strings.guessPrompt(guesserName)}
              </p>
              <button
                type="button"
                disabled={selected === null}
                onClick={() => {
                  if (selected === null || state.guesserId === null) return
                  dispatch({ t: 'GUESS', playerId: state.guesserId, rank: selected, turn })
                }}
                className={cn(PRIMARY, 'disabled:opacity-50')}
              >
                {selected === null ? strings.pickCard : strings.confirmGuess(strings.rankName(selected))}
              </button>
            </>
          ) : (
            <Watching state={state} guesserName={guesserName} />
          )}
          {isHost && (
            <div className="flex justify-center gap-4 text-xs text-muted-foreground">
              {!myTurn && (
                <button type="button" onClick={() => dispatch({ t: 'SKIP_TURN' })} className="py-1 active:text-ivory">
                  {strings.skipTurn}
                </button>
              )}
              <button type="button" onClick={() => dispatch({ t: 'END_GAME' })} className="py-1 active:text-ivory">
                {strings.endGame}
              </button>
            </div>
          )}
        </section>
      )}

      {state.phase === 'ended' && <FinalScore players={state.players} onLeave={leave} />}
      {connection === 'reconnecting' && (
        <Overlay>
          <Coaster className="w-72 text-center">
            <p className="text-bone-soft">{strings.connectionLost}</p>
          </Coaster>
        </Overlay>
      )}
      {connection === 'closed' && (
        <Overlay>
          <Coaster className="flex w-72 flex-col gap-3 text-center">
            <p className="text-bone-soft">{strings.tableGone}</p>
            <button type="button" onClick={leave} className={PRIMARY}>
              {strings.backHome}
            </button>
          </Coaster>
        </Overlay>
      )}
    </main>
    </>
  )
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-coal-950/70 p-4">
      {children}
    </div>
  )
}

function ResultText({ result, nameOf }: { result: TurnResult; nameOf: (id: string | null) => string }) {
  const strings = useStrings()
  const guesser = nameOf(result.guesserId)
  return (
    <>
      <p>
        {result.outcome === 'first'
          ? strings.firstRight(guesser)
          : result.outcome === 'second'
            ? strings.secondRight(guesser)
            : strings.missed(guesser)}
      </p>
      <p className="text-base font-bold text-bone-soft">
        {strings.drinks(nameOf(result.drinkerId), strings.sips(result.sips))}
      </p>
      {result.newDealerId && <p>🎩 {strings.newDealer(nameOf(result.newDealerId))}</p>}
    </>
  )
}

/** Voor wie niet raadt: de stand van de gok, en voor de deler de kaart zelf. */
function Watching({ state, guesserName }: { state: GameState; guesserName: string }) {
  const strings = useStrings()
  return (
    <div className="flex items-center justify-center gap-4">
      {state.peek && <StaticCard card={state.peek} size={88} />}
      <div className="text-sm text-muted-foreground">
        {state.peek && <p className="font-bold text-bone-soft">{strings.youDeal}</p>}
        <p>
          {state.hint
            ? strings.hintInfo(guesserName, state.hint.direction, strings.rankName(state.hint.guess))
            : strings.waitingForGuess(guesserName)}
        </p>
      </div>
    </div>
  )
}

function FinalScore({ players, onLeave }: { players: PlayerState[]; onLeave: () => void }) {
  const strings = useStrings()
  const ranked = [...players].sort((a, b) => b.sipsTotal - a.sipsTotal)
  return (
    <Overlay>
      <Confetti seed={players.length} />
      <Coaster className="flex w-72 flex-col gap-3 text-center">
        <h2 className="text-lg font-bold text-bone-soft">{strings.finalTitle}</h2>
        <ol className="flex flex-col gap-1 text-ivory">
          {ranked.map((p) => (
            <li key={p.id}>
              {p.emoji} {p.name}: <CountUp value={p.sipsTotal} delay={400} format={strings.sips} />
            </li>
          ))}
        </ol>
        <button type="button" onClick={onLeave} className={PRIMARY}>
          {strings.backHome}
        </button>
      </Coaster>
    </Overlay>
  )
}
