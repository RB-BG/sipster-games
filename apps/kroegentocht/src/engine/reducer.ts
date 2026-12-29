// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { adapterFor } from './adapters'
import { earn, has, oncePerPub } from './charms'
import { bookFollowers, bookSips, effectsFor, toggleFine } from './effects'
import type { RunSource } from './rng'
import { closePub, shop, START_COINS } from './shop'
import type {
  Command,
  EngineEvent,
  ErrorCode,
  GameId,
  Move,
  PlayerProfile,
  PlayerState,
  RunState,
  SubStates,
} from './types'
import { DEFAULT_RULES, GAME_IDS, ROUNDS_PER_STAGE } from './types'
import { validateCommand } from './validate'

/** Iets langer dan de worp- of kaartanimatie; de stores laten de uitslag eerder zien. */
export const ANIM_DELAY_MS = 900
/** Voor wie weg is, speelt de app meteen door. */
const AWAY_MS = 1200
/** Eén telefoon: doorgeven en even kijken waar je bent. */
const PASS_PHONE_MS = 10_000
/** Charm: extra tijd. */
const EXTRA_MS = 5000
/** Spiekbriefje: tot en met deze kaart heet laag. */
const LOW_UNTIL = 8

export interface ReduceResult {
  state: RunState
  events: EngineEvent[]
  error?: ErrorCode
}

export function createRun(host: PlayerProfile, rules = DEFAULT_RULES): RunState {
  return {
    version: 0,
    phase: 'lobby',
    rules,
    hostId: host.id,
    hotseat: false,
    players: [newPlayer(host)],
    round: 0,
    current: null,
    bag: [],
    games: null,
    remaining: [],
    step: 0,
    clock: null,
    paused: false,
    sips: [],
    hexes: [],
    news: [],
    used: [],
    hint: null,
  }
}

export function isRunning(state: RunState): boolean {
  return state.phase === 'intro' || state.phase === 'playing' || state.phase === 'settle'
}

/** Etappe, 1-gebaseerd: elke etappe tikt de klok sneller. */
export function stageOf(round: number): number {
  return Math.floor((Math.max(1, round) - 1) / ROUNDS_PER_STAGE) + 1
}

/** Bedenktijd per keuze: 10 s in etappe 1, elke etappe een seconde minder, minimaal 4 s. */
export function thinkMs(round: number, hotseat: boolean): number {
  return Math.max(4, 11 - stageOf(round)) * 1000 + (hotseat ? PASS_PHONE_MS : 0)
}

export function currentActor(state: RunState): string | null {
  if (state.phase !== 'playing' || !state.current || !state.games) return null
  return adapterFor(state.current).actor(state.games[state.current], state.remaining)
}

/**
 * De tocht zoals één speler hem mag zien. Alles wat de host verlaat gaat hierdoorheen,
 * anders leest een speler met devtools de stapel of de volgende kroeg uit.
 */
export function viewFor(state: RunState, playerId: string): RunState {
  const view = structuredClone(state)
  view.bag = []
  if (currentActor(state) !== playerId) view.hint = null
  for (const player of view.players) if (player.id !== playerId) player.offer = []
  if (view.games) {
    for (const id of GAME_IDS) setSub(view.games, id, adapterFor(id).hide(view.games[id], playerId))
  }
  return view
}

/**
 * De enige plek waar RunState verandert. Puur gegeven de RunSource.
 * Bij een fout blijft de state onaangeroerd.
 */
