// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { create } from 'zustand'
import { createGame, reduce } from '@/engine/reducer'
import { cryptoRollSource } from '@/engine/rng'
import type { Command, DicePair, ErrorCode, GameState, PlayerProfile, RuleConfig } from '@/engine/types'

/** Worp-animatie voor de Dice-component; landt op de host-authoritative waarde. */
export interface RollAnim {
  id: number
  dice: DicePair
  animSeed: number
}

export type Screen = 'home' | 'setup' | 'host' | 'join' | 'rules'

interface GameStore {
  state: GameState | null
  /**
   * Wat de UI rendert: loopt één animatie achter op `state`, zodat de
   * waterstand de uitslag niet verklapt terwijl de stenen nog rollen.
   */
  viewState: GameState | null
  screen: Screen
  /** true zolang de stenen nog rollen; UI verklapt de uitslag dan nog niet. */
  animating: boolean
  rollAnim: RollAnim | null
  lastError: ErrorCode | null
  setScreen: (screen: Screen) => void
  startHotseat: (profiles: PlayerProfile[], rules: RuleConfig) => void
  dispatch: (cmd: Command) => void
  onRollSettled: () => void
  reset: () => void
}

// Hotseat: dit toestel is de host, dus de crypto-bron mag hier draaien.
const rng = cryptoRollSource()
let animCounter = 0

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  viewState: null,
  screen: 'home',
  animating: false,
  rollAnim: null,
  lastError: null,

  setScreen: (screen) => set({ screen }),

  startHotseat: (profiles, rules) => {
    let state = createGame(profiles[0], rules)
    for (const profile of profiles.slice(1)) {
      state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
    }
    state = reduce(state, { t: 'START_GAME' }, rng).state
    set({
      state,
      viewState: state,
      animating: false,
      rollAnim: null,
      lastError: null,
    })
  },

  dispatch: (cmd) => {
    const { state, animating } = get()
    if (!state || animating) return
    const result = reduce(state, cmd, rng)
    if (result.error) {
      set({ lastError: result.error })
      return
    }

    let rollAnim = get().rollAnim
    let startsAnim = false
    for (const event of result.events) {
      if (event.t === 'DICE_ROLLED') {
        rollAnim = { id: ++animCounter, dice: event.dice, animSeed: event.animSeed }
        startsAnim = true
      }
    }

    set({
      state: result.state,
      // Tijdens een animatie blijft de weergave op de oude stand hangen.
      viewState: startsAnim ? get().viewState : result.state,
      lastError: null,
      rollAnim,
      animating: startsAnim,
    })
  },

  onRollSettled: () => set({ animating: false, viewState: get().state }),

  reset: () =>
    set({
      state: null,
      viewState: null,
      screen: 'home',
      animating: false,
      rollAnim: null,
      lastError: null,
    }),
}))
