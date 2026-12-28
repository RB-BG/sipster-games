// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

// De synth-engine leeft in @sipster/core; hier alleen de kroegentocht-namespace en de
// spel-eigen namen (draaien, fanfare) als aliassen op de neutrale core-tonen.
import { configureSound } from '@sipster/core/sound'

configureSound('kroegentocht.muted')

export { isMuted, setMuted, playCoin, playDrink, playKnock, playSlap, playTick } from '@sipster/core/sound'
export {
  playRattle as playDeal,
  playFanfare,
  playHorn as playBluff,
} from '@sipster/core/sound'
