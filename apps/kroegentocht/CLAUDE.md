# Kroegentocht: app-configuratie

Mash-up van de andere Sipster-spellen: korte bezoeken, stand blijft bewaard, statussen sijpelen
door. Lees ook de root-`CLAUDE.md`. Regels: `docs/kroegentocht-regels.md` (bron van waarheid).
Vervolgstappen: `docs/plan.md`.

## Hoe het in elkaar zit
- **Engines van andere apps worden geïmporteerd, niet gekopieerd** (`@sipster/mexxen/engine/*`, via
  `exports` in hun `package.json`). Een wijziging in zo'n engine raakt dus ook deze app: draai dan
  ook `npm run test -w @sipster/kroegentocht`.
- `src/engine/adapters/`: per spel één adapter die de originele `reduce` draait en alleen tussen
  beurten de sub-state bijstelt. Nooit spelregels nabouwen in een adapter.
- `src/engine/effects.ts`: doorsijpelen en `bookSips`, de enige plek waar slokken geboekt worden.
- `src/engine/reducer.ts`: `RunState`, fases (lobby, intro, playing, settle, ended), klok en zak.
- `step` telt op bij elke stap; zetten en time-outs dragen hem mee, zodat late tikken niet landen.
- `src/net/clock.ts`: de enige echte timer, alleen op de host of het hotseat-toestel.
- `src/pubs/`: één weergave per kroeg. Thema per kroeg via `data-game` op `<html>` (`index.css`).

## Let op
- De lopende tocht staat in `localStorage` (`kroegentocht.run`). Verandert de vorm van `RunState`
  **of van een onderliggende engine**, hoog dan `SCHEMA_VERSION` in `src/lib/storage.ts` op.
- Een adapter volgt `remaining`, niet de beurtvolgorde van het spel zelf; anders hangt een bezoek
  zodra iemand halverwege wegvalt.
- Kingsen telt los geen slokken: de sub-state heet hier `KingsenState` en voegt `task` (de kaart die
  nog uitgevoerd moet worden) en `mate` toe aan het echte spel.
- Bij Bussen volgt `remaining` wel de tafel van Bussen zelf: iedereen moet per vraag een kaart
  krijgen, ook wie weg is (`skipAway`).
- Balans is gemeten met 160 gesimuleerde tochten van 32 kroegen (2, 4, 6 en 8 spelers): 2,1 tot 2,4
  slokken per speler per ronde, waarvan 27 tot 29% doorgesijpeld. Paardenrace is de droogste (1,1)
  en zit twee keer in de zak, omdat een race gemiddeld vier bezoeken duurt. De test bewaakt ruime grenzen.
