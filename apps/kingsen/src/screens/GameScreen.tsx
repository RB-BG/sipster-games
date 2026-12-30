// Copyright © 2026 Kingsen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'
import { Volume2, VolumeX, X } from 'lucide-react'
import Ambience from '@sipster/core/fx/Ambience'
import Confetti from '@sipster/core/fx/Confetti'
import FxLayer from '@sipster/core/fx/FxLayer'
import Opening from '@sipster/core/fx/Opening'
import Coaster from '@/components/Coaster'
import CupMeter from '@/components/CupMeter'
import PlayerChip from '@/components/PlayerChip'
import Card from '@/cards/Card'
import { MAX_CUP_AMOUNT } from '@/engine/validate'
import { changeOf } from '@/fx/changeOf'
import { useGameAdapter } from '@/hooks/useGameAdapter'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useStrings } from '@/store/localeStore'
import { hapticDeal } from '@/lib/haptics'
import { isMuted, playDeal, setMuted } from '@/lib/sound'

type State = NonNullable<ReturnType<typeof useGameAdapter>['state']>
type Strings = ReturnType<typeof useStrings>
type Dispatch = ReturnType<typeof useGameAdapter>['dispatch']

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

  const [muted, setMutedState] = useState(isMuted)
  function toggleMuted() {
    setMuted(!muted)
    setMutedState(!muted)
  }

  // Slokken uitdelen: tik-modus (geven vs corrigeren) van de actieve speler/host.
  const [correctMode, setCorrectMode] = useState(false)

  if (!state) return null
  const ended = state.phase === 'ended'
  const canAct = (playerId: string) => myPlayerId === null || myPlayerId === playerId
  const actorId = state.pending?.playerId ?? state.turn?.playerId ?? null

  // Wie mag slokken uitdelen: de draaier (actieve speler) of de host.
  const step = state.rules.standaardSlokken
  const canAssign =
    state.phase === 'playing' &&
    (myPlayerId === null || isHost || myPlayerId === state.turn?.playerId)
  const assignSips = (targetId: string) =>
    dispatch({ t: 'ADD_SIPS', targetPlayerId: targetId, amount: correctMode ? -step : step })
  const heroFlip = cardAnim
    ? { id: cardAnim.id, card: cardAnim.card, animSeed: cardAnim.animSeed }
    : null

  const roleBadge = (playerId: string) =>
    state.activeRules
      .filter((r) => (r.rank === 11 || r.rank === 12) && r.byPlayerId === playerId)
      .map((r) => strings.roleBadge(r.rank))
      .join('')

  return (
    <>
      {/* Buiten <main>: die schudt, en dan zouden vaste lagen meeverspringen. */}
      <Ambience />
      <FxLayer view={state} diff={(before, after) => changeOf(before, after, strings)} />
      <Opening icon="👑" title={strings.fx.opening} />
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
        {state.players.map((player) => {
          const chip = (
            <PlayerChip
              player={player}
              active={player.id === state.turn?.playerId}
              roundSips={player.roundSips}
              badge={roleBadge(player.id)}
            />
          )
          // Tikbaar zolang de actieve speler/host slokken mag uitdelen.
          return canAssign ? (
            <button
              key={player.id}
              type="button"
              onClick={() => assignSips(player.id)}
              className="block rounded-xl active:scale-95"
              aria-label={strings.assignHint}
            >
              {chip}
            </button>
          ) : (
            <div key={player.id}>{chip}</div>
          )
        })}
      </div>
      <div className="flex items-center justify-center gap-2 pb-1 text-[10px] text-muted-foreground">
        <span>{strings.scoreLegend}</span>
        {canAssign && (
          <button
            type="button"
            onClick={() => setCorrectMode((c) => !c)}
            className={
              'rounded-full px-2 py-0.5 font-semibold ' +
              (correctMode ? 'bg-destructive/80 text-ivory' : 'bg-secondary text-secondary-foreground')
            }
          >
            {correctMode ? strings.assignTake(step) : strings.assignGive(step)}
          </button>
        )}
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-start gap-3 overflow-y-auto px-4 py-2">
        <Card flip={heroFlip} faceDown={heroFlip === null} size={128} onSettled={onRollSettled} />

        {!animating && state.currentCard && (
          <div className="text-center">
            <p className="text-xl font-bold text-cyan-soft">{strings.cardName(state.currentCard.rank)}</p>
            <p className="mx-auto max-w-xs text-sm text-ivory">
              {strings.cardInstruction(state.currentCard.rank)}
            </p>
          </div>
        )}

        <CupMeter sips={state.cup} kings={state.kingsDrawn} />

        {state.activeRules.length > 0 && <ActiveRules state={state} strings={strings} />}

        {connection === 'reconnecting' && (
          <Overlay>
            <Coaster className="w-72 text-center">
              <p className="text-cyan-soft">{strings.connectionLost}</p>
            </Coaster>
          </Overlay>
        )}
        {connection === 'closed' && (
          <Overlay>
            <Coaster className="flex w-72 flex-col gap-3 text-center">
              <p className="text-cyan-soft">{strings.tableGone}</p>
              <button
                type="button"
                onClick={leave}
                className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground btn-3d"
              >
                {strings.backHome}
              </button>
            </Coaster>
          </Overlay>
        )}

        {ended && <EndedOverlay />}
      </div>

      {!animating && !ended && (
        <section className="flex flex-col gap-2 p-4">
          {lastError && <p className="text-center text-sm text-destructive">{strings.errors[lastError]}</p>}
          {state.pending?.kind === 'cup' ? (
            <CupPour
              state={state}
              actorId={actorId}
              canAct={canAct}
              hostControls={isHost || myPlayerId === null}
              dispatch={dispatch}
            />
          ) : state.pending?.kind === 'rule' ? (
            <RuleInput
              state={state}
              actorId={actorId}
              canAct={canAct}
              hostControls={isHost || myPlayerId === null}
              dispatch={dispatch}
            />
          ) : (
            <FlipBar
              state={state}
              actorId={actorId}
              canAct={canAct}
              hostControls={isHost || myPlayerId === null}
              dispatch={dispatch}
            />
          )}
        </section>
      )}
    </main>
    </>
  )
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-night-950/70 p-4">
      {children}
    </div>
  )
}

