// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import Coaster from '@/components/Coaster'
import { Stepper, Toggle } from '@/components/RuleControls'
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
      <Toggle label={strings.ruleLabels.klok} checked={rules.klok} disabled={disabled} onChange={(klok) => onChange({ klok })} />

      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer">{strings.rulesExplainTitle}</summary>
        <div className="mt-2">
          <RulesExplainer />
        </div>
      </details>
    </Coaster>
  )
}
