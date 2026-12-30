// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useRef, useState } from 'react'
import { Droplet, Volume2, VolumeX, X } from 'lucide-react'
import Ambience from '@sipster/core/fx/Ambience'
import Confetti from '@sipster/core/fx/Confetti'
import CountUp from '@sipster/core/fx/CountUp'
import FxLayer from '@sipster/core/fx/FxLayer'
import Opening from '@sipster/core/fx/Opening'
import Coaster from '@/components/Coaster'
import WaterLadder from '@/components/WaterLadder'
import Dice from '@/dice/Dice'
import { POINTS_PER_LEVEL, type RollOutcome } from '@/engine/types'
import { changeOf } from '@/fx/changeOf'
import { useGameAdapter } from '@/hooks/useGameAdapter'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useStrings } from '@/store/localeStore'
import { hapticFanfare, hapticRoll } from '@/lib/haptics'
import { isMuted, playFanfare, playMove, playRoll, setMuted } from '@/lib/sound'

type State = NonNullable<ReturnType<typeof useGameAdapter>['state']>

export default function GameScreen() {
  const strings = useStrings()
  const { state, myPlayerId, isHost, animating, rollAnim, lastError, connection, dispatch, onRollSettled, leave } =
    useGameAdapter()

  useWakeLock()
  useGameSounds(state, rollAnim?.id ?? 0)

  // De achtergrond zakt mee: op je eigen toestel met jezelf, anders met wie gooit.
  const focusId = myPlayerId ?? state?.turn?.playerId
  const depth = state?.players.find((p) => p.id === focusId)?.level ?? 0
  useEffect(() => {
    document.documentElement.dataset.depth = String(depth)
    return () => {
      delete document.documentElement.dataset.depth
    }
  }, [depth])

  const [muted, setMutedState] = useState(isMuted)
  function toggleMuted() {
    setMuted(!muted)
    setMutedState(!muted)
  }

  if (!state) return null
  const { turn, lastOutcome } = state
  const ended = state.phase === 'ended'
  const actor = state.players.find((p) => p.id === turn?.playerId)
  const mine = myPlayerId === null || myPlayerId === actor?.id

  return (
    <>
      {/* Buiten <main>: die schudt, en dan zouden vaste lagen meeverspringen. */}
      <Ambience />
      <FxLayer view={state} diff={(before, after) => changeOf(before, after, strings)} />
      <Opening icon="🌊" title={strings.fx.opening} />
    <main className="relative flex h-dvh flex-col px-safe pt-safe pb-safe">
      <header className="flex items-center justify-between px-4 py-2">
        <div className="min-w-0">
          <h1 className="neon truncate font-bold">{strings.appName}</h1>
          <p className="text-xs text-muted-foreground">
            {strings.round(state.round)}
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

      <div className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-3 py-1">
        <WaterLadder players={state.players} activeId={turn?.playerId ?? null} />
        <Dice roll={rollAnim} initial={lastOutcome?.dice ?? [2, 3]} onSettled={onRollSettled} />
        <div className="min-h-20 w-full max-w-md" aria-live="polite">
          {!animating && lastOutcome && <Outcome state={state} outcome={lastOutcome} myPlayerId={myPlayerId} />}
        </div>
      </div>

      {!ended && actor && turn && (
        <section className="flex flex-col gap-2 px-4 pb-3 pt-1">
          <div className="flex items-center justify-center gap-2 text-sm text-ivory">
            <span className="max-w-40 truncate font-semibold">
              {actor.emoji} {actor.name}
            </span>
            <span role="img" aria-label={strings.pointsOf(turn.points, POINTS_PER_LEVEL)} className="flex gap-0.5">
              {Array.from({ length: POINTS_PER_LEVEL }, (_, i) => (
                <Droplet
                  key={i}
                  className={i < turn.points ? 'size-5 fill-reed text-reed' : 'size-5 text-ivory/40'}
                />
              ))}
            </span>
          </div>
          {lastError && <p className="text-center text-sm text-destructive">{strings.errors[lastError]}</p>}
          {mine ? (
            <button
              type="button"
              disabled={animating}
              onClick={() => dispatch({ t: 'ROLL', playerId: actor.id })}
              className="rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground btn-3d disabled:opacity-50"
            >
              {strings.roll}
            </button>
          ) : (
            <p className="py-3.5 text-center text-sm text-muted-foreground">{strings.waitingForRoll(actor.name)}</p>
          )}
          {isHost && (
            <div className="flex justify-center gap-6 text-xs text-muted-foreground">
              <button
                type="button"
                disabled={animating}
                onClick={() => dispatch({ t: 'FORFEIT_TURN' })}
                className="py-1 active:text-ivory"
              >
                {strings.skipTurn}
              </button>
              <button
                type="button"
                disabled={animating}
                onClick={() => dispatch({ t: 'END_GAME' })}
                className="py-1 active:text-ivory"
              >
                {strings.endGame}
              </button>
            </div>
          )}
        </section>
      )}

      {ended && <EndedOverlay state={state} leave={leave} />}
      {connection === 'reconnecting' && (
        <Overlay>
          <Coaster className="w-72 text-center">
            <p className="text-reed-soft">{strings.connectionLost}</p>
          </Coaster>
        </Overlay>
      )}
      {connection === 'closed' && (
        <Overlay>
          <Coaster className="flex w-72 flex-col gap-3 text-center">
            <p className="text-reed-soft">{strings.tableGone}</p>
            <HomeButton leave={leave} />
          </Coaster>
        </Overlay>
      )}
    </main>
    </>
  )
}

