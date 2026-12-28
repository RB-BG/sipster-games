// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import Coaster from '@/components/Coaster'
import RulesExplainer from '@/components/RulesExplainer'
import type { RuleConfig } from '@/engine/types'
import { PLAFOND } from '@/engine/validate'
import { useStrings } from '@/store/localeStore'

interface RulesEditorProps {
  rules: RuleConfig
  /** Alleen-lezen weergave (guests in de lobby). */
  disabled?: boolean
  onChange: (patch: Partial<RuleConfig>) => void
}

/** Stepper voor een numerieke regel. */
function Stepper({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center justify-between text-ivory">
      <span>{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={disabled || value <= min}
          onClick={() => onChange(value - 1)}
          className="size-8 rounded-lg bg-secondary text-secondary-foreground disabled:opacity-40"
        >
          −
        </button>
        <span className="w-6 text-center font-semibold">{value}</span>
        <button
          type="button"
          disabled={disabled || value >= max}
          onClick={() => onChange(value + 1)}
          className="size-8 rounded-lg bg-secondary text-secondary-foreground disabled:opacity-40"
        >
          +
        </button>
      </div>
    </div>
  )
}

/** De regelset-instellingen, gedeeld door de P2P-lobby en de hotseat-setup. */
export default function RulesEditor({ rules, disabled, onChange }: RulesEditorProps) {
  const strings = useStrings()
  return (
    <Coaster className="flex flex-col gap-3">
      <h2 className="text-sm text-muted-foreground">{strings.rulesTitle}</h2>

      <Stepper
        label={strings.ruleLabels.plafond}
        value={rules.plafond}
        min={PLAFOND.min}
        max={PLAFOND.max}
        disabled={disabled}
        onChange={(plafond) => onChange({ plafond })}
      />
      <label className="flex items-center justify-between text-ivory">
        <span>{strings.ruleLabels.klok}</span>
        <input
          type="checkbox"
          checked={rules.klok}
          disabled={disabled}
          onChange={(e) => onChange({ klok: e.target.checked })}
          className="size-6 accent-glow"
        />
      </label>

      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer">{strings.rulesExplainTitle}</summary>
        <div className="mt-2">
          <RulesExplainer />
        </div>
      </details>
    </Coaster>
  )
}
