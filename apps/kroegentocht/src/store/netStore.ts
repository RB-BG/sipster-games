// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { create } from 'zustand'
import type { Command, ErrorCode, RunState, PlayerProfile, RuleConfig } from '@/engine/types'
import { useLocaleStore } from './localeStore'
import { loadRules, saveRules, saveRun } from '@/lib/storage'
import { createHostLoop, type HostLoop } from '@/net/hostLoop'
import { createGuestTransport, createHostTransport } from '@/net/peerTransport'
import type { GuestStatus, GuestTransport } from '@/net/transport'
import type { GameEvent, Intent } from '@/protocol/messages'
import { ANIM_MS, type AnimRequest } from './gameStore'

// Verbindingen zijn niet-serialiseerbaar; buiten de zustand-state houden.
let hostLoop: HostLoop | null = null
let guestTransport: GuestTransport | null = null
let visibilityHandler: (() => void) | null = null
let animCounter = 0
let settleTimer: number | undefined
// Rejoin na een page-reload: de host kan de oude verbinding nog open hebben.
let joinProfile: PlayerProfile | null = null
let joinRetries = 0
// Annulering: terug tikken tijdens 'connecting' verhoogt de teller, waarna een
// laat resolvend transport meteen wordt gesloten in plaats van de lobby te openen.
let connectGeneration = 0

interface NetStore {
  role: 'none' | 'host' | 'guest'
  status: GuestStatus | 'idle'
  roomCode: string | null
  netState: RunState | null
  /** Wat de game-UI rendert: loopt één animatie achter zodat niets verklapt wordt. */
  viewState: RunState | null
  /** Verbindingsfouten, al vertaald. */
  netError: string | null
  /** Afgewezen game-acties (engine ErrorCode). */
  lastError: ErrorCode | null
  myPlayerId: string | null
  animating: boolean
  anim: AnimRequest | null
  /** Met `resume` gaat een bewaarde tocht verder in plaats van een nieuwe lobby. */
  hostLobby(profile: PlayerProfile, resume?: RunState): Promise<void>
  joinLobby(roomCode: string, profile: PlayerProfile): Promise<void>
  sendIntent(intent: Intent): void
  sendCommand(cmd: Command): void
  setRules(rules: RuleConfig): void
  leave(): void
}

