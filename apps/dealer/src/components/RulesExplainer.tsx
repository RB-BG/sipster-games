// Copyright © 2026 Fuck the Dealer. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import RulesExplainerBase from '@sipster/core/RulesExplainer'
import { useStrings } from '@/store/localeStore'

/** Dunne adapter: de regel-uitleg komt uit de dealer-strings. */
export default function RulesExplainer() {
  const strings = useStrings()
  return <RulesExplainerBase entries={strings.rulesExplain} />
}
