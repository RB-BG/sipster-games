// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

// De synth-engine leeft in @sipster/core; hier alleen de kaputt-namespace en de
// spel-eigen namen (gooien) als aliassen op de neutrale core-tonen.
import { configureSound } from '@sipster/core/sound'

configureSound('kaputt.muted')

export { isMuted, setMuted, playDrink, playSlap } from '@sipster/core/sound'
export {
  playRattle as playRoll,
  playFanfare,
} from '@sipster/core/sound'