export function reduce(state: RunState, cmd: Command, rng: RunSource): ReduceResult {
  const error = validateCommand(state, cmd)
  if (error) return { state, events: [], error }

  const draft = structuredClone(state)
  draft.version++
  let events: EngineEvent[] = []

  switch (cmd.t) {
    case 'ADD_PLAYER':
      draft.players.push(newPlayer(cmd.profile))
      break

    case 'REMOVE_PLAYER':
      draft.players = draft.players.filter((p) => p.id !== cmd.playerId)
      break

    case 'SET_RULES':
      draft.rules = cmd.rules
      break

    case 'START_GAME': {
      const profiles = draft.players.map(({ id, name, emoji }) => ({ id, name, emoji }))
      draft.hotseat = cmd.hotseat
      draft.games = Object.fromEntries(
        GAME_IDS.map((id) => [id, adapterFor(id).create(profiles, draft.rules.house[id], rng)]),
      ) as unknown as SubStates
      nextPub(draft, rng)
      break
    }

    case 'PLAY': {
      const played = play(draft, cmd.playerId, cmd.move, rng)
      if (typeof played === 'string') return { state, events: [], error: played }
      events = played
      break
    }

    case 'TIMEOUT':
      if (draft.phase === 'intro') enterPub(draft, rng)
      else if (draft.phase === 'settle') nextPub(draft, rng)
      else {
        const actor = currentActor(draft)!
        const move = adapterFor(draft.current!).autoMove(draft.games![draft.current!], actor, rng)
        const played = play(draft, actor, move, rng)
        if (typeof played === 'string') return { state, events: [], error: played }
        events = played
      }
      break

    case 'FINE':
      toggleFine(draft, cmd.playerId)
      break

    case 'SHOP': {
      const failed = shop(draft, cmd.playerId, cmd.action, rng)
      if (failed) return { state, events: [], error: failed }
      break
    }

    case 'PAUSE':
      draft.paused = true
      nextStep(draft)
      break

    case 'RESUME':
      draft.paused = false
      nextStep(draft)
      break

    case 'SET_CONNECTED': {
      draft.players.find((p) => p.id === cmd.playerId)!.connected = cmd.connected
      if (draft.games) {
        for (const id of GAME_IDS) {
          const sub = adapterFor(id).setConnected(draft.games[id], cmd.playerId, cmd.connected, rng)
          setSub(draft.games, id, sub)
        }
      }
      // Kwam of ging de speler op wie iedereen wacht, dan loopt de klok anders.
      if (currentActor(draft) === cmd.playerId) nextStep(draft)
      break
    }

    case 'END_GAME':
      draft.phase = 'ended'
      draft.paused = false
      nextStep(draft)
      break
  }

  return { state: draft, events }
}

function newPlayer(profile: PlayerProfile): PlayerState {
  return {
    ...profile,
    connected: true,
    sipsTotal: 0,
    sipsDealt: 0,
    coins: START_COINS,
    earned: 0,
    charms: [],
    offer: [],
    rerolls: 0,
    ready: false,
  }
}

function setSub(games: SubStates, id: GameId, sub: SubStates[GameId]): void {
  ;(games as Record<GameId, SubStates[GameId]>)[id] = sub
}

/** De gekozen kroegen in willekeurige volgorde, nooit beginnend met de vorige. */
function fillBag(pubs: GameId[], previous: GameId | null, rng: RunSource): GameId[] {
  const bag: GameId[] = []
  const pool = [...pubs]
  while (pool.length > 0) {
    const options = bag.length === 0 ? pool.filter((id) => id !== previous) : pool
    const id = options[rng.pick(options.length)]
    bag.push(id)
    pool.splice(pool.indexOf(id), 1)
  }
  // Een race duurt gemiddeld vier bezoeken, dus die kroeg zit er twee keer in, met minstens
  // twee andere ertussen. Anders zie je op een avond geen finish.
  const first = bag.indexOf('paardenrace')
  if (first < 0) return bag
  const spots = Array.from({ length: bag.length + 1 }, (_, i) => i).filter(
    (i) => (i <= first ? first - i : i - first - 1) >= 2 && !(i === 0 && previous === 'paardenrace'),
  )
  // Op een korte route is er niet altijd plek; daar kom je er vanzelf vaak genoeg.
  if (spots.length > 0) bag.splice(spots[rng.pick(spots.length)], 0, 'paardenrace')
  return bag
}

