// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createStorage } from '@sipster/core/storage'
import { DEFAULT_RULES, type RuleConfig, type RunState } from '@/engine/types'

// De laad-/bewaarlogica leeft in @sipster/core; hier alleen de namespace + regels.
export const { loadProfile, saveProfile, newPlayerId, loadRules, saveRules } =
  createStorage<RuleConfig>({
    profileKey: 'kroegentocht.profile',
    rulesKey: 'kroegentocht.rules',
    defaultRules: DEFAULT_RULES,
  })

const RUN_KEY = 'kroegentocht.run'
/** Hoog dit op zodra RunState of een onderliggend spel van vorm verandert. */
const SCHEMA_VERSION = 3

/** Bewaart de lopende tocht op dit toestel; een afgeronde tocht wordt opgeruimd. */
export function saveRun(state: RunState): void {
  try {
    if (state.phase === 'ended') localStorage.removeItem(RUN_KEY)
    else if (state.phase !== 'lobby') {
      localStorage.setItem(RUN_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, state }))
    }
  } catch {
    // Opslag vol of geweigerd: hervatten kan dan niet, spelen wel.
  }
}

export function loadRun(): RunState | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as {
      schemaVersion: number
      state: RunState
    } | null
    return parsed?.schemaVersion === SCHEMA_VERSION ? parsed.state : null
  } catch {
    return null
  }
}
