// Copyright © 2026 Vijveren. PolyForm Noncommercial License 1.0.0 (see LICENSE).

// De synth-engine leeft in @sipster/core; hier alleen de vijveren-namespace en de
// spel-eigen namen (gooien, verplaatsen) als aliassen op de neutrale core-tonen.
import { configureSound } from '@sipster/core/sound'

configureSound('vijveren.muted')

export { isMuted, setMuted, playDrink, playSlap } from '@sipster/core/sound'
export {
  playRattle as playRoll,
  playFanfare,
  playHorn as playMove,
} from '@sipster/core/sound'
