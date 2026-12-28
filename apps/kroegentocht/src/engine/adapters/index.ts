// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { GameId, SubStates } from '../types'
import { bussen } from './bussen'
import { dealer } from './dealer'
import { kaputt } from './kaputt'
import { kingsen } from './kingsen'
import { mexxen } from './mexxen'
import { paardenrace } from './paardenrace'
import type { Adapter } from './types'
import { vijveren } from './vijveren'

export const adapters: { [G in GameId]: Adapter<SubStates[G]> } = {
  mexxen,
  kaputt,
  vijveren,
  dealer,
  kingsen,
  paardenrace,
  bussen,
}

/**
 * De adapter bij een kroeg, met zijn eigen sub-state. TypeScript kan de koppeling
 * tussen id en state niet volgen zodra de id een variabele is; dit is de enige plek
 * die dat overbrugt.
 */
export function adapterFor(game: GameId): Adapter<SubStates[GameId]> {
  return adapters[game] as unknown as Adapter<SubStates[GameId]>
}
