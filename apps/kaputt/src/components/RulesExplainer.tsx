// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import RulesExplainerBase from '@sipster/core/RulesExplainer'
import { useStrings } from '@/store/localeStore'

/** Dunne adapter: de regel-uitleg komt uit de kaputt-strings. */
export default function RulesExplainer() {
  const strings = useStrings()
  return <RulesExplainerBase entries={strings.rulesExplain} />
}
