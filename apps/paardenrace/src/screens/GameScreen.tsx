// Copyright © 2026 Paardenrace. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'
import { Volume2, VolumeX, X } from 'lucide-react'
import Ambience from '@sipster/core/fx/Ambience'
import Confetti from '@sipster/core/fx/Confetti'
import CountUp from '@sipster/core/fx/CountUp'
import FxLayer from '@sipster/core/fx/FxLayer'
import Opening from '@sipster/core/fx/Opening'
import { suitSymbol } from '@sipster/core/cards/display'
import Card from '@/cards/Card'
import Coaster from '@/components/Coaster'
import PlayerChip from '@/components/PlayerChip'
import RaceTrack from '@/components/RaceTrack'
import { isWaitingFor, stake } from '@/engine/bets'
import { SUITS } from '@/engine/deck'
import type { GameState, PlayerState, Suit } from '@/engine/types'
import { changeOf } from '@/fx/changeOf'
import { useGameAdapter, type GameAdapter } from '@/hooks/useGameAdapter'
import { useWakeLock } from '@/hooks/useWakeLock'
import { hapticDeal } from '@/lib/haptics'
import { isMuted, playDeal, setMuted } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'

type Dispatch = GameAdapter['dispatch']

const PRIMARY =
  'rounded-lg bg-primary px-4 py-3 text-lg font-semibold text-primary-foreground btn-3d'
const SECONDARY =
  'rounded-lg bg-secondary px-4 py-3 font-semibold text-secondary-foreground btn-3d'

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

  if (!state) return null

  const waiting = state.players.filter((p) => isWaitingFor(state, p))
  // Hotseat: iedereen om de beurt op dit toestel. P2P: alleen jijzelf.
  const actor = waiting.find((p) => myPlayerId === null || p.id === myPlayerId)
  // Op één telefoon telt alleen wie hem nu in handen moet hebben.
  const highlighted = myPlayerId === null ? (actor ? [actor] : []) : waiting
  const flip = cardAnim
    ? { id: cardAnim.id, card: cardAnim.card, animSeed: cardAnim.animSeed }
    : null

  return (
    <>
      {/* Buiten <main>: die schudt, en dan zouden vaste lagen meeverspringen. */}
      <Ambience />
      <FxLayer view={state} diff={(before, after) => changeOf(before, after, strings)} />
      <Opening icon="🏇" title={strings.fx.opening} />
    <main className="relative flex h-dvh flex-col px-safe pt-safe pb-safe">
      <header className="flex items-center justify-between px-4 py-2">
        <div className="min-w-0">
          <h1 className="neon truncate font-bold">{strings.appName}</h1>
          <p className="text-xs text-muted-foreground">
            {strings.race(state.race)}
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

      <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto px-4 pb-2">
        <div className="flex flex-wrap justify-center gap-2">
          {state.players.map((player) => (
            <PlayerChip key={player.id} player={player} active={highlighted.includes(player)} />
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground">{strings.scoreLegend}</p>

        <RaceTrack state={state} />

        {state.phase !== 'betting' && (
          <div className="flex items-center gap-4">
            {/* Verbergen in plaats van unmounten: een remount zou de laatste flip opnieuw afspelen. */}
            <div className={cn(state.phase !== 'racing' && 'hidden')}>
              <Card flip={flip} faceDown={flip === null} size={104} onSettled={onRollSettled} />
            </div>
            <p className={cn('text-sm font-semibold text-ivory', state.phase === 'racing' && 'w-40')}>
              {animating
                ? strings.dealing
                : state.winner
                  ? strings.horseWins(strings.suitName(state.winner))
                  : state.lastMove
                    ? strings.moved(strings.suitName(state.lastMove.suit), state.lastMove.delta)
                    : strings.raceReady}
            </p>
          </div>
        )}
      </div>

      {!animating && state.phase !== 'ended' && (
        <section className="mx-auto flex w-full max-w-md flex-col gap-2 p-4">
          {lastError && <p className="text-center text-sm text-destructive">{strings.errors[lastError]}</p>}
          {state.phase === 'betting' && actor && (
            <BetPanel key={actor.id} state={state} player={actor} dispatch={dispatch} />
          )}
          {state.phase === 'racing' &&
            (isHost ? (
              <button type="button" onClick={() => dispatch({ t: 'FLIP_CARD' })} className={PRIMARY}>
                {state.sideDue ? strings.flipSide : strings.flipCard}
              </button>
            ) : (
              <Waiting text={strings.hostFlips} />
            ))}
          {state.phase === 'halfway' && actor?.bet && (
            <DoublePanel key={actor.id} player={actor} dispatch={dispatch} />
          )}
          {state.phase === 'payout' && actor && (
            <GivePanel key={actor.id} state={state} player={actor} dispatch={dispatch} />
          )}
          {state.phase !== 'racing' && !actor && waiting.length > 0 && (
            <Waiting text={strings.waitingFor(waiting.map((p) => p.name).join(', '))} />
          )}
          {isHost && !actor && waiting.length > 0 && (
            <button
              type="button"
              onClick={() => dispatch({ t: 'SKIP_WAITING' })}
              className="self-center px-3 py-1 text-xs text-muted-foreground active:text-ivory"
            >
              {strings.skipWaiting}
            </button>
          )}
          {state.phase === 'payout' &&
            !waiting.some((p) => p.connected) &&
            (isHost ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => dispatch({ t: 'END_GAME' })}
                  className={cn(SECONDARY, 'flex-1')}
                >
                  {strings.finishGame}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ t: 'NEXT_RACE' })}
                  className={cn(PRIMARY, 'flex-1')}
                >
                  {strings.nextRace}
                </button>
              </div>
            ) : (
              <Waiting text={strings.waitForHost} />
            ))}
        </section>
      )}

      {state.phase === 'ended' && <FinalScore players={state.players} onLeave={leave} />}
      {connection === 'reconnecting' && (
        <Overlay>
          <Coaster className="w-72 text-center">
            <p className="text-silk-soft">{strings.connectionLost}</p>
          </Coaster>
        </Overlay>
      )}
      {connection === 'closed' && (
        <Overlay>
          <Coaster className="flex w-72 flex-col gap-3 text-center">
            <p className="text-silk-soft">{strings.tableGone}</p>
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
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-plum-950/70 p-4">
      {children}
    </div>
  )
}

