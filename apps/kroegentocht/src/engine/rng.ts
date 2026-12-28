// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { cryptoDeckSource, type DeckSource } from '@sipster/core/cards/deck'
import { randomInt } from '@sipster/core/cards/rng'
import { cryptoRollSource, type RollSource } from '@sipster/mexxen/engine/rng'

/** Eén bron voor alle spellen: stenen, kaarten en trekkingen. */
export interface RunSource extends DeckSource, RollSource {
  /** Uniform geheel getal in [0, n). */
  pick(n: number): number
}

/** Productie-bron: cryptografisch, alleen op de host gebruiken. */
export function cryptoRunSource(): RunSource {
  return { ...cryptoDeckSource(), roll: cryptoRollSource().roll, pick: randomInt }
}
