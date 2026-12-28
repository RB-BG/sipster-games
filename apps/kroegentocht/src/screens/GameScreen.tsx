// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useState } from 'react'
import { Pause, Volume2, VolumeX, X } from 'lucide-react'
import Coaster from '@/components/Coaster'
import PlayerChip from '@/components/PlayerChip'
import QrShare from '@/components/QrShare'
import SipLine, { CauseLine } from '@/components/SipLine'
import { roundSips, sipsByCause, statusesOf } from '@/engine/effects'
import { currentActor, stageOf } from '@/engine/reducer'
import { ROUNDS_PER_STAGE, type Move, type PlayerState, type RunState } from '@/engine/types'
import { useGameAdapter } from '@/hooks/useGameAdapter'
import { useWakeLock } from '@/hooks/useWakeLock'
import { hapticDeal, hapticDrink, hapticFanfare } from '@/lib/haptics'
import { isMuted, playDeal, playDrink, playFanfare, setMuted } from '@/lib/sound'
import { cn } from '@/lib/utils'
import DealerPub from '@/pubs/DealerPub'
import KaputtPub from '@/pubs/KaputtPub'
import MexxenPub from '@/pubs/MexxenPub'
import { PRIMARY } from '@/pubs/types'
import VijverenPub from '@/pubs/VijverenPub'
import { useStrings } from '@/store/localeStore'
import type { AnimRequest } from '@/store/gameStore'

export default function GameScreen() {
  const strings = useStrings()
  const { state, myPlayerId, isHost, animating, anim, connection, roomCode, dispatch, leave } = useGameAdapter()
  useWakeLock()

  const animId = anim?.id ?? 0
  useEffect(() => {
    if (animId === 0) return
    playDeal()
    hapticDeal()
  }, [animId])

  // Pas na de animatie, want viewState loopt achter.
  const sipCount = state?.sips.length ?? 0
  useEffect(() => {
    if (sipCount === 0) return
    playDrink()
    hapticDrink()
  }, [sipCount])

  const introRound = state?.phase === 'intro' ? state.round : 0
  useEffect(() => {
    if (introRound === 0) return
    playFanfare()
    hapticFanfare()
  }, [introRound])

  // Elke kroeg zijn eigen licht en textuur.
  const current = state?.phase === 'ended' ? null : state?.current
  useEffect(() => {
    if (current) document.documentElement.dataset.game = current
    return () => {
      delete document.documentElement.dataset.game
    }
  }, [current])

  const [muted, setMutedState] = useState(isMuted)

  if (!state?.current) return null

  const actorId = currentActor(state)
  const canAct = !animating && !state.paused && actorId !== null && (myPlayerId === null || myPlayerId === actorId)
  const running = state.phase !== 'ended'
  const skip = () => dispatch({ t: 'TIMEOUT', step: state.step })
  const iconButton = 'rounded-full bg-white/10 p-2 text-muted-foreground active:scale-90'

  return (
    <main className="relative mx-auto flex h-dvh max-w-2xl flex-col px-safe pt-safe pb-safe" data-phase={state.phase}>
      <header className="flex items-center justify-between gap-2 px-4 py-2">
        <div className="min-w-0">
          <h1 className="truncate font-bold text-ivory">{running ? strings.games[state.current].pub : strings.appName}</h1>
          <p className="text-xs text-muted-foreground">{strings.roundLabel(stageOf(state.round), state.round)}</p>
        </div>
        <div className="flex items-center gap-2">
          {isHost && running && !state.paused && (
            <button type="button" onClick={() => dispatch({ t: 'PAUSE' })} aria-label={strings.pause} className={iconButton}>
              <Pause className="size-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMuted(!muted)
              setMutedState(!muted)
            }}
            aria-label={muted ? strings.soundOn : strings.soundOff}
            className={iconButton}
          >
            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
          </button>
          <button type="button" onClick={leave} aria-label={strings.stopGame} className={iconButton}>
            <X className="size-5" />
          </button>
        </div>
      </header>

      <div className={cn('mx-4 h-1.5 overflow-hidden rounded-full', state.clock && 'bg-white/10')}>
        {state.clock && !animating && (
          <div key={state.step} className="clock-bar h-full" style={{ animationDuration: `${state.clock.ms}ms` }} />
        )}
      </div>

      {state.phase === 'intro' && <Intro state={state} isHost={isHost} onGo={skip} />}
      {state.phase === 'settle' && <Settle state={state} isHost={isHost} onNext={skip} />}
      {state.phase === 'playing' && (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto px-4 pt-3 pb-4">
          <Chips state={state} actorId={actorId} />
          <Pub
            key={state.round}
            state={state}
            anim={anim}
            actorName={state.players.find((p) => p.id === actorId)?.name ?? ''}
            canAct={canAct}
            onMove={(move) => {
              if (actorId) dispatch({ t: 'PLAY', playerId: actorId, step: state.step, move })
            }}
          />
          <ul className="flex min-h-10 w-full max-w-md flex-col items-center text-xs text-ivory" aria-live="polite">
            {state.sips.slice(-2).map((entry, i) => (
              <li key={state.sips.length + i}>
                <SipLine entry={entry} players={state.players} />
              </li>
            ))}
          </ul>
          {isHost && !canAct && !animating && (
            <button type="button" onClick={skip} className="text-xs text-muted-foreground active:text-ivory">
              {strings.skipTurn}
            </button>
          )}
        </div>
      )}

      {state.phase === 'ended' && <FinalScore players={state.players} rounds={state.round} onLeave={leave} />}
      {state.paused && (
        <Overlay>
          <Coaster className="flex w-80 flex-col items-center gap-3 text-center">
            <h2 className="text-lg font-bold text-glow-soft">{strings.paused}</h2>
            {isHost && roomCode && (
              <>
                <p className="text-sm text-muted-foreground">{strings.rejoinHint}</p>
                <p className="text-3xl font-bold tracking-[0.3em] text-glow-soft">{roomCode}</p>
                <QrShare roomCode={roomCode} />
              </>
            )}
            {isHost ? (
              <>
                <button type="button" onClick={() => dispatch({ t: 'RESUME' })} className={`${PRIMARY} w-full`}>
                  {strings.resume}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ t: 'END_GAME' })}
                  className="py-1 text-sm text-muted-foreground active:text-ivory"
                >
                  {strings.endGame}
                </button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{strings.waitForHost}</p>
            )}
          </Coaster>
        </Overlay>
      )}
      {connection === 'reconnecting' && (
        <Overlay>
          <Coaster className="w-72 text-center">
            <p className="text-glow-soft">{strings.connectionLost}</p>
          </Coaster>
        </Overlay>
      )}
      {connection === 'closed' && (
        <Overlay>
          <Coaster className="flex w-72 flex-col gap-3 text-center">
            <p className="text-glow-soft">{strings.tableGone}</p>
            <button type="button" onClick={leave} className={PRIMARY}>
              {strings.backHome}
            </button>
          </Coaster>
        </Overlay>
      )}
    </main>
  )
}