function Waiting({ text }: { text: string }) {
  return <p className="text-center text-sm text-muted-foreground">{text}</p>
}

/** Kies een paard en een inzet. */
function BetPanel({ state, player, dispatch }: { state: GameState; player: PlayerState; dispatch: Dispatch }) {
  const strings = useStrings()
  const [suit, setSuit] = useState<Suit | null>(null)
  const [sips, setSips] = useState(1)
  return (
    <>
      <p className="text-center font-bold text-silk-soft">{strings.betPrompt(player.name)}</p>
      <div className="grid grid-cols-4 gap-2">
        {SUITS.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={strings.suitName(s)}
            aria-pressed={suit === s}
            onClick={() => setSuit(s)}
            className={cn(
              'rounded-lg bg-card-face py-2 text-3xl leading-none active:scale-95',
              s === 'hearts' || s === 'diamonds' ? 'card-red' : 'card-black',
              suit === s ? 'ring-4 ring-silk' : suit && 'opacity-50',
            )}
          >
            {suitSymbol(s)}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label={strings.less}
          disabled={sips <= 1}
          onClick={() => setSips(sips - 1)}
          className="size-10 rounded-lg bg-secondary text-xl text-secondary-foreground disabled:opacity-40"
        >
          −
        </button>
        <span className="w-24 text-center text-lg font-bold text-ivory">{strings.sips(sips)}</span>
        <button
          type="button"
          aria-label={strings.more}
          disabled={sips >= state.rules.maxInzet}
          onClick={() => setSips(sips + 1)}
          className="size-10 rounded-lg bg-secondary text-xl text-secondary-foreground disabled:opacity-40"
        >
          +
        </button>
      </div>
      <button
        type="button"
        disabled={suit === null}
        onClick={() => suit && dispatch({ t: 'PLACE_BET', playerId: player.id, suit, sips })}
        className={cn(PRIMARY, 'disabled:opacity-50')}
      >
        {strings.placeBet}
      </button>
    </>
  )
}

/** Halverwege: verdubbelen of laten staan, met wat er op het spel staat. */
function DoublePanel({ player, dispatch }: { player: PlayerState; dispatch: Dispatch }) {
  const strings = useStrings()
  const bet = player.bet!
  const choose = (double: boolean) => dispatch({ t: 'CHOOSE_DOUBLE', playerId: player.id, double })
  return (
    <>
      <p className="text-center font-bold text-silk-soft">
        {strings.doublePrompt(player.name, strings.suitName(bet.suit))}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {[false, true].map((double) => {
          const sips = stake({ ...bet, doubled: double })
          return (
            <button
              key={String(double)}
              type="button"
              onClick={() => choose(double)}
              className={double ? PRIMARY : SECONDARY}
            >
              <span className="block">{double ? strings.doubleYes : strings.doubleNo}</span>
              <span className="block text-xs font-normal">{strings.atStake(sips * 2, sips)}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/** De winnaar verdeelt slokken: tik per slok, of alles in één keer. */
function GivePanel({ state, player, dispatch }: { state: GameState; player: PlayerState; dispatch: Dispatch }) {
  const strings = useStrings()
  const give = (targetPlayerId: string, amount: number) =>
    dispatch({ t: 'GIVE_SIPS', playerId: player.id, targetPlayerId, amount })
  return (
    <>
      <p className="text-center font-bold text-silk-soft">{strings.givePrompt(player.name, player.toGive)}</p>
      <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto">
        {state.players
          .filter((p) => p.id !== player.id)
          .map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-ivory">
                {p.emoji} {p.name}
              </span>
              <button
                type="button"
                onClick={() => give(p.id, 1)}
                className="rounded-lg bg-primary px-5 py-2 font-semibold text-primary-foreground btn-3d"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => give(p.id, player.toGive)}
                className="rounded-lg bg-secondary px-3 py-2 text-secondary-foreground btn-3d"
              >
                {strings.giveAll}
              </button>
            </li>
          ))}
      </ul>
    </>
  )
}

function FinalScore({ players, onLeave }: { players: PlayerState[]; onLeave: () => void }) {
  const strings = useStrings()
  const ranked = [...players].sort((a, b) => b.sipsTotal - a.sipsTotal)
  return (
    <Overlay>
      <Confetti seed={players.length} />
      <Coaster className="flex w-72 flex-col gap-3 text-center">
        <h2 className="text-lg font-bold text-silk-soft">{strings.finalTitle}</h2>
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
