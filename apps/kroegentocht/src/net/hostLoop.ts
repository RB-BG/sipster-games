// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { cryptoRunSource, type RunSource } from '@/engine/rng'
import { createRun, reduce, viewFor } from '@/engine/reducer'
import type { Command, Move, PlayerProfile, RuleConfig, RunState, ShopAction } from '@/engine/types'
import type { GameEvent, Intent } from '@/protocol/messages'
import { createClock } from './clock'
import type { HostTransport } from './transport'

const MAX_NAME_LENGTH = 24
const MAX_EMOJI_LENGTH = 16

/**
 * Vorm-check op berichten van buiten: de engine gaat uit van welgevormde
 * commands, dus een handgemaakt bericht met verkeerde veldtypes moet hier
 * stranden in plaats van als TypeError in de reducer.
 */
function wellFormed(intent: Intent): boolean {
  switch (intent.t) {
    case 'JOIN':
      return (
        typeof intent.profile === 'object' &&
        intent.profile !== null &&
        typeof intent.profile.id === 'string' &&
        intent.profile.id.length > 0 &&
        intent.profile.id.length <= 64 &&
        typeof intent.profile.name === 'string' &&
        typeof intent.profile.emoji === 'string'
      )
    case 'SET_RULES':
      return (
        typeof intent.rules === 'object' &&
        intent.rules !== null &&
        Number.isInteger(intent.rules.plafond) &&
        typeof intent.rules.klok === 'boolean' &&
        Array.isArray(intent.rules.pubs) &&
        typeof intent.rules.house === 'object'
      )
    case 'PLAY':
      return Number.isInteger(intent.step) && wellFormedMove(intent.move)
    case 'SHOP':
      return Number.isInteger(intent.step) && wellFormedAction(intent.action)
    case 'LEAVE':
    case 'START_GAME':
    case 'PAUSE':
    case 'RESUME':
    case 'END_GAME':
    case 'REQUEST_SYNC':
      return true
    case 'SKIP':
      return Number.isInteger(intent.step)
    case 'FINE':
      return Number.isInteger(intent.step) && typeof intent.targetId === 'string'
    default:
      // Onbekend berichttype: weigeren.
      return false
  }
}

/** De onderliggende spellen keuren de waarden; hier gaat het alleen om de vorm. */
function wellFormedMove(move: Move): boolean {
  if (typeof move !== 'object' || move === null) return false
  switch (move.t) {
    case 'ROLL':
    case 'STAND':
    case 'TURN65':
    case 'DRINK':
    case 'FLIP':
      return true
    case 'HOLD':
      return (move.dieId === 0 || move.dieId === 1) && typeof move.hold === 'boolean'
    case 'GIVE':
      return typeof move.targetId === 'string'
    case 'FILL':
      return Number.isInteger(move.amount)
    case 'GUESS':
      return Number.isInteger(move.rank)
    case 'LOSERS':
      return Array.isArray(move.ids) && move.ids.every((id) => typeof id === 'string')
    case 'RULE':
      return typeof move.text === 'string'
    case 'BET':
      return typeof move.suit === 'string' && Number.isInteger(move.sips)
    case 'DOUBLE':
      return typeof move.double === 'boolean'
    case 'ANSWER':
      return typeof move.choice === 'string'
    default:
      return false
  }
}

function wellFormedAction(action: ShopAction): boolean {
  if (typeof action !== 'object' || action === null) return false
  switch (action.t) {
    case 'BUY':
    case 'SELL':
      return typeof action.charm === 'string'
    case 'USE':
      return typeof action.charm === 'string' && (action.targetId === null || typeof action.targetId === 'string')
    case 'REROLL':
      return Number.isInteger(action.price)
    case 'READY':
      return true
    default:
      return false
  }
}

/** Neemt alleen de verwachte profielvelden over, met naam- en emoji-cap. */
function sanitizeProfile(profile: PlayerProfile): PlayerProfile {
  return {
    id: profile.id,
    name: profile.name.trim().slice(0, MAX_NAME_LENGTH),
    emoji: profile.emoji.slice(0, MAX_EMOJI_LENGTH),
  }
}

/**
 * De host is de enige bron van waarheid: intent binnen -> valideren ->
 * reducen -> events broadcasten, en elke speler zijn eigen weergave van de state. De host speelt zelf
 * mee via dispatchLocal, door exact hetzelfde codepad (loopback).
 */