function nextPub(draft: RunState, rng: RunSource): void {
  if (draft.bag.length === 0) draft.bag = fillBag(draft.rules.pubs, draft.current, rng)
  draft.current = draft.bag.shift()!
  draft.round++
  draft.sips = []
  draft.used = []
  for (const player of draft.players) player.earned = 0
  draft.phase = 'intro'
  nextStep(draft)
}

function enterPub(draft: RunState, rng: RunSource): void {
  const start = (draft.round - 1) % draft.players.length
  const seats = [...draft.players.slice(start), ...draft.players.slice(0, start)]
  const order = seats.filter((p) => p.connected).map((p) => p.id)
  const id = draft.current!
  const visit = adapterFor(id).beginVisit(draft.games![id], order, draft.rules.house[id], rng)
  setSub(draft.games!, id, visit.state)
  draft.remaining = visit.remaining
  draft.phase = 'playing'
  if (currentActor(draft) === null) closePub(draft, rng)
  nextStep(draft)
}

function play(draft: RunState, playerId: string, move: Move, rng: RunSource): EngineEvent[] | ErrorCode {
  const id = draft.current!
  const adapter = adapterFor(id)
  const before = draft.games![id]
  const attempt = () => adapter.play(before, draft.remaining, playerId, move, draft.rules.house[id], rng)
  let result = attempt()
  if (typeof result === 'string') return result

  const player = draft.players.find((p) => p.id === playerId)!
  if (move.t === 'ROLL' && adapter.luck && oncePerPub(draft.used, player, 'steen')) {
    const second = attempt()
    if (typeof second !== 'string' && adapter.luck(before, second) > adapter.luck(before, result)) result = second
  }

  // Statussen gelden zoals ze waren vóór deze zet, dus eerst berekenen en dan pas opslaan.
  const effects = effectsFor(draft, id, result.facts)
  setSub(draft.games!, id, result.state)
  draft.remaining = result.remaining

  const firstSip = draft.sips.length
  for (const { playerId: drinker, amount, byId, ridder } of result.sips) {
    const cause = ridder ? { kind: 'ridder' as const, value: ridder } : { kind: 'game' as const, game: id }
    bookSips(draft, { playerId: drinker, amount, byId, cause })
  }
  for (const effect of effects) bookSips(draft, effect)
  bookFollowers(draft, firstSip)

  const fives = result.facts.filter((f) => (f.t === 'die' && f.value === 5) || (f.t === 'card' && f.card.rank === 5))
  if (has(player, 'vijf')) earn(player, fives.length)
  if (id === 'kaputt' && move.t === 'DRINK') {
    for (const p of draft.players) if (has(p, 'statiegeld')) earn(p, 2)
  }

  // Een steen vastzetten is nog geen beurt: de klok loopt gewoon door.
  if (move.t === 'HOLD') return []
  if (currentActor(draft) === null) closePub(draft, rng)
  nextStep(draft, result.anim ? ANIM_DELAY_MS : 0)
  return result.anim ? [{ t: 'ANIM', anim: result.anim }] : []
}

function nextStep(draft: RunState, delay = 0): void {
  draft.step++
  draft.hint = peek(draft)
  const ms = draft.paused ? null : clockMs(draft)
  draft.clock = ms === null ? null : { ms, delay }
}

function peek(state: RunState): RunState['hint'] {
  const actor = state.players.find((p) => p.id === currentActor(state))
  if (!has(actor, 'spiek')) return null
  const card = adapterFor(state.current!).nextCard?.(state.games![state.current!])
  return card ? (card.rank <= LOW_UNTIL ? 'low' : 'high') : null
}

function clockMs(state: RunState): number | null {
  // Titelkaart en afrekening hebben geen klok (geen actor): iedereen mag rustig lezen.
  const actor = state.players.find((p) => p.id === currentActor(state))
  if (!actor) return null
  if (!actor.connected) return AWAY_MS
  const id = state.current!
  if (adapterFor(id).untimed?.(state.games![id])) return null
  return state.rules.klok ? thinkMs(state.round, state.hotseat) + (has(actor, 'tijd') ? EXTRA_MS : 0) : null
}