export const useNetStore = create<NetStore>((set, get) => {
  function handleGameEvent(event: GameEvent) {
    switch (event.t) {
      case 'STATE':
        set({
          netState: event.state,
          // Tijdens een animatie blijft de weergave op de oude stand hangen.
          viewState: get().animating ? (get().viewState ?? event.state) : event.state,
        })
        break
      case 'ANIM':
        // Een timer en geen animatie-callback: loopt ook door in een verborgen tab.
        window.clearTimeout(settleTimer)
        settleTimer = window.setTimeout(
          () => set({ animating: false, viewState: get().netState }),
          ANIM_MS,
        )
        set({ anim: { id: ++animCounter, anim: event.anim }, animating: true })
        break
      case 'ERROR':
        set({ lastError: event.code })
        // Rejoin-race na een reload: de host ziet onze oude verbinding nog open.
        if (event.code === 'ALREADY_JOINED' && get().netState === null && joinRetries < 3) {
          joinRetries++
          window.setTimeout(() => {
            if (get().role === 'guest' && get().netState === null && joinProfile) {
              guestTransport?.sendIntent({ t: 'JOIN', profile: joinProfile })
            }
          }, 4000)
        }
        break
    }
  }

  return {
    role: 'none',
    status: 'idle',
    roomCode: null,
    netState: null,
    viewState: null,
    netError: null,
    lastError: null,
    myPlayerId: null,
    animating: false,
    anim: null,

    hostLobby: async (profile, resume) => {
      const gen = ++connectGeneration
      set({ status: 'connecting', netError: null })
      try {
        const transport = await createHostTransport({
          onIntent: (peerId, intent) => hostLoop?.handleIntent(peerId, intent),
          onGuestDisconnect: (peerId) => hostLoop?.handleDisconnect(peerId),
        })
        if (gen !== connectGeneration) {
          // Geannuleerd (terug getikt): roomcode weer vrijgeven.
          transport.close()
          return
        }
        hostLoop = createHostLoop(transport, profile, {
          onState: (state) =>
            set({
              netState: state,
              viewState: get().animating ? (get().viewState ?? state) : state,
            }),
          onEvent: handleGameEvent,
          onSave: saveRun,
          // De huisregels van het vorige potje als startpunt van de lobby.
          rules: loadRules(),
          resume,
        })
        set({ role: 'host', status: 'open', roomCode: transport.roomCode, myPlayerId: profile.id })
      } catch {
        if (gen !== connectGeneration) return
        set({ status: 'idle', netError: useLocaleStore.getState().strings.net.hostFailed })
      }
    },

    joinLobby: async (roomCode, profile) => {
      const gen = ++connectGeneration
      set({ status: 'connecting', netError: null })
      try {
        const code = roomCode.trim().toUpperCase()
        joinProfile = profile
        joinRetries = 0
        const transport = await createGuestTransport(code, {
          onOpen: () => guestTransport?.sendIntent({ t: 'JOIN', profile }),
          onEvent: handleGameEvent,
          onStatus: (status) => {
            set({ status })
            if (status === 'closed') set({ netError: useLocaleStore.getState().strings.net.tableClosed })
          },
        })
        if (gen !== connectGeneration) {
          // Geannuleerd (terug getikt): de verbinding niet alsnog aannemen.
          transport.close()
          return
        }
        guestTransport = transport
        // Terug uit de achtergrond (scherm uit, tab-wissel): altijd even resyncen.
        visibilityHandler = () => {
          if (document.visibilityState === 'visible') {
            guestTransport?.sendIntent({ t: 'REQUEST_SYNC' })
          }
        }
        document.addEventListener('visibilitychange', visibilityHandler)
        // De uitnodigings-parameter is verbruikt; anders bounce je bij terug/verlaten
        // steeds opnieuw het join-formulier in.
        stripRoomParam()
        set({ role: 'guest', roomCode: code, myPlayerId: profile.id })
      } catch {
        if (gen !== connectGeneration) return
        set({ status: 'idle', netError: useLocaleStore.getState().strings.net.joinFailed })
      }
    },

    sendIntent: (intent) => {
      if (get().role === 'host') hostLoop?.dispatchLocal(intent)
      else guestTransport?.sendIntent(intent)
    },

    sendCommand: (cmd) => {
      const intent = commandToIntent(cmd)
      if (!intent) return

      set({ lastError: null })
      get().sendIntent(intent)
    },

    setRules: (rules) => {
      saveRules(rules)
      get().sendIntent({ t: 'SET_RULES', rules })
    },

    leave: () => {
      connectGeneration++
      joinProfile = null
      if (get().role === 'guest') guestTransport?.sendIntent({ t: 'LEAVE' })
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler)
        visibilityHandler = null
      }
      window.clearTimeout(settleTimer)
      guestTransport?.close()
      hostLoop?.close()
      guestTransport = null
      hostLoop = null
      set({
        role: 'none',
        status: 'idle',
        roomCode: null,
        netState: null,
        viewState: null,
        netError: null,
        lastError: null,
        myPlayerId: null,
        animating: false,
        anim: null,
      })
    },
  }
})

/** Haal ?room= uit de URL zonder navigatie; de invite is verbruikt. */
function stripRoomParam(): void {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('room')) return
  url.searchParams.delete('room')
  window.history.replaceState(null, '', url)
}

/** UI spreekt in Commands; op het netwerk gaan Intents (host bepaalt de speler-id). */
function commandToIntent(cmd: Command): Intent | null {
  switch (cmd.t) {
    case 'SET_RULES':
      return { t: 'SET_RULES', rules: cmd.rules }
    case 'START_GAME':
      return { t: 'START_GAME' }
    case 'PLAY':
      return { t: 'PLAY', step: cmd.step, move: cmd.move }
    case 'TIMEOUT':
      return { t: 'SKIP', step: cmd.step }
    case 'FINE':
      return { t: 'FINE', targetId: cmd.playerId, step: cmd.step }
    case 'SHOP':
      return { t: 'SHOP', step: cmd.step, action: cmd.action }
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