export interface HostLoop {
  readonly state: RunState
  handleIntent(peerId: string | null, intent: Intent): void
  handleDisconnect(peerId: string): void
  /** Intent van de host zelf, zonder netwerk. */
  dispatchLocal(intent: Intent): void
  close(): void
}

export interface HostLoopOptions {
  /** De weergave voor de host zelf. */
  onState: (view: RunState) => void
  /** Ook de host-UI wil animaties en eigen ERRORs zien; broadcast bereikt hemzelf niet. */
  onEvent?: (event: GameEvent) => void
  /** De volledige state, om te bewaren. Nooit over het netwerk sturen. */
  onSave?: (state: RunState) => void
  /** Startregels, bv. de onthouden huisregels van de host. */
  rules?: RuleConfig
  /** Een bewaarde tocht hervatten in plaats van een nieuwe lobby. */
  resume?: RunState
  rng?: RunSource
}

/** Alle gasten zijn weg na een herstart; ze krijgen hun stoel terug via hun profiel-id. */
function resumed(saved: RunState, rng: RunSource): RunState {
  let state = saved
  for (const player of saved.players) {
    const connected = player.id === saved.hostId
    state = reduce(state, { t: 'SET_CONNECTED', playerId: player.id, connected }, rng).state
  }
  return state.paused ? state : reduce(state, { t: 'PAUSE' }, rng).state
}

