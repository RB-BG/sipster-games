// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { adapterFor } from './adapters'
import { bookMate, bookSips, effectsFor, toggleFine } from './effects'
import type { RunSource } from './rng'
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
        GAME_IDS.map((id) => [id, adapterFor(id).create(profiles, rng)]),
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
  return { ...profile, connected: true, sipsTotal: 0, sipsDealt: 0 }
}

function setSub(games: SubStates, id: GameId, sub: SubStates[GameId]): void {
  ;(games as Record<GameId, SubStates[GameId]>)[id] = sub
}

/** Alle kroegen in willekeurige volgorde, nooit beginnend met de vorige. */
function fillBag(previous: GameId | null, rng: RunSource): GameId[] {
  const bag: GameId[] = []
  const pool = [...GAME_IDS]
  while (pool.length > 0) {
    const options = bag.length === 0 ? pool.filter((id) => id !== previous) : pool
    const id = options[rng.pick(options.length)]
    bag.push(id)
    pool.splice(pool.indexOf(id), 1)
  }
  // Een race duurt gemiddeld vier bezoeken, dus die kroeg zit er twee keer in, met minstens
  // twee andere ertussen. Anders zie je op een avond geen finish.
  const first = bag.indexOf('paardenrace')
  const spots = Array.from({ length: bag.length + 1 }, (_, i) => i).filter(
    (i) => (i <= first ? first - i : i - first - 1) >= 2 && !(i === 0 && previous === 'paardenrace'),
  )
  bag.splice(spots[rng.pick(spots.length)], 0, 'paardenrace')
  return bag
}

function nextPub(draft: RunState, rng: RunSource): void {
  if (draft.bag.length === 0) draft.bag = fillBag(draft.current, rng)
  draft.current = draft.bag.shift()!
  draft.round++
  draft.sips = []
  draft.phase = 'intro'
  nextStep(draft)
}

function enterPub(draft: RunState, rng: RunSource): void {
  const start = (draft.round - 1) % draft.players.length
  const seats = [...draft.players.slice(start), ...draft.players.slice(0, start)]
  const order = seats.filter((p) => p.connected).map((p) => p.id)
  const id = draft.current!
  const visit = adapterFor(id).beginVisit(draft.games![id], order, rng)
  setSub(draft.games!, id, visit.state)
  draft.remaining = visit.remaining
  draft.phase = 'playing'
  if (currentActor(draft) === null) draft.phase = 'settle'
  nextStep(draft)
}

function play(draft: RunState, playerId: string, move: Move, rng: RunSource): EngineEvent[] | ErrorCode {
  const id = draft.current!
  const result = adapterFor(id).play(draft.games![id], draft.remaining, playerId, move, rng)
  if (typeof result === 'string') return result

  // Statussen gelden zoals ze waren vóór deze zet, dus eerst berekenen en dan pas opslaan.
  const effects = effectsFor(draft, id, result.facts)
  setSub(draft.games!, id, result.state)
  draft.remaining = result.remaining

  const before = draft.sips.length
  for (const { playerId: drinker, amount, byId, ridder } of result.sips) {
    const cause = ridder ? { kind: 'ridder' as const, value: ridder } : { kind: 'game' as const, game: id }
    bookSips(draft, { playerId: drinker, amount, byId, cause })
  }
  for (const effect of effects) bookSips(draft, effect)
  bookMate(draft, before)

  // Een steen vastzetten is nog geen beurt: de klok loopt gewoon door.
  if (move.t === 'HOLD') return []
  if (currentActor(draft) === null) draft.phase = 'settle'
  nextStep(draft, result.anim ? ANIM_DELAY_MS : 0)
  return result.anim ? [{ t: 'ANIM', anim: result.anim }] : []
}

function nextStep(draft: RunState, delay = 0): void {
  draft.step++
  const ms = draft.paused ? null : clockMs(draft)
  draft.clock = ms === null ? null : { ms, delay }
}

function clockMs(state: RunState): number | null {
  // Titelkaart en afrekening hebben geen klok (geen actor): iedereen mag rustig lezen.
  const actor = state.players.find((p) => p.id === currentActor(state))
  if (!actor) return null
  if (!actor.connected) return AWAY_MS
  const id = state.current!
  if (adapterFor(id).untimed?.(state.games![id])) return null
  return state.rules.klok ? thinkMs(state.round, state.hotseat) : null
}
