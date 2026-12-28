// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { create } from 'zustand'
import { createRun, reduce } from '@/engine/reducer'
import { cryptoRunSource } from '@/engine/rng'
import type { Anim, Command, ErrorCode, PlayerProfile, RuleConfig, RunState } from '@/engine/types'
import { saveRun } from '@/lib/storage'
import { createClock } from '@/net/clock'

/** Een animatie met een uniek nummer, zodat dezelfde worp twee keer ook twee keer rolt. */
export interface AnimRequest {
  id: number
  anim: Anim
}

/** Zo lang verklapt de UI de uitslag niet; net korter dan ANIM_DELAY_MS in de engine. */
export const ANIM_MS = 850

export type Screen = 'home' | 'setup' | 'host' | 'join' | 'rules'

interface GameStore {
  state: RunState | null
  /** Wat de UI rendert: loopt één animatie achter op `state`. */
  viewState: RunState | null
  screen: Screen
  animating: boolean
  anim: AnimRequest | null
  lastError: ErrorCode | null
  setScreen: (screen: Screen) => void
  startHotseat: (profiles: PlayerProfile[], rules: RuleConfig) => void
  resumeHotseat: (saved: RunState) => void
  dispatch: (cmd: Command) => void
  reset: () => void
}

// Hotseat: dit toestel is de host, dus de crypto-bron en de klok mogen hier draaien.
const rng = cryptoRunSource()
let animCounter = 0
let settleTimer: number | undefined

export const useGameStore = create<GameStore>((set, get) => {
  const clock = createClock((step) => get().dispatch({ t: 'TIMEOUT', step }))

  function open(state: RunState) {
    set({ state, viewState: state, animating: false, anim: null, lastError: null })
    saveRun(state)
    clock.sync(state)
  }

  return {
    state: null,
    viewState: null,
    screen: 'home',
    animating: false,
    anim: null,
    lastError: null,

    setScreen: (screen) => set({ screen }),

    startHotseat: (profiles, rules) => {
      let state = createRun(profiles[0], rules)
      for (const profile of profiles.slice(1)) {
        state = reduce(state, { t: 'ADD_PLAYER', profile }, rng).state
      }
      open(reduce(state, { t: 'START_GAME', hotseat: true }, rng).state)
    },

    // Op pauze openen: anders verlies je een beurt terwijl je nog zoekt waar je was.
    resumeHotseat: (saved) => open(saved.paused ? saved : reduce(saved, { t: 'PAUSE' }, rng).state),

    dispatch: (cmd) => {
      const { state } = get()
      if (!state) return
      const result = reduce(state, cmd, rng)
      if (result.error) {
        set({ lastError: result.error })
        return
      }
      const event = result.events.at(-1)
      if (event) {
        window.clearTimeout(settleTimer)
        settleTimer = window.setTimeout(
          () => set({ animating: false, viewState: get().state }),
          ANIM_MS,
        )
      }
      const animating = event !== undefined || get().animating
      set({
        state: result.state,
        viewState: animating ? get().viewState : result.state,
        anim: event ? { id: ++animCounter, anim: event.anim } : get().anim,
        animating,
        lastError: null,
      })
      saveRun(result.state)
      clock.sync(result.state)
    },

    reset: () => {
      clock.stop()
      window.clearTimeout(settleTimer)
      set({ state: null, viewState: null, screen: 'home', animating: false, anim: null, lastError: null })
    },
  }
})
