// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { Command, ErrorCode, RunState } from '@/engine/types'
import type { GuestStatus } from '@/net/transport'
import { useGameStore, type AnimRequest } from '@/store/gameStore'
import { useNetStore } from '@/store/netStore'

export interface GameAdapter {
  state: RunState | null
  /** null = hotseat: iedereen speelt op dit toestel. */
  myPlayerId: string | null
  isHost: boolean
  animating: boolean
  anim: AnimRequest | null
  lastError: ErrorCode | null
  /** Verbindingsstatus; hotseat is altijd 'idle'. */
  connection: GuestStatus | 'idle'
  dispatch: (cmd: Command) => void
  /** Alleen bij losse telefoons, om (opnieuw) mee te doen. */
  roomCode: string | null
  leave: () => void
}

/** Eén interface voor GameScreen, of het potje nu lokaal (hotseat) of P2P loopt. */
export function useGameAdapter(): GameAdapter {
  const net = useNetStore()
  const hot = useGameStore()

  if (net.role !== 'none') {
    return {
      state: net.viewState,
      myPlayerId: net.myPlayerId,
      isHost: net.role === 'host',
      animating: net.animating,
      anim: net.anim,
      lastError: net.lastError,
      connection: net.status,
      dispatch: net.sendCommand,
      roomCode: net.roomCode,
      leave: net.leave,
    }
  }

  return {
    state: hot.viewState,
    myPlayerId: null,
    isHost: true,
    animating: hot.animating,
    anim: hot.anim,
    lastError: hot.lastError,
    connection: 'idle',
    dispatch: hot.dispatch,
    roomCode: null,
    leave: hot.reset,
  }
}
