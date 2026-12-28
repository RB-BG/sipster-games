# Kaputt Machen: project-configuratie

Webbased versie van het dobbel-borrelspel Kaputt Machen (ook "Evil Six"): zes glazen, één dobbelsteen. Leeg glas gegooid is vullen, vol glas gegooid is leegdrinken. P2P multiplayer, 2.5D-dobbelsteen, mobile-first, meertalige UI (NL + EN). De schil is geforkt van Kingsen, de dobbelsteen van Mexxen.

## Plan & voortgang

Zie `docs/plan.md`. Werk per feature op een eigen branch en rond volledig af (lint/build/test groen + commit + merge naar main met `--no-ff`) voor je aan het volgende begint.

**De spelregels in `docs/kaputt-regels.md` zijn de bron van waarheid voor de engine.** De bronpagina laat gaten open; onze keuzes staan onderaan dat document.

## Git-regels

- Committen en pushen mag alleen naar déze repo (sipster-games). Nooit naar andere repositories.
- Geen directe commits op `main`; werk op feature branches en merge met `--no-ff`.
- Nooit force pushen zonder te vragen. Nooit bestanden verwijderen zonder bevestiging.
- Conventional commits met emoji: ✨ feat, 🐛 fix, 📝 docs, ♻️ refactor, ✅ test, 🔧 chore.
- Atomair committen: één logische wijziging per commit.

## Commando's

- `npm run dev`: dev-server
- `npm run build`: typecheck + productie-build
- `npm run lint`: ESLint (altijd draaien na codewijzigingen)
- `npm run test`: vitest (engine-tests, node environment)

## Architectuur (niet onderhandelbaar)

- `src/engine/` en `src/protocol/` zijn puur: geen React-, DOM- of transport-imports. Alle spellogica leeft hier en is vitest-gedekt.
- `src/net/` importeert engine + protocol. React-lagen (`store/`, `screens/`, `dice/`, `components/`) worden nooit door engine/net geïmporteerd.
- Host is authoritative: intents in, validate -> reduce -> broadcast volledige GameState. Uitkomsten (de worp) komen van crypto.getRandomValues op de host; mulberry32 is alleen voor animatie-seeds.
- Transport zit achter het `Transport`-interface zodat PeerJS later verwisselbaar is.

## Patronen & valkuilen

- **Unieke namespaces**: `PEER_PREFIX` (`kaputt-`) en de sleutels `kaputt.locale`, `kaputt.muted`, `kaputt.profile`, `kaputt.rules`. Nooit terug naar een gedeelde waarde.
- **viewState-freeze**: beide stores exposen naast de echte state een `viewState` die één worp achterloopt; de UI rendert altijd viewState zodat de glazen de uitslag niet verklappen. Geluid en haptiek hangen aan viewState-wissels.
- **Pending**: na elke worp staat er een `pending` (`fill` of `drink`) die de volgende worp blokkeert tot de actieve speler het afhandelt. De host kan altijd overslaan (`FORFEIT_TURN`).
- **Glazen**: `glasses[n - 1]` is het aantal slokken in glas n, 0 is leeg. `BeerGlass` toont niveau én getal; het voorbeeldniveau tijdens het vullen is lokaal en staat niet in de state.
- **Claude-preview-beperking**: de preview-browser draait in een verborgen tab waar requestAnimationFrame 0 frames vuurt. Framer-motion-animaties en screenshots werken daar niet; het spelverloop hangt bewust op setTimeout en is er wél testbaar. Animaties alleen op een echt device beoordelen.
- Dev-speeltuinen: `/?debug` (engine bespelen zonder UI) en `/?dice` (worp-animatie met instelbare uitkomst).

## Code & stijl

- Stack: React 19, TypeScript, Vite 8, Tailwind 4, shadcn (base-nova), zustand, framer-motion, PeerJS. De dobbelsteen is een 2.5D CSS-3D-kubus in `src/dice/` (geen WebGL); de uitkomst is host-authoritative, de tuimeling is puur cosmetisch.
- Huisstijl: bordeaux met biergeel en signaalrood (tokens `brick`/`beer`/`signal`), gebarsten glas (`public/textures/cracks.svg`) als achtergrond.
- Leesbaarheid boven slimmigheid; comments alleen voor niet-voor-de-hand-liggende WHY.
- Alle UI-teksten in `src/i18n/strings.ts`. `nl` is de bron van waarheid; `type Strings = typeof nl` dwingt af dat elke taal (nu ook `en`) dezelfde keys en functie-signaturen heeft. Een nieuwe tekst voeg je in álle talen toe (anders faalt de build). Componenten lezen via `useStrings()` uit `store/localeStore`; buiten React (bv. `netStore`) via `useLocaleStore.getState().strings`. Nooit direct uit `nl`/`en` importeren in de UI, anders wisselt de taal niet live.
- Geen em dashes in gegenereerde teksten; gebruik komma, dubbele punt of haakjes.
- Nieuwe packages alleen als ze in het plan staan; anders eerst vragen.