function playerName(state: State, id: string | null): string {
  const p = state.players.find((pl) => pl.id === id)
  return p ? `${p.emoji} ${p.name}` : ''
}

/** De blijvende regels en rollen op tafel. */
function ActiveRules({ state, strings }: { state: State; strings: Strings }) {
  return (
    <Coaster className="w-full max-w-xs">
      <h2 className="mb-1 text-xs text-muted-foreground">{strings.activeRulesTitle}</h2>
      <ul className="flex flex-col gap-1 text-sm text-ivory">
        {state.activeRules.map((rule) => {
          const by = state.players.find((p) => p.id === rule.byPlayerId)
          // Vrije regel = eigen tekst; een rol (boer/vrouw) heeft geen tekst.
          const isFreeRule = rule.text.length > 0
          const label = isFreeRule ? rule.text : strings.cardName(rule.rank)
          return (
            <li key={rule.id} className="flex items-start gap-1.5">
              <span aria-hidden>{isFreeRule ? '📜' : strings.roleBadge(rule.rank)}</span>
              <span>
                {label}
                {by && <span className="text-muted-foreground"> ({by.emoji})</span>}
              </span>
            </li>
          )
        })}
      </ul>
    </Coaster>
  )
}

/** De actieve speler draait de volgende kaart; de rest wacht. */
function FlipBar({
  state,
  actorId,
  canAct,
  hostControls,
  dispatch,
}: {
  state: State
  actorId: string | null
  canAct: (id: string) => boolean
  hostControls: boolean
  dispatch: Dispatch
}) {
  const strings = useStrings()
  if (actorId === null) return null
  const mine = canAct(actorId)
  return (
    <>
      {mine ? (
        <button
          type="button"
          onClick={() => dispatch({ t: 'FLIP_CARD', playerId: actorId })}
          className="rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground btn-3d"
        >
          {strings.flipCard}
        </button>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          {strings.waitingForFlip(playerName(state, actorId))}
        </p>
      )}
      {hostControls && (
        <button
          type="button"
          onClick={() => dispatch({ t: 'FORFEIT_TURN' })}
          className="self-center text-xs text-muted-foreground active:text-ivory"
        >
          {strings.skipTurn}
        </button>
      )}
    </>
  )
}

