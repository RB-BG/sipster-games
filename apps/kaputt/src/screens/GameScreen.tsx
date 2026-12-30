// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'
import { Volume2, VolumeX, X } from 'lucide-react'
import Ambience from '@sipster/core/fx/Ambience'
import Confetti from '@sipster/core/fx/Confetti'
import CountUp from '@sipster/core/fx/CountUp'
import FxLayer from '@sipster/core/fx/FxLayer'
import Opening from '@sipster/core/fx/Opening'
import BeerGlass from '@/components/BeerGlass'
import Coaster from '@/components/Coaster'
import PlayerChip from '@/components/PlayerChip'
import Die from '@/dice/Die'
import { changeOf } from '@/fx/changeOf'
import { useGameAdapter } from '@/hooks/useGameAdapter'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useStrings } from '@/store/localeStore'
import { hapticFanfare, hapticRoll } from '@/lib/haptics'
import { isMuted, playFanfare, playRoll, setMuted } from '@/lib/sound'

type State = NonNullable<ReturnType<typeof useGameAdapter>['state']>
type Dispatch = ReturnType<typeof useGameAdapter>['dispatch']

export default function GameScreen() {
  const strings = useStrings()
  const { state, myPlayerId, isHost, animating, rollAnim, lastError, connection, dispatch, onRollSettled, leave } =
    useGameAdapter()

  useWakeLock()
  useGameSounds(state, rollAnim?.id ?? 0)

  const [muted, setMutedState] = useState(isMuted)
  function toggleMuted() {
    setMuted(!muted)
    setMutedState(!muted)
  }

  // De laatst gekozen hoeveelheid blijft staan als startpunt voor het volgende glas.
  const [amount, setAmount] = useState(3)

  if (!state) return null
  const { pending, turn, rules } = state
  const ended = state.phase === 'ended'
  const actor = state.players.find((p) => p.id === turn?.playerId)
  const mine = myPlayerId === null || myPlayerId === actor?.id
  const pour = Math.min(amount, rules.maxSlokken)
  const showPreview = !animating && mine && pending?.kind === 'fill'

  return (
    <>
      {/* Buiten <main>: die schudt, en dan zouden vaste lagen meeverspringen. */}
      <Ambience />
      <FxLayer view={state} diff={(before, after) => changeOf(before, after, strings)} />
      <Opening icon="🍺" title={strings.fx.opening} />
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

      <div className="flex flex-wrap justify-center gap-2 px-4 pb-1">
        {state.players.map((player) => (
          <PlayerChip key={player.id} player={player} active={player.id === turn?.playerId} />
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-evenly gap-4 overflow-y-auto px-3 py-3">
        <section className="w-full max-w-md" aria-label={strings.glassesTitle}>
          <div className="flex items-end gap-1">
            {state.glasses.map((sips, i) => {
              const target = !animating && pending?.die === i + 1
              return (
                <BeerGlass
                  key={i}
                  number={i + 1}
                  sips={sips}
                  max={rules.maxSlokken}
                  preview={target && showPreview ? pour : 0}
                  highlight={target ? pending.kind : undefined}
                />
              )
            })}
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {strings.tableSummary(
              state.glasses.filter((sips) => sips > 0).length,
              state.glasses.reduce((sum, sips) => sum + sips, 0),
            )}
          </p>
        </section>

        <Die roll={rollAnim} initialValue={state.lastRoll ?? 1} onSettled={onRollSettled} />
      </div>

      {!ended && actor && turn && (
        <section className="flex min-h-60 flex-col justify-end gap-2 p-4">
          <p className="text-center text-sm text-ivory">
            <span className="font-semibold">
              {actor.emoji} {actor.name}
            </span>
            {' · '}
            {strings.fillProgress(turn.fills, rules.vullingenPerBeurt)}
          </p>
          {lastError && <p className="text-center text-sm text-destructive">{strings.errors[lastError]}</p>}
          {!animating && (
            <ActionBar
              state={state}
              actorId={actor.id}
              actorName={actor.name}
              mine={mine}
              pour={pour}
              setPour={setAmount}
              dispatch={dispatch}
            />
          )}
          {(isHost || myPlayerId === null) && (
            <div className="flex justify-center gap-6 pt-1 text-xs text-muted-foreground">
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
            <p className="text-beer-soft">{strings.connectionLost}</p>
          </Coaster>
        </Overlay>
      )}
      {connection === 'closed' && (
        <Overlay>
          <Coaster className="flex w-72 flex-col gap-3 text-center">
            <p className="text-beer-soft">{strings.tableGone}</p>
            <HomeButton leave={leave} />
          </Coaster>
        </Overlay>
      )}
    </main>
    </>
  )
}

/** Geluid en haptiek hangen aan viewState-wissels, dus precies op het zichtbare moment. */
function useGameSounds(state: State | null, animId: number) {
  useEffect(() => {
    if (animId === 0) return
    playRoll()
    hapticRoll()
  }, [animId])

  const ended = state?.phase === 'ended'
  useEffect(() => {
    if (!ended) return
    playFanfare()
    hapticFanfare()
  }, [ended])
}

/** Gooien, vullen of leegdrinken; toeschouwers zien wat de actieve speler moet doen. */
function ActionBar({
  state,
  actorId,
  actorName,
  mine,
  pour,
  setPour,
  dispatch,
}: {
  state: State
  actorId: string
  actorName: string
  mine: boolean
  pour: number
  setPour: (amount: number) => void
  dispatch: Dispatch
}) {
  const strings = useStrings()
  const { pending } = state

  if (pending === null) {
    if (!mine) return <Waiting text={strings.waitingForRoll(actorName)} />
    return (
      <PrimaryButton onClick={() => dispatch({ t: 'ROLL', playerId: actorId })}>{strings.roll}</PrimaryButton>
    )
  }

  if (pending.kind === 'drink') {
    const sips = state.glasses[pending.die - 1]
    if (!mine) return <Waiting text={strings.waitingForDrink(actorName, pending.die, sips)} />
    return (
      <>
        <p className="text-center text-lg font-bold text-signal">{strings.drinkPrompt(pending.die, sips)}</p>
        <PrimaryButton onClick={() => dispatch({ t: 'DRINK_GLASS', playerId: actorId })}>
          {strings.drinkDone}
        </PrimaryButton>
      </>
    )
  }

  if (!mine) return <Waiting text={strings.waitingForFill(actorName, pending.die)} />
  return (
    <>
      <p className="text-center text-lg font-bold text-beer-soft">{strings.fillPrompt(pending.die)}</p>
      <div className="flex items-center justify-center gap-3">
        <StepButton label={strings.less} disabled={pour <= 1} onClick={() => setPour(pour - 1)}>
          −
        </StepButton>
        <span className="w-24 text-center text-xl font-bold text-ivory">{strings.sips(pour)}</span>
        <StepButton
          label={strings.more}
          disabled={pour >= state.rules.maxSlokken}
          onClick={() => setPour(pour + 1)}
        >
          +
        </StepButton>
      </div>
      <PrimaryButton onClick={() => dispatch({ t: 'FILL_GLASS', playerId: actorId, amount: pour })}>
        {strings.fill}
      </PrimaryButton>
    </>
  )
}

function Waiting({ text }: { text: string }) {
  return <p className="py-3 text-center text-sm text-muted-foreground">{text}</p>
}

function PrimaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground btn-3d"
    >
      {children}
    </button>
  )
}

function StepButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: React.ReactNode
  label: string
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-11 rounded-lg bg-secondary text-xl text-secondary-foreground disabled:opacity-40"
    >
      {children}
    </button>
  )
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
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-brick-950/80 p-4">{children}</div>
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
        <h2 className="text-center text-lg font-bold text-beer-soft">{strings.finalTitle}</h2>
        <ol className="flex flex-col gap-1.5 text-sm text-ivory">
          {ranking.map((player) => (
            <li key={player.id} className="flex items-baseline gap-2">
              <span className="text-lg leading-none">{player.emoji}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>
              <span className="text-xs text-muted-foreground">{strings.glassesDrunk(player.glassesDrunk)}</span>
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
