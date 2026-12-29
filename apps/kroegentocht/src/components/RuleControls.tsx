// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

interface StepperProps {
  label: string
  value: number
  min: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
}

/** Stepper voor een numerieke regel. */
export function Stepper({ label, value, min, max, disabled, onChange }: StepperProps) {
  const step = (delta: number, sign: string) => {
    const next = value + delta
    return (
      <button
        type="button"
        aria-label={`${label}: ${next}`}
        disabled={disabled || next < min || next > max}
        onClick={() => onChange(next)}
        className="size-10 rounded-lg bg-secondary text-lg text-secondary-foreground disabled:opacity-40"
      >
        {sign}
      </button>
    )
  }
  return (
    <div className="flex items-center justify-between gap-3 text-ivory">
      <span>{label}</span>
      <div className="flex shrink-0 items-center gap-2">
        {step(-1, '−')}
        <span className="w-6 text-center font-semibold">{value}</span>
        {step(1, '+')}
      </div>
    </div>
  )
}

interface ToggleProps {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

export function Toggle({ label, checked, disabled, onChange }: ToggleProps) {
  return (
    <label className="flex min-h-10 items-center justify-between gap-3 text-ivory has-disabled:opacity-60">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-6 shrink-0 accent-glow"
      />
    </label>
  )
}