/**
 * Host-noodrem bij een openstaande invoer: valt de pending speler weg, dan
 * kon niemand meer verder (FORFEIT_TURN was alleen via de FlipBar bereikbaar).
 */
function SkipPending({ dispatch }: { dispatch: Dispatch }) {
  const strings = useStrings()
  return (
    <button
      type="button"
      onClick={() => dispatch({ t: 'FORFEIT_TURN' })}
      className="self-center text-xs text-muted-foreground active:text-ivory"
    >
      {strings.skipTurn}
    </button>
  )
}

/** Koning: schenk slokken in het glas. */
function CupPour({
  state,
  actorId,
  canAct,
  hostControls,
  dispatch,
}: {
  state: State
  actorId: string | null
  canAct: (id: string) => boolean
  hostControls: boolean
  dispatch: Dispatch
}) {
  const strings = useStrings()
  const step = state.rules.standaardSlokken
  const [amount, setAmount] = useState(step)
  if (actorId === null) return null
  if (!canAct(actorId)) {
    return (
      <>
        <p className="text-center text-sm text-muted-foreground">
          {strings.waitingForFlip(playerName(state, actorId))}
        </p>
        {hostControls && <SkipPending dispatch={dispatch} />}
      </>
    )
  }
  return (
    <>
      <p className="text-center text-lg font-bold text-cyan-soft">{strings.pourPrompt}</p>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setAmount((a) => Math.max(step, a - step))}
          className="size-10 rounded-lg bg-secondary text-xl text-secondary-foreground disabled:opacity-40"
          disabled={amount <= step}
        >
          −
        </button>
        <span className="w-10 text-center text-2xl font-bold text-ivory">{amount}</span>
        <button
          type="button"
          onClick={() => setAmount((a) => Math.min(MAX_CUP_AMOUNT, a + step))}
          className="size-10 rounded-lg bg-secondary text-xl text-secondary-foreground disabled:opacity-40"
          disabled={amount + step > MAX_CUP_AMOUNT}
        >
          +
        </button>
      </div>
      <button
        type="button"
        onClick={() => dispatch({ t: 'ADD_TO_CUP', playerId: actorId, amount })}
        className="rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground btn-3d"
      >
        {strings.pour}
      </button>
    </>
  )
}

/** Rang 5: leg een nieuwe regel vast. */
function RuleInput({
  state,
  actorId,
  canAct,
  hostControls,
  dispatch,
}: {
  state: State
  actorId: string | null
  canAct: (id: string) => boolean
  hostControls: boolean
  dispatch: Dispatch
}) {
  const strings = useStrings()
  const [text, setText] = useState('')
  if (actorId === null) return null
  if (!canAct(actorId)) {
    return (
      <>
        <p className="text-center text-sm text-muted-foreground">
          {strings.waitingForFlip(playerName(state, actorId))}
        </p>
        {hostControls && <SkipPending dispatch={dispatch} />}
      </>
    )
  }
  return (
    <>
      <p className="text-center text-lg font-bold text-cyan-soft">{strings.ruleInputPrompt}</p>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={strings.rulePlaceholder}
        maxLength={80}
        className="rounded-lg border border-input bg-night-950/40 px-3 py-2 text-ivory placeholder:text-muted-foreground"
      />
      <button
        type="button"
        disabled={text.trim().length === 0}
        onClick={() => dispatch({ t: 'SET_RULE', playerId: actorId, text })}
        className="rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground btn-3d disabled:opacity-50"
      >
        {strings.saveRule}
      </button>
    </>
  )
}

/** Einde: het glas moet leeg, en de blijvende regels blijven nog even in beeld. */
function EndedOverlay() {
  const strings = useStrings()
  const { state, leave } = useGameAdapter()
  if (!state) return null
  return (
    <Overlay>
      <Confetti seed={state.cup} />
      <Coaster className="flex w-72 flex-col items-center gap-3 text-center">
        <h2 className="text-lg font-bold text-cyan-soft">{strings.finalTitle}</h2>
        <div className="text-5xl">👑🍺</div>
        <p className="text-xl font-bold text-ivory">{strings.drinkCup(state.cup)}</p>
        <button
          type="button"
          onClick={leave}
          className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground btn-3d"
        >
          {strings.backHome}
        </button>
      </Coaster>
    </Overlay>
  )
}