export function createHostLoop(
  transport: HostTransport,
  hostProfile: PlayerProfile,
  { onState, onEvent, onSave, rules, resume, rng = cryptoRunSource() }: HostLoopOptions,
): HostLoop {
  let state = resume ? resumed(resume, rng) : createRun(hostProfile, rules)
  const clock = createClock((step) => apply({ t: 'TIMEOUT', step }, null))
  const peerToPlayer = new Map<string, string>()
  const playerToPeer = new Map<string, string>()
  onState(viewFor(state, state.hostId))

  function sendState(peerId: string, playerId: string): void {
    transport.send(peerId, { t: 'STATE', state: viewFor(state, playerId) })
  }

  function apply(cmd: Command, replyPeer: string | null): void {
    const result = reduce(state, cmd, rng)
    if (result.error) {
      if (replyPeer) transport.send(replyPeer, { t: 'ERROR', code: result.error })
      else onEvent?.({ t: 'ERROR', code: result.error })
      return
    }
    state = result.state
    for (const event of result.events) {
      transport.broadcast(event)
      onEvent?.(event)
    }
    // Geen broadcast: iedereen krijgt een eigen weergave zonder geheimen.
    for (const [peerId, playerId] of peerToPlayer) sendState(peerId, playerId)
    onState(viewFor(state, state.hostId))
    onSave?.(state)
    clock.sync(state)
  }

  function handleIntent(peerId: string | null, intent: Intent): void {
    // Een malformed of onverwacht bericht mag de host-loop nooit slopen:
    // weigeren met een nette ERROR in plaats van een uncaught exception
    // in de transport-datahandler.
    try {
      if (peerId !== null && !wellFormed(intent)) {
        transport.send(peerId, { t: 'ERROR', code: 'MALFORMED' })
        return
      }
      handle(peerId, intent)
    } catch {
      if (peerId) transport.send(peerId, { t: 'ERROR', code: 'MALFORMED' })
    }
  }

  function handle(peerId: string | null, intent: Intent): void {
    if (intent.t === 'JOIN') {
      if (peerId === null) return
      const profile = sanitizeProfile(intent.profile)
      // De host-stoel is nooit via het netwerk te claimen, en een stoel die
      // nog live op een andere peer zit evenmin (anders kaapt een guest
      // andermans identiteit, inclusief host-only rechten). Is de oude
      // verbinding dood (page-reload), dan mag dezelfde speler overnemen.
      // Eén stoel per peer: een tweede JOIN met een andere id is spam.
      const existing = peerToPlayer.get(peerId)
      const claimedPeer = playerToPeer.get(profile.id)
      if (
        profile.id === state.hostId ||
        (existing && existing !== profile.id) ||
        (claimedPeer && claimedPeer !== peerId && transport.isConnected(claimedPeer))
      ) {
        transport.send(peerId, { t: 'ERROR', code: 'ALREADY_JOINED' })
        return
      }
      if (state.players.some((p) => p.id === profile.id)) {
        // Reconnect van een bekende speler: online markeren en resyncen.
        if (claimedPeer && claimedPeer !== peerId) peerToPlayer.delete(claimedPeer)
        peerToPlayer.set(peerId, profile.id)
        playerToPeer.set(profile.id, peerId)
        apply({ t: 'SET_CONNECTED', playerId: profile.id, connected: true }, peerId)
        sendState(peerId, profile.id)
        return
      }
      // Nieuwe speler: pas na een geslaagde ADD_PLAYER mappen, anders blijft
      // een afgewezen joiner (bv. mid-game) spook-gemapt: hij zou state
      // kunnen opvragen en zijn latere disconnect vuurt een spook-error.
      const before = state
      apply({ t: 'ADD_PLAYER', profile }, peerId)
      if (state !== before) {
        peerToPlayer.set(peerId, profile.id)
        playerToPeer.set(profile.id, peerId)
        sendState(peerId, profile.id)
      }
      return
    }

    const playerId = peerId === null ? state.hostId : peerToPlayer.get(peerId)
    if (!playerId) {
      if (peerId) transport.send(peerId, { t: 'ERROR', code: 'UNKNOWN_PLAYER' })
      return
    }

    if (intent.t === 'REQUEST_SYNC') {
      if (peerId) sendState(peerId, playerId)
      return
    }
    if (intent.t === 'LEAVE') {
      forgetPeer(playerId)
      if (state.phase === 'lobby') {
        apply({ t: 'REMOVE_PLAYER', playerId }, peerId)
      } else {
        // Midden in een potje kan een speler niet uit de state; offline markeren
        // zodat de host die speler kan overslaan.
        apply({ t: 'SET_CONNECTED', playerId, connected: false }, peerId)
      }
      return
    }

    const hostOnly =
      intent.t === 'SET_RULES' ||
      intent.t === 'START_GAME' ||
      intent.t === 'SKIP' ||
      intent.t === 'FINE' ||
      intent.t === 'PAUSE' ||
      intent.t === 'RESUME' ||
      intent.t === 'END_GAME'
    if (hostOnly && playerId !== state.hostId) {
      if (peerId) transport.send(peerId, { t: 'ERROR', code: 'HOST_ONLY' })
      return
    }

    const cmd = intentToCommand(intent, playerId)
    if (cmd) apply(cmd, peerId)
  }

  function handleDisconnect(peerId: string): void {
    const playerId = peerToPlayer.get(peerId)
    if (!playerId) return
    forgetPeer(playerId)
    if (state.phase === 'lobby') {
      // In de lobby is weg gewoon weg.
      apply({ t: 'REMOVE_PLAYER', playerId }, null)
    } else {
      // Midden in een potje: offline markeren; de speler kan terugkomen.
      apply({ t: 'SET_CONNECTED', playerId, connected: false }, null)
    }
  }

  function forgetPeer(playerId: string): void {
    const peerId = playerToPeer.get(playerId)
    if (peerId) peerToPlayer.delete(peerId)
    playerToPeer.delete(playerId)
  }

  return {
    get state() {
      return state
    },
    handleIntent,
    handleDisconnect,
    dispatchLocal: (intent) => handleIntent(null, intent),
    close: () => {
      clock.stop()
      transport.close()
    },
  }
}

function intentToCommand(intent: Intent, playerId: string): Command | null {
  switch (intent.t) {
    case 'SET_RULES':
      return { t: 'SET_RULES', rules: intent.rules }
    case 'START_GAME':
      return { t: 'START_GAME', hotseat: false }
    case 'PLAY':
      return { t: 'PLAY', playerId, step: intent.step, move: intent.move }
    case 'SKIP':
      return { t: 'TIMEOUT', step: intent.step }
    case 'FINE':
      return { t: 'FINE', playerId: intent.targetId, step: intent.step }
    case 'SHOP':
      return { t: 'SHOP', playerId, step: intent.step, action: intent.action }
    case 'PAUSE':
      return { t: 'PAUSE' }
    case 'RESUME':
      return { t: 'RESUME' }
    case 'END_GAME':
      return { t: 'END_GAME' }
    default:
      return null
  }
}
