// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { RunState } from '@/engine/types'

/**
 * De spelklok. Loopt alleen op het toestel dat de state beheert; andere toestellen
 * tekenen alleen een balk. Elke stap heeft een eigen nummer, dus een klok die net te
 * laat afloopt wordt door de engine geweigerd.
 */
export function createClock(onTimeout: (step: number) => void) {
  let timer: ReturnType<typeof setTimeout> | null = null
  let step: number | null = null

  function stop() {
    if (timer !== null) clearTimeout(timer)
    timer = null
    step = null
  }

  return {
    sync(state: RunState) {
      if (state.clock && state.step === step) return
      stop()
      if (!state.clock) return
      step = state.step
      timer = setTimeout(() => onTimeout(state.step), state.clock.delay + state.clock.ms)
    },
    stop,
  }
}
