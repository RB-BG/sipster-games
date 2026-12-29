// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { useEffect } from 'react'
import { ArrowLeft, Check, ChevronDown } from 'lucide-react'
import { Stepper, Toggle } from '@/components/RuleControls'
import { DEFAULT_HOUSE, HOUSE_RULES, isCustom, type NumberRule } from '@/engine/house'
import { GAME_IDS, MIN_PUBS, type GameId, type RuleConfig } from '@/engine/types'
import { cn } from '@/lib/utils'
import { useStrings } from '@/store/localeStore'

const PRESETS: { key: 'all' | 'dice' | 'cards'; pubs: GameId[] }[] = [
  { key: 'all', pubs: GAME_IDS },
  { key: 'dice', pubs: ['mexxen', 'kaputt', 'vijveren'] },
  { key: 'cards', pubs: ['dealer', 'kingsen', 'paardenrace', 'bussen'] },
]

interface RouteScreenProps {
  rules: RuleConfig
  /** Alleen-lezen weergave (guests in de lobby). */
  disabled?: boolean
  onChange: (patch: Partial<RuleConfig>) => void
  onClose: () => void
}

/** Welke kroegen er op de route liggen, en per kroeg de huisregels. */
export default function RouteScreen({ rules, disabled, onChange, onClose }: RouteScreenProps) {
  const strings = useStrings()
  const { pubs, house } = rules
  const atMinimum = pubs.length <= MIN_PUBS

  // Het vorige scherm kan gescrold zijn; dit hoort bovenaan te beginnen.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  function toggle(id: GameId) {
    onChange({ pubs: GAME_IDS.filter((g) => (g === id ? !pubs.includes(g) : pubs.includes(g))) })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-safe">
      <header className="flex items-center gap-3">
        <button type="button" onClick={onClose} aria-label={strings.route.done}>
          <ArrowLeft className="size-5 text-muted-foreground" />
        </button>
        <h1 className="flex-1 text-xl font-bold text-ivory">{strings.route.title}</h1>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {strings.route.count(pubs.length)}
        </span>
      </header>

      {!disabled && (
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((preset) => {
            const active = preset.pubs.length === pubs.length && preset.pubs.every((id) => pubs.includes(id))
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ pubs: preset.pubs })}
                className={cn(
                  'rounded-full py-2 text-sm font-semibold',
                  active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground',
                )}
              >
                {strings.route.presets[preset.key]}
              </button>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {GAME_IDS.map((id) => {
          const on = pubs.includes(id)
          return (
            <button
              key={id}
              type="button"
              data-pub={id}
              aria-pressed={on}
              disabled={disabled || (on && atMinimum)}
              onClick={() => toggle(id)}
              className={cn('pub-tile', on && 'pub-tile-on')}
            >
              <span className="text-3xl leading-none" aria-hidden>
                {strings.games[id].icon}
              </span>
              <span className="min-w-0 flex-1 leading-tight font-bold">{strings.games[id].pub}</span>
              {on && <Check className="absolute top-1.5 right-1.5 size-4" aria-hidden />}
            </button>
          )
        })}
      </div>
      <p className="text-sm text-muted-foreground">
        {disabled ? strings.route.hostOnly : atMinimum ? strings.route.minimum(MIN_PUBS) : strings.route.hint}
      </p>

      <details className="group/adv">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg bg-secondary px-4 py-3 font-semibold text-secondary-foreground">
          {strings.route.advanced}
          <ChevronDown className="size-5 transition-transform group-open/adv:rotate-180" />
        </summary>
        <div className="mt-2.5 flex flex-col gap-2.5">
          <p className="text-sm text-muted-foreground">{strings.route.advancedHint}</p>
          {pubs.map((id) => (
            <PubRules key={id} id={id} rules={rules} disabled={disabled} onChange={(own) => onChange({ house: { ...house, [id]: own } })} />
          ))}
        </div>
      </details>

      <button
        type="button"
        onClick={onClose}
        className="btn-3d sticky bottom-[max(1rem,env(safe-area-inset-bottom))] mt-auto rounded-lg bg-primary px-8 py-3 text-lg font-semibold text-primary-foreground"
      >
        {strings.route.done}
      </button>
    </main>
  )
}

/** De huisregels van één kroeg; wat er te kiezen valt, staat in HOUSE_RULES. */
function PubRules({
  id,
  rules,
  disabled,
  onChange,
}: {
  id: GameId
  rules: RuleConfig
  disabled?: boolean
  onChange: (own: Record<string, number | boolean>) => void
}) {
  const strings = useStrings()
  const own = rules.house[id] as Record<string, number | boolean>
  const labels = strings.house[id] as Record<string, string>
  const custom = isCustom(rules.house, id)

  return (
    <details data-pub={id} className="group/pub pub-rules">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 font-bold text-ivory">
        <span className="text-xl leading-none" aria-hidden>
          {strings.games[id].icon}
        </span>
        <span className="flex-1">{strings.games[id].pub}</span>
        {custom && <span className="text-xs font-semibold text-glow-soft">{strings.route.custom}</span>}
        <ChevronDown className="size-5 shrink-0 transition-transform group-open/pub:rotate-180" />
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        {Object.entries(HOUSE_RULES[id] as Record<string, NumberRule | boolean>).map(([key, spec]) => {
          const change = (value: number | boolean) => onChange({ ...own, [key]: value })
          return typeof spec === 'boolean' ? (
            <Toggle
              key={key}
              label={labels[key]}
              checked={own[key] as boolean}
              // Zonder ridder valt er niets te verdubbelen.
              disabled={disabled || (key === 'dubbeleRidder' && !own.ridder)}
              onChange={change}
            />
          ) : (
            <Stepper key={key} label={labels[key]} value={own[key] as number} min={spec.min} max={spec.max} disabled={disabled} onChange={change} />
          )
        })}
        {custom && !disabled && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_HOUSE[id])}
            className="self-start py-1 text-sm text-glow-soft underline underline-offset-4"
          >
            {strings.route.reset}
          </button>
        )}
      </div>
    </details>
  )
}
