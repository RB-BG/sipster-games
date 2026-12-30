# Kroegentocht: app-configuratie

Mash-up van de andere Sipster-spellen: korte bezoeken, stand blijft bewaard, statussen sijpelen
door. Lees ook de root-`CLAUDE.md`. Regels: `docs/kroegentocht-regels.md` (bron van waarheid).
Vervolgstappen: `docs/plan.md`.

## Hoe het in elkaar zit
- **Engines van andere apps worden geïmporteerd, niet gekopieerd** (`@sipster/mexxen/engine/*`, via
  `exports` in hun `package.json`). Een wijziging in zo'n engine raakt dus ook deze app: draai dan
  ook `npm run test -w @sipster/kroegentocht`.
- `src/engine/adapters/`: per spel één adapter die de originele `reduce` draait en alleen tussen
  beurten de sub-state bijstelt. Nooit spelregels nabouwen in een adapter. `src/engine/originals.test.ts` legt de regels
  van de losse spellen vast; elke bewuste afwijking staat in `docs/kroegentocht-regels.md`.
- `src/engine/house.ts`: de huisregels per kroeg. Eén tabel (`HOUSE_RULES`) levert types, grenzen, controle
  én het scherm (`screens/RouteScreen.tsx`); een regel toevoegen is daar een regel plus een label in
  `strings.house`, en hem gebruiken in de adapter. Adapters krijgen hun eigen huisregels als `house` mee.
- `rules.pubs` is de route. `games` bevat altijd alle zeven sub-states, ook van kroegen die niet meedoen.
- `src/engine/effects.ts`: doorsijpelen en `bookSips`, de enige plek waar slokken geboekt worden.
- `src/engine/charms.ts` (tabel, prijzen) en `shop.ts` (kopen, streken, rente). De winkel is geen eigen
  fase maar een scherm in `settle`; het commando `SHOP` verhoogt `step` niet. Elk aanbod is geheim (`viewFor`).
- `src/engine/reducer.ts`: `RunState`, fases (lobby, intro, playing, settle, ended), klok en zak.
- `step` telt op bij elke stap; zetten en time-outs dragen hem mee, zodat late tikken niet landen.
- `src/net/clock.ts`: de enige echte timer, alleen op de host of het hotseat-toestel.
- `createReveal` (`store/gameStore.ts`) houdt de eindstand van een kroeg nog even op tafel vóór de
  afrekening: `viewState` staat dan op `playing` zonder iemand aan zet.
- `src/fx/`: effecten. `FxLayer` vergelijkt opeenvolgende weergaven (`momentOf`, puur en getest) en houdt
  het spel nooit op: alles is `pointer-events: none`. Chips vindt hij via `data-chip`. Vaste lagen staan
  buiten `<main>`, want die schudt. Kleur per kroeg via `--neon`; rekening houden met reduced motion.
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
- De winkel is open na kroeg 3 en 5 van elke straat (`pubsUntilShop`); alleen dan is er rente en aanbod.
- Met winkel (4 spelers, 40 gesimuleerde tochten, iedereen koopt wat kan) wordt het 2,3 slokken; 14%
  vervalt door het plafond (zonder winkel 10%). Sterkste charm: bitterbal (-0,6 slok per kroeg).
  Spiekbriefje en harnas doen gemiddeld weinig, vandaar de lage prijs. Wie niet ververst, houdt na 32
  kroegen zo'n 80 munten over.
- `luck` in een adapter bepaalt welke worp de geladen steen kiest. Hoog is niet altijd goed: bij
  Vijveren zijn punten juist slecht voor de gooier.
