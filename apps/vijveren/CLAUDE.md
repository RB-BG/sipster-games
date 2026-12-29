# Vijveren: project-configuratie

Webbased versie van het dobbel-borrelspel Vijveren: scoor vijven, zak van de vijver naar de oceaan en drink bij elk punt zolang je in het water zit. P2P multiplayer, 2.5D-dobbelstenen, mobile-first, meertalige UI (NL + EN). Geforkt van Kaputt Machen.

## Plan & voortgang

Zie `docs/plan.md`. Werk per feature op een eigen branch en rond volledig af (lint/build/test groen + commit + merge naar main met `--no-ff`) voor je aan het volgende begint.

**De spelregels in `docs/vijveren-regels.md` zijn de bron van waarheid voor de engine.** Het zijn de huisregels van de tafel; er is geen online bron om op terug te vallen.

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

- **Unieke namespaces**: `PEER_PREFIX` (`vijveren-`) en de sleutels `vijveren.locale`, `vijveren.muted`, `vijveren.profile`, `vijveren.rules`. Nooit terug naar een gedeelde waarde.
- **viewState-freeze**: beide stores exposen naast de echte state een `viewState` die één worp achterloopt; de UI rendert altijd viewState zodat de waterlagen de uitslag niet verklappen. Geluid en haptiek hangen aan viewState-wissels.
- **Volgorde binnen een worp**: eerst drinken op de stand van vóór de worp, dan pas verplaatsen en verdringen. Draai dit niet om.
- **`lastOutcome`** bevat het hele verslag van de laatste worp (punten, slokken, verplaatsing) en zit in de state, zodat ook een speler die opnieuw verbindt het ziet.
- **Achtergrond**: `GameScreen` zet `data-depth` (0 tot 5) op `<html>`; `index.css` kleurt daarop. P2P volgt je eigen niveau, op één telefoon dat van wie gooit.
- **Claude-preview-beperking**: de preview-browser draait in een verborgen tab waar requestAnimationFrame 0 frames vuurt. Framer-motion-animaties en screenshots werken daar niet; het spelverloop hangt bewust op setTimeout en is er wél testbaar. Animaties alleen op een echt device beoordelen.
- Dev-speeltuinen: `/?debug` (engine bespelen zonder UI) en `/?dice` (worp-animatie met instelbare uitkomst).

## Code & stijl

- Stack: React 19, TypeScript, Vite 8, Tailwind 4, shadcn (base-nova), zustand, framer-motion, PeerJS. De dobbelstenen zijn 2.5D CSS-3D-kubussen in `src/dice/` (geen WebGL); de uitkomst is host-authoritative, de tuimeling is puur cosmetisch.
- Huisstijl: mosgroen met rietgroen en lelieroze (tokens `moss`/`reed`/`lily`), rimpels en lelieblad (`public/textures/pond.svg`) als achtergrond. De waterlagen zijn één doorsnede: `WaterScene.tsx` tekent het decor, `index.css` de golven. De Kroegentocht heeft een eigen kopie; houd ze gelijk.
- Leesbaarheid boven slimmigheid; comments alleen voor niet-voor-de-hand-liggende WHY.
- Alle UI-teksten in `src/i18n/strings.ts`. `nl` is de bron van waarheid; `type Strings = typeof nl` dwingt af dat elke taal (nu ook `en`) dezelfde keys en functie-signaturen heeft. Een nieuwe tekst voeg je in álle talen toe (anders faalt de build). Componenten lezen via `useStrings()` uit `store/localeStore`; buiten React (bv. `netStore`) via `useLocaleStore.getState().strings`. Nooit direct uit `nl`/`en` importeren in de UI, anders wisselt de taal niet live.
- Geen em dashes in gegenereerde teksten; gebruik komma, dubbele punt of haakjes.
- Nieuwe packages alleen als ze in het plan staan; anders eerst vragen.
