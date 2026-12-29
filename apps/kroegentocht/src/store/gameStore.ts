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
const ANIM_MS = 850

/** Zo lang ligt de laatste worp of kaart van een kroeg er nog vóór de afrekening verschijnt. */
const LINGER_MS = 1500

/**
 * Laat na een animatie de uitslag zien. Een timer en geen animatie-callback: die loopt ook
 * door in een verborgen tab. Eindigt de kroeg met deze zet, dan is eerst de eindstand op
 * tafel te zien; anders is de beslissende worp weg op het moment dat hij landt.
 */
export function createReveal(
  latest: () => RunState | null,
  show: (view: RunState | null, animating: boolean) => void,
) {
  let timer: number | undefined
  const stop = () => window.clearTimeout(timer)
  return {
    stop,
    start() {
      stop()
      timer = window.setTimeout(() => {
        const state = latest()
        if (state?.phase !== 'settle') return show(state, false)
        show({ ...state, phase: 'playing' }, true)
        timer = window.setTimeout(() => show(latest(), false), LINGER_MS)
      }, ANIM_MS)
    },
  }
}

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

export const useGameStore = create<GameStore>((set, get) => {
  const reveal = createReveal(
    () => get().state,
    (viewState, animating) => set({ viewState, animating }),
  )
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
      if (event) reveal.start()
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
      reveal.stop()
      set({ state: null, viewState: null, screen: 'home', animating: false, anim: null, lastError: null })
    },
  }
})
