// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { DicePair } from './types'

/** Punten per worp; dubbel 5 is samen ook 10 en gaat daarom voor. */
export function scoreRoll([a, b]: DicePair): 0 | 1 | 2 | 3 {
  if (a === 5 && b === 5) return 3
  if (a + b === 10) return 2
  if (a === 5 || b === 5 || a + b === 5) return 1
  return 0
}
