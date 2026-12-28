// Copyright © 2026 Kaputt Machen. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createLocaleStore } from '@sipster/core/localeStore'
import { locales, type Locale, type Strings } from '@/i18n/strings'

// De store-logica leeft in @sipster/core; hier alleen de kaputt-talen + namespace.
export const { useLocaleStore, useStrings } = createLocaleStore<Locale, Strings>(
  locales,
  'kaputt.locale',
  'nl',
)