function Pub({
  state,
  ...props
}: {
  state: RunState
  anim: AnimRequest | null
  actorName: string
  canAct: boolean
  onMove: (move: Move) => void
}) {
  const games = state.games!
  switch (state.current!) {
    case 'mexxen':
      return <MexxenPub sub={games.mexxen} {...props} />
    case 'kaputt':
      return <KaputtPub sub={games.kaputt} {...props} />
    case 'vijveren':
      return <VijverenPub sub={games.vijveren} {...props} />
    case 'dealer':
      return <DealerPub sub={games.dealer} {...props} />
  }
}

function Chips({ state, actorId }: { state: RunState; actorId: string | null }) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {state.players.map((player) => (
        <PlayerChip
          key={player.id}
          player={player}
          statuses={statusesOf(state.games, player.id)}
          active={player.id === actorId}
          roundSips={roundSips(state.sips, player.id)}
        />
      ))}
    </div>
  )
}

/** Titelkaart: één opdracht, en wat er van het vorige bezoek nog staat. */
function Intro({ state, isHost, onGo }: { state: RunState; isHost: boolean; onGo: () => void }) {
  const strings = useStrings()
  const text = strings.games[state.current!]
  const faster = state.round > 1 && (state.round - 1) % ROUNDS_PER_STAGE === 0
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
      {faster && <p className="animate-pulse text-2xl font-black text-signal">{strings.faster}</p>}
      <span className="text-7xl leading-none" aria-hidden>
        {text.icon}
      </span>
      <h2 className="text-4xl font-black text-ivory uppercase">{text.command}</h2>
      <p className="text-ivory/85">{text.explain}</p>
      <Coaster className="w-full max-w-sm text-sm text-glow-soft">
        <Memory state={state} />
      </Coaster>
      <Chips state={state} actorId={null} />
      {isHost ? (
        <button type="button" onClick={onGo} className={PRIMARY}>
          {strings.go}
        </button>
      ) : (
        <p className="text-sm text-muted-foreground">{strings.waitForHost}</p>
      )}
    </section>
  )
}