/** Verslag van de laatste worp: punten, wie er drinkt en wie er verplaatst. */
function Outcome({
  state,
  outcome,
  myPlayerId,
}: {
  state: State
  outcome: RollOutcome
  myPlayerId: string | null
}) {
  const strings = useStrings()
  const nameOf = (id: string) => state.players.find((p) => p.id === id)?.name ?? ''
  const roller = nameOf(outcome.playerId)

  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <p className={outcome.points > 0 ? 'font-bold text-reed-soft' : 'text-sm text-muted-foreground'}>
        {outcome.points > 0 ? strings.scored(roller, outcome.points) : strings.missed(roller)}
      </p>
      {outcome.drinks.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-1.5">
          {outcome.drinks.map(({ playerId, sips }) => (
            <li
              key={playerId}
              data-drink={sips}
              className={
                'rounded-full px-3 py-1 text-sm font-bold ' +
                (playerId === myPlayerId ? 'bg-lily text-moss-950' : 'bg-lily/20 text-lily')
              }
            >
              {nameOf(playerId)}: {strings.sips(sips)}
            </li>
          ))}
        </ul>
      )}
      {outcome.movedTo !== null && (
        <p className="text-sm text-ivory">
          {outcome.movedTo === 0 ? strings.leftOcean(roller) : strings.movedTo(roller, outcome.movedTo)}
          {outcome.oustedId && <> {strings.ousted(nameOf(outcome.oustedId))}</>}
        </p>
      )}
    </div>
  )
}

/** Geluid en haptiek hangen aan viewState-wissels, dus precies op het zichtbare moment. */
function useGameSounds(state: State | null, animId: number) {
  useEffect(() => {
    if (animId === 0) return
    playRoll()
    hapticRoll()
  }, [animId])

  const positions = state?.players.map((p) => p.level).join() ?? ''
  const prevPositions = useRef(positions)
  useEffect(() => {
    if (positions !== prevPositions.current) playMove()
    prevPositions.current = positions
  }, [positions])

  const ended = state?.phase === 'ended'
  useEffect(() => {
    if (!ended) return
    playFanfare()
    hapticFanfare()
  }, [ended])
}

function HomeButton({ leave }: { leave: () => void }) {
  const strings = useStrings()
  return (
    <button
      type="button"
      onClick={leave}
      className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground btn-3d"
    >
      {strings.backHome}
    </button>
  )
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-moss-950/80 p-4">{children}</div>
  )
}

/** Eindstand: wie dronk het meest. */
function EndedOverlay({ state, leave }: { state: State; leave: () => void }) {
  const strings = useStrings()
  const ranking = [...state.players].sort((a, b) => b.sipsTotal - a.sipsTotal)
  return (
    <Overlay>
      <Confetti seed={state.round} />
      <Coaster className="flex max-h-full w-80 flex-col gap-3 overflow-y-auto">
        <h2 className="text-center text-lg font-bold text-reed-soft">{strings.finalTitle}</h2>
        <ol className="flex flex-col gap-1.5 text-sm text-ivory">
          {ranking.map((player) => (
            <li key={player.id} className="flex items-baseline gap-2">
              <span className="text-lg leading-none">{player.emoji}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>
              <span className="text-xs text-muted-foreground">
                {player.laps > 0 ? strings.laps(player.laps) : strings.levels[player.level]}
              </span>
              <span className="font-bold">
                <CountUp value={player.sipsTotal} delay={400} format={strings.sips} />
              </span>
            </li>
          ))}
        </ol>
        <HomeButton leave={leave} />
      </Coaster>
    </Overlay>
  )
}
