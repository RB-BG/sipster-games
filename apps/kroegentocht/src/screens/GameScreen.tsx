// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Pause, Volume2, VolumeX, X } from 'lucide-react'
import { StaticCard } from '@/cards/Card'
import Coaster from '@/components/Coaster'
import NewsList from '@/components/NewsList'
import PlayerChip from '@/components/PlayerChip'
import QrShare from '@/components/QrShare'
import SipLine, { CauseLine } from '@/components/SipLine'
import TableRules from '@/components/TableRules'
import { CHARMS } from '@/engine/charms'
import { roundSips, sipsByCause, statusesOf } from '@/engine/effects'
import { currentActor, stageOf } from '@/engine/reducer'
import { pubsUntilShop } from '@/engine/shop'
import { ROUNDS_PER_STAGE, type Card, type Move, type PlayerState, type RunState, type ShopAction } from '@/engine/types'
import Ambience from '@/fx/Ambience'
import ClockFx from '@/fx/ClockFx'
import Confetti from '@/fx/Confetti'
import CountUp from '@/fx/CountUp'
import FxLayer from '@/fx/FxLayer'
import { shake } from '@/fx/motion'
import { LAND_MS } from '@/dice/Dice'
import { useGameAdapter } from '@/hooks/useGameAdapter'
import { useWakeLock } from '@/hooks/useWakeLock'
import { hapticDeal, hapticDrink, hapticFanfare, hapticSlap } from '@/lib/haptics'
import { isMuted, playCoin, playDeal, playDrink, playFanfare, playKnock, playSlap, setMuted } from '@/lib/sound'
import { cn } from '@/lib/utils'
import BussenPub from '@/pubs/BussenPub'
import DealerPub from '@/pubs/DealerPub'
import KaputtPub from '@/pubs/KaputtPub'
import KingsenPub from '@/pubs/KingsenPub'
import MexxenPub from '@/pubs/MexxenPub'
import PaardenracePub from '@/pubs/PaardenracePub'
import { PRIMARY, SECONDARY } from '@/pubs/types'
import VijverenPub from '@/pubs/VijverenPub'
import { useStrings } from '@/store/localeStore'
import { SUITS } from '@sipster/core/cards/deck'
import type { AnimRequest } from '@/store/gameStore'
import Shop from './Shop'

/** Na de deuren: dan landt de opdracht. */
const SLAM_MS = 420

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

  const rollId = anim?.anim.kind === 'dice' ? animId : 0
  useEffect(() => {
    if (rollId === 0) return
    const timer = window.setTimeout(playKnock, LAND_MS)
    return () => window.clearTimeout(timer)
  }, [rollId])

  const introRound = state?.phase === 'intro' ? state.round : 0
  useEffect(() => {
    if (introRound === 0) return
    // De opdracht klapt op het scherm.
    const timer = window.setTimeout(() => {
      playSlap()
      hapticSlap()
      shake(9)
    }, SLAM_MS)
    return () => window.clearTimeout(timer)
  }, [introRound])

  const ended = state?.phase === 'ended'
  useEffect(() => {
    if (!ended) return
    playFanfare()
    hapticFanfare()
  }, [ended])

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
    <>
      {/* Buiten <main>: die schudt, en dan zouden vaste lagen meeverspringen. */}
      <Ambience />
      <FxLayer state={state} anim={anim} />
      {state.clock && !animating && !state.paused && (
        <ClockFx key={`panic-${state.step}`} ms={state.clock.ms} ticking={canAct} />
      )}
    <main className="relative mx-auto flex h-dvh max-w-2xl flex-col px-safe pt-safe pb-safe" data-phase={state.phase}>
      <header className="flex items-center justify-between gap-2 px-4 py-2">
        <div className="min-w-0">
          <h1 className="neon truncate font-bold">{running ? strings.games[state.current].pub : strings.appName}</h1>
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

      {state.phase === 'intro' && <Intro key={state.round} state={state} isHost={isHost} onGo={skip} />}
      {state.phase === 'settle' && (
        <Settle
          key={state.round}
          state={state}
          myPlayerId={myPlayerId}
          onShop={(playerId, action) => dispatch({ t: 'SHOP', playerId, step: state.step, action })}
          lastCard={anim?.anim.kind === 'card' ? anim.anim.card : null}
          onNext={isHost ? skip : undefined}
          onFine={isHost ? (playerId) => dispatch({ t: 'FINE', playerId, step: state.step }) : undefined}
        />
      )}
      {state.phase === 'playing' && (
        <div
          data-done={actorId === null || undefined}
          className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto px-4 pt-3 pb-4"
        >
          <Chips state={state} actorId={actorId} />
          {state.hint && canAct && (
            <p className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-glow-soft">
              🔍 {state.hint === 'low' ? strings.hintLow : strings.hintHigh}
            </p>
          )}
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
    </>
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
    case 'kingsen':
      return <KingsenPub sub={games.kingsen} house={state.rules.house.kingsen} {...props} />
    case 'paardenrace':
      return <PaardenracePub sub={games.paardenrace} {...props} />
    case 'bussen':
      return <BussenPub sub={games.bussen} {...props} />
  }
}