function Memory({ state }: { state: RunState }) {
  const strings = useStrings()
  const { mexxen, kaputt, vijveren, dealer } = state.games!
  const nameOf = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? ''
  switch (state.current!) {
    case 'mexxen':
      return strings.memory.mexxen(mexxen.ridderId ? nameOf(mexxen.ridderId) : null)
    case 'kaputt':
      return strings.memory.kaputt(
        kaputt.glasses.filter((g) => g > 0).length,
        strings.sips(kaputt.glasses.reduce((a, b) => a + b, 0)),
      )
    case 'vijveren':
      return strings.memory.vijveren(
        vijveren.players.filter((p) => p.level > 0).map((p) => `${p.name} (${strings.levels[p.level]})`),
      )
    case 'dealer':
      return strings.memory.dealer(nameOf(dealer.dealerId), 52 - dealer.table.length)
  }
}

/** Afrekening: wie drinkt hoeveel, en waarom. */
function Settle({ state, isHost, onNext }: { state: RunState; isHost: boolean; onNext: () => void }) {
  const strings = useStrings()
  const drinkers = state.players
    .map((player) => ({ player, total: roundSips(state.sips, player.id) }))
    .sort((a, b) => b.total - a.total)
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3">
      <h2 className="text-center text-2xl font-black text-glow-soft">{strings.settleTitle}</h2>
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {drinkers.map(({ player, total }) => (
          <li key={player.id} className="rounded-xl bg-card/80 px-3 py-2 text-ivory">
            <p className="flex items-center justify-between font-bold">
              <span>
                {player.emoji} {player.name}
              </span>
              <span className={total > 0 ? 'text-xl text-glow' : 'text-muted-foreground'}>
                {total > 0 ? strings.sips(total) : strings.dry}
              </span>
            </p>
            <ul className="text-xs">
              {sipsByCause(state.sips, player.id).map((line, i) => (
                <li key={i}>
                  <CauseLine line={line} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {isHost ? (
        <button type="button" onClick={onNext} className={PRIMARY}>
          {strings.nextPub}
        </button>
      ) : (
        <p className="text-center text-sm text-muted-foreground">{strings.waitForHost}</p>
      )}
    </section>
  )
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-night-950/80 p-4">
      {children}
    </div>
  )
}

function FinalScore({ players, rounds, onLeave }: { players: PlayerState[]; rounds: number; onLeave: () => void }) {
  const strings = useStrings()
  const ranked = [...players].sort((a, b) => b.sipsTotal - a.sipsTotal)
  const meanest = players.reduce((a, b) => (b.sipsDealt > a.sipsDealt ? b : a))
  return (
    <section className="flex flex-1 items-center justify-center p-4">
      <Coaster className="flex w-80 flex-col gap-3 text-center">
        <h2 className="text-lg font-bold text-glow-soft">{strings.finalTitle(rounds)}</h2>
        <ol className="flex flex-col gap-1 text-ivory">
          {ranked.map((p) => (
            <li key={p.id}>
              {p.emoji} {p.name}: {strings.sips(p.sipsTotal)}
            </li>
          ))}
        </ol>
        {ranked[0].sipsTotal > 0 && <p className="text-sm text-ivory">🏆 {strings.wettest(ranked[0].name)}</p>}
        {meanest.sipsDealt > 0 && (
          <p className="text-sm text-ivory">
            😈 {strings.meanest(meanest.name, strings.sips(meanest.sipsDealt))}
          </p>
        )}
        <button type="button" onClick={onLeave} className={PRIMARY}>
          {strings.backHome}
        </button>
      </Coaster>
    </section>
  )
}
