// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import type { GameId } from './types'

export interface NumberRule {
  min: number
  max: number
  default: number
}

/**
 * De huisregels per kroeg: een getal met grenzen, of aan/uit met zijn standaard. Het
 * scherm, de controle en de types volgen hieruit. Regels die niet in een kort bezoek om
 * de beurt passen (afslaan in Mexxen, bluffen en de bus in Bussen) staan er bewust niet in.
 */
export const HOUSE_RULES = {
  mexxen: {
    slokken: { min: 1, max: 5, default: 2 },
    // Los zijn het er 3; korter houdt het tempo erin.
    worpen: { min: 1, max: 3, default: 2 },
    tempo: false,
    omgekeerdeMex: false,
    ridder: true,
    dubbeleRidder: false,
    kampHoogste: true,
  },
  kaputt: {
    vullingen: { min: 1, max: 3, default: 1 },
    maxSlokken: { min: 2, max: 8, default: 5 },
  },
  vijveren: {
    // Met één beurt per bezoek komt zonder voorsprong bijna niemand in het water, en
    // juist die status moet door de andere kroegen sijpelen.
    voorsprong: { min: 0, max: 2, default: 1 },
    zelfMeedrinken: true,
  },
  dealer: {
    // Milder dan los (10 en 5): daar is een potje 52 kaarten, hier drink je ook elders.
    eersteGok: { min: 1, max: 10, default: 6 },
    tweedeGok: { min: 1, max: 10, default: 3 },
    missers: { min: 1, max: 6, default: 3 },
  },
  kingsen: {
    slokken: { min: 1, max: 5, default: 2 },
    // Los mag je tot 50 in het glas schenken.
    schenken: { min: 2, max: 8, default: 5 },
  },
  paardenrace: {
    maxInzet: { min: 1, max: 5, default: 3 },
    baankaart: { min: 0, max: 3, default: 1 },
  },
  bussen: {
    slokken: { min: 1, max: 3, default: 1 },
  },
} satisfies Record<GameId, Record<string, NumberRule | boolean>>

type Specs = typeof HOUSE_RULES
export type HouseRules = {
  [G in GameId]: { [K in keyof Specs[G]]: Specs[G][K] extends boolean ? boolean : number }
}

type LooseSpecs = Record<string, Record<string, NumberRule | boolean>>
type LooseValues = Record<string, Record<string, unknown> | undefined> | null | undefined

function fits(spec: NumberRule | boolean, value: unknown): boolean {
  if (typeof spec === 'boolean') return typeof value === 'boolean'
  return Number.isInteger(value) && (value as number) >= spec.min && (value as number) <= spec.max
}

/** Vult aan wat ontbreekt of niet klopt, zodat oude opgeslagen huisregels blijven werken. */
export function completeHouse(raw?: unknown): HouseRules {
  const values = raw as LooseValues
  return Object.fromEntries(
    Object.entries(HOUSE_RULES as LooseSpecs).map(([game, specs]) => [
      game,
      Object.fromEntries(
        Object.entries(specs).map(([key, spec]) => {
          const value = values?.[game]?.[key]
          return [key, fits(spec, value) ? value : typeof spec === 'boolean' ? spec : spec.default]
        }),
      ),
    ]),
  ) as HouseRules
}

export const DEFAULT_HOUSE = completeHouse()

export function validHouse(raw: unknown): raw is HouseRules {
  const values = raw as LooseValues
  return Object.entries(HOUSE_RULES as LooseSpecs).every(([game, specs]) =>
    Object.entries(specs).every(([key, spec]) => fits(spec, values?.[game]?.[key])),
  )
}

/** Wijkt deze kroeg af van de standaard? */
export function isCustom(house: HouseRules, game: GameId): boolean {
  const own = house[game] as Record<string, unknown>
  return Object.entries(DEFAULT_HOUSE[game]).some(([key, value]) => own[key] !== value)
}