function Chips({ state, actorId }: { state: RunState; actorId: string | null }) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {state.players.map((player) => (
        <PlayerChip
          key={player.id}
          player={player}
          statuses={statusesOf(state, player.id)}
          active={player.id === actorId}
          roundSips={roundSips(state.sips, player.id)}
          compact={state.players.length > 4}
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
    <section className="flex min-h-0 flex-1 flex-col items-center justify-center-safe gap-5 overflow-x-hidden overflow-y-auto px-6 pb-4 text-center [@media(max-height:700px)]:gap-3">
      <div className="doors" aria-hidden>
        <span />
        <span />
      </div>
      {faster && <p className="animate-pulse text-2xl font-black text-signal">{strings.faster}</p>}
      <motion.span
        className="neon-ring text-6xl leading-none"
        aria-hidden
        initial={{ y: -120, rotate: -25, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.15 }}
      >
        {text.icon}
      </motion.span>
      <motion.h2
        className="neon text-4xl font-black uppercase"
        initial={{ scale: 3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16, ease: 'easeIn', delay: SLAM_MS / 1000 - 0.16 }}
      >
        {text.command}
      </motion.h2>
      <p className="text-ivory/85">{text.explain(state.rules.house)}</p>
      <Coaster className="w-full max-w-sm text-sm text-glow-soft">
        <Memory state={state} />
      </Coaster>
      <Chips state={state} actorId={null} />
      <NewsList news={state.news} players={state.players} />
      {isHost ? (
        <button type="button" onClick={onGo} className={cn(PRIMARY, 'beckon')}>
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
  const { mexxen, kaputt, vijveren, dealer, kingsen, paardenrace, bussen } = state.games!
  const nameOf = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? ''
  switch (state.current!) {
    case 'mexxen':
      return strings.memory.mexxen(mexxen.ridderId ? nameOf(mexxen.ridderId) : null, mexxen.rules.ridder)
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
    case 'kingsen': {
      const { cup, kingsDrawn, phase } = kingsen.game
      return strings.memory.kingsen(phase === 'ended' ? 0 : kingsDrawn, strings.sips(cup))
    }
    case 'paardenrace': {
      if (paardenrace.phase === 'betting' || paardenrace.phase === 'payout') return strings.memory.paardenrace(null)
      const [leader] = SUITS.toSorted((a, b) => paardenrace.horses[b] - paardenrace.horses[a])
      return strings.memory.paardenrace(strings.suitName(leader))
    }
    case 'bussen': {
      const flipped = bussen.pyramid?.flipIndex ?? 0
      // Een afgeronde piramide begint straks weer bij de eerste vraag.
      if (flipped >= 15) return strings.memory.bussen(0, 0)
      return strings.memory.bussen(bussen.turn?.questionIndex ?? 4, flipped)
    }
  }
}

const REVEAL_MS = 110

/** Afrekening: wie drinkt hoeveel, en waarom. */
function Settle({
  state,
  myPlayerId,
  onShop,
  lastCard,
  onNext,
  onFine,
}: {
  state: RunState
  myPlayerId: string | null
  onShop: (playerId: string, action: ShopAction) => void
  /** De laatst gedraaide kaart, want die verdwijnt anders meteen. */
  lastCard: Card | null
  /** Alleen de host. */
  onNext?: () => void
  onFine?: (playerId: string) => void
}) {
  const strings = useStrings()
  const kingsen = state.games!.kingsen.game
  const hasRules = kingsen.activeRules.length > 0
  const [shopping, setShopping] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const payouts = useRef(state.players.filter((p) => p.earned > 0).length)
  useEffect(() => {
    // Rinkelende munten, per uitbetaalde speler een toontje hoger.
    const timers = Array.from({ length: payouts.current }, (_, i) =>
      window.setTimeout(() => playCoin(i * 2), (i + 1) * REVEAL_MS),
    )
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [])
  const untilShop = pubsUntilShop(state.round)
  const me = state.players.find((p) => p.id === myPlayerId)
  const present = state.players.filter((p) => p.connected)
  const finish = () => {
    setShopping(false)
    if (me && !me.ready) onShop(me.id, { t: 'READY' })
  }
  if (shopping) {
    return (
      <Shop
        state={state}
        myPlayerId={myPlayerId}
        onAction={onShop}
        onBack={() => setShopping(false)}
        onDone={onNext ?? finish}
        doneLabel={onNext ? strings.nextPub : strings.shop.close}
        // De host telt zelf mee: die is klaar zodra hij doorgaat.
        readyCount={
          onNext && me
            ? strings.shop.readyCount(present.filter((p) => p.ready || p.id === me.id).length, present.length)
            : null
        }
      />
    )
  }

  /** Van droog naar nat, zodat de grootste drinker als laatste komt. */
  const delayOf = (i: number) => (revealed ? 0 : (drinkers.length - i) * REVEAL_MS)
  const drinkers = state.players
    .map((player) => ({ player, total: roundSips(state.sips, player.id) }))
    .sort((a, b) => b.total - a.total)
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3">
      <div className="flex items-center justify-center gap-3">
        {lastCard && <StaticCard card={lastCard} size={40} />}
        <h2 className="text-2xl font-black text-glow-soft">{strings.settleTitle}</h2>
      </div>
      {hasRules && (
        <div className="flex flex-col items-center gap-1.5">
          <TableRules game={kingsen} />
          {onFine && <p className="text-center text-xs text-balance text-muted-foreground">{strings.fineHint}</p>}
        </div>
      )}
      <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto p-1">
        {drinkers.map(({ player, total }, i) => (
          <motion.li
            key={player.id}
            initial={revealed ? false : { x: i % 2 ? 60 : -60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26, delay: delayOf(i) / 1000 }}
            className={cn('rounded-xl bg-card/80 px-3 py-2 text-ivory', total > 0 && total === drinkers[0].total && 'wettest')}
          >
            <div className="flex items-center gap-2 font-bold">
              <span className="min-w-0 flex-1 truncate">
                {player.emoji} {player.name}
              </span>
              {hasRules && onFine && (
                <button
                  type="button"
                  aria-label={strings.fine(player.name)}
                  aria-pressed={state.sips.some((s) => s.playerId === player.id && s.cause.kind === 'regel')}
                  onClick={() => {
                    onFine(player.id)
                    playDrink()
                    hapticDrink()
                  }}
                  className="rounded-lg bg-secondary px-3 py-1.5 text-sm active:scale-95 aria-pressed:bg-beer aria-pressed:text-night-950"
                >
                  📜 +1
                </button>
              )}
              <span className={total > 0 ? 'text-xl text-glow' : 'text-muted-foreground'}>
                {total > 0 ? <CountUp value={total} delay={delayOf(i)} format={strings.sips} /> : strings.dry}
              </span>
            </div>
            <p className="text-xs text-glow-soft">
              {player.earned > 0 && `+${player.earned} `}🪙 {strings.shop.purse(player.coins)}
              {player.charms.length > 0 && ` · ${player.charms.map((id) => CHARMS[id].icon).join(' ')}`}
            </p>
            <ul className="text-xs">
              {sipsByCause(state.sips, player.id).map((line, i) => (
                <li key={i}>
                  <CauseLine line={line} />
                </li>
              ))}
            </ul>
          </motion.li>
        ))}
      </ul>
      <NewsList news={state.news} players={state.players} />
      {untilShop > 0 && (
        <p className="text-center text-sm text-glow-soft">🏪 {strings.shop.opensIn(untilShop)}</p>
      )}
      {untilShop === 0 ? (
        <button type="button" onClick={() => {
            setRevealed(true)
            setShopping(true)
          }} className={me?.ready ? SECONDARY : PRIMARY}>
          🏪 {strings.shop.enter}
        </button>
      ) : (
        onNext && (
          <button type="button" onClick={onNext} className={PRIMARY}>
            {strings.nextPub}
          </button>
        )
      )}
      {!onNext && (untilShop > 0 || me?.ready) && (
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
  const richest = players.reduce((a, b) => (b.coins > a.coins ? b : a))
  const meanest = players.reduce((a, b) => (b.sipsDealt > a.sipsDealt ? b : a))
  return (
    <section className="flex flex-1 items-center justify-center p-4">
      <Confetti seed={rounds} />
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
        {richest.coins > 0 && <p className="text-sm text-ivory">🪙 {strings.shop.richest(richest.name, richest.coins)}</p>}
        <button type="button" onClick={onLeave} className={PRIMARY}>
          {strings.backHome}
        </button>
      </Coaster>
    </section>
  )
}
