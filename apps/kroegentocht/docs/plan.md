# Kroegentocht: plan

Stand: stap 1 tot en met 4 zijn gebouwd, plus Kingsen, Paardenrace en Bussen uit stap 5 (naar voren gehaald), en een keuzescherm voor de route met huisregels per kroeg. Hierna: bazen, telefoon en titels. Waar dit plan en `kroegentocht-regels.md` verschillen, geldt het regeldocument.

## Context

Er staan acht losse borrelspellen in de monorepo. Dit wordt één spel dat er WarioWare-achtig doorheen raast: van elk spel een korte ronde, waarbij de stand per spel blijft staan (glazen in Kaputt, waterstelsels, resterende kaarten), de spellen op elkaar ingrijpen, en je tussen de rondes charms koopt zoals in Balatro en CloverPit.

**Keuzes:** drinken levert geld op. Het spel is eindeloos. Korte rondes met een klok; echte microgames pas later, als het te saai blijkt. Het werkt op losse telefoons én op één telefoon.

**Thema:** elk spel is een kroeg, een etappe is een straat, de winkel is de nachtwinkel. Dat verklaart waarom je steeds ergens anders bent en waarom de stand blijft staan: je komt er terug.

## 1. Wat maakt de voorbeelden leuk, en wat nemen we mee

| Spel | Wat werkt | Vertaling naar ons |
| --- | --- | --- |
| **WarioWare** | Heel kort, één opdracht, verrassing wat er komt. "Speed Up!" verhoogt het tempo, een langere baas breekt het ritme. | Titelkaart met één opdracht ("GOOI LAAG = DRINK"), willekeurige volgorde, klok korter per etappe, baasronde aan het eind. |
| **Balatro** | Bekende regels (poker) als instap; jokers die elkaar versterken; winkel met rente en reroll, dus kiezen tussen nu kopen en sparen; baas die één regel omgooit. | Iedereen kent de spellen al. Charms reageren op gebeurtenissen uit álle spellen, dus combinaties ontstaan vanzelf. Beperkt aantal plekken, rente, reroll, baas met één gekke regel. |
| **CloverPit** | Je buigt de kansen van een gokkast; deadlines die oplopen; een telefoon die perks aanbiedt. | Charms die worpen en kaarten beïnvloeden. Per etappe gaat de telefoon: de tafel krijgt een gekozen regel. |

**Wat bewust anders moet:** die spellen speel je alleen. Hier zit je met een groep aan tafel, dus:
- Korte beslissingen, en iedereen heeft elke ronde iets te doen of te vrezen.
- Drinken levert munten op: wie pech heeft, kan het hardst terugslaan.
- Het tempo en de munten lopen op, **niet** de slokken. Anders is eindeloos niet te drinken (een los potje Fuck the Dealer kwam in mijn test al op 47 tot 70 slokken per persoon).

## 2. Spelverloop

```
Etappe = 5 rondes + baasronde
  ronde: titelkaart (3 s) -> spel (20-60 s) -> afrekening -> nachtwinkel
  na de baas: tussenstand met titels, telefoon (nieuwe tafelregel), tempo omhoog
Host kan op elk moment stoppen -> eindstand met titels (natste keel, grootste matennaaier, rijkste)
```

- **Volgorde:** een geschudde zak met alle spellen; pas opnieuw schudden als hij leeg is. Zo komt alles terug en nooit twee keer achter elkaar hetzelfde.
- **Klok:** etappe 1 geeft 10 s per keuze, elke etappe 1 s minder, minimaal 4 s. Loopt hij af, dan kiest de app een geldige zet. Pas aftellen als de animatie klaar is. Op één telefoon 5 s extra voor het doorgeven.
- **Spelers:** 2 tot 8, anders duren rondes te lang.

### Eén ronde per spel, en wat er blijft staan

| Spel | Eén bezoek | Blijft bewaard |
| --- | --- | --- |
| Mexxen | Iedereen één beurt, max 2 worpen, laagste drinkt | De ridder |
| Kaputt Machen | Iedereen vult 1 glas (of drinkt eerst leeg) | Slokken per glas |
| Vijveren | Iedereen één beurt | Waterstelsel per speler |
| Fuck the Dealer | Iedereen behalve de deler raadt 1 kaart | Stapel, open kaarten, deler, missers op rij |
| Kingsen | Iedereen draait 1 kaart; opdrachten met een verliezer via "wie was het?" | Stapel, glas, koningen, duim- en vraagmeester, regels |
| Paardenrace | Eerste keer inzetten, daarna 8 kaarten per bezoek | Paarden, inzetten, verdubbeld of niet |
| Bussen | Bezoek 1-4: één vraag; daarna per bezoek een piramiderij | Handkaarten, piramide |

**Yaniv doet nog niet mee:** een ronde is te lang en geheime handen werken slecht op één telefoon.

**Baasrondes:** De Bus (wie de meeste munten heeft, rijdt), Het Vat (Kaputt met zes volle glazen), Springtij (Vijveren, elk stelsel telt dubbel).

## 3. Doorsijpelen

Elk spel meldt neutrale feiten: `die` (ogen, wie), `double`, `card` (waarde, kleur, wie), `sips`. Statussen uit het ene spel luisteren naar feiten uit álle spellen:

| Status | Waar verdiend | Werkt overal |
| --- | --- | --- |
| In het water | Vijveren | Bij elke 5 (steen of kaart) drink je je stelselnummer |
| Ridder | Mexxen | Bij elke dubbel, ook in Vijveren, drink je het aantal ogen |
| Deler | Fuck the Dealer | Elke aas in een ander spel: 1 slok |
| Duimmeester | Kingsen | Eén keer per etappe een duimronde starten |
| Vol glas | Kaputt | Bij de baas gaat elk vol glas naar wie het getal gooit |
| Op kop | Paardenrace | Elke kaart van jouw kleur: 1 munt |

**Rem op kettingreacties:** slokken door een effect veroorzaken nooit een nieuw effect.

**Volgorde per slok:** basis -> doorsijpelen -> charms -> plafond -> boeken en munten. Het plafond is standaard 8 slokken per speler per ronde (instelbaar); wat erboven zit vervalt en levert niets op. De telling onthoudt per slok de oorzaak ("🛡️ ridder: dubbel 3"), want zonder uitleg voelt het als willekeur.

## 4. Economie en charms

- 1 geboekte slok = 1 munt. Start met 3. Rente: 1 munt per 5 bewaarde, max 2 per ronde.
- Winkel: 3 charms per speler, 1 reroll (oplopende prijs), verkopen voor de helft, 4 plekken.
- Losse telefoons: iedereen tegelijk en geheim, 20 s. Eén telefoon: om de beurt en open, 10 s, wie het meest dronk eerst.
- Sabotage is zichtbaar bij het afgaan, zodat er iemand te beschuldigen valt.

Eerste set van 16:

| Kans | Bescherming | Sabotage | Motor |
| --- | --- | --- | --- |
| Geladen steen: één worp opnieuw | Bitterbal: eerste slok per ronde vervalt | Rondje!: kies wie jouw slokken drinkt | Statiegeld: +1 munt per leeg glas |
| Spiekbriefje: zie of de kaart boven of onder 8 is | Zwembandje: water kost de helft | Lek glas: vul een Kaputt-glas bij | Fooienpot: +1 rente |
| Geluksvijf: jouw 5 telt als 6 | Harnas: ridder drinkt max 2 | Zwaan-kleef-aan: iemand drinkt een ronde mee | Stamgast: +2 munten bij hetzelfde spel als vorige etappe |
| Extra tijd: klok +5 s | Paraplu: blokkeer één sabotage | Duw: zet iemand een stelsel dieper | Kettingroker: +1 munt per doorsijpel-effect |

## 5. Techniek

Nieuwe app `apps/kroegentocht` (`@sipster/kroegentocht`, appId `games.sipster.kroegentocht`, domein `pubcrawl.sipster.games`), schil geforkt van `apps/dealer`, want die stuurt de state al per speler (`viewFor`).

**Engines hergebruiken, niet kopiëren.** Alle engines importeren alleen zichzelf en `@sipster/core`, dus ze zijn direct bruikbaar. Elk betrokken spel krijgt in `package.json` een `exports`-regel (`"./engine/*": "./src/engine/*.ts"`), hetzelfde patroon als core. Regels wijken zo nooit af van het losse spel.

```
src/engine/
  types.ts      RunState: spelers, munten, charms, etappe, zak, klok, games: { kaputt?: KaputtState, ... }
  adapters/     per spel: start, beginVisit, commands, autoMove, isVisitDone, facts, hide
  effects.ts    statussen en charms als data met hooks; effects-volgorde uit sectie 3
  shop.ts       aanbod, prijzen, rente
  reducer.ts    fases: lobby -> intro -> playing -> settle -> shop -> (stageEnd) -> ...
```

- **Adapter:** draait de originele `reduce`, vergelijkt `sipsTotal` van voor en na, en geeft het verschil aan de centrale slokkenboeking. Zo hoeft geen bestaande engine aangepast te worden. Kleine per-bezoek-verschillen (`maxThrows` in Mexxen) zet de adapter in de sub-state.
- **Kansen beïnvloeden:** de engines krijgen hun dobbel- en kaartbron al van buiten (`RollSource`, `DeckSource`); charms wikkelen zich daar omheen.
- **Verborgen info:** elke adapter heeft een `hide`; de host stuurt per speler (stapels, handen, winkelaanbod).
- **Klok:** de host telt af en stuurt `TIMEOUT` met een klok-id, zodat een late afloop niets raakt. Clients tonen alleen een balk.
- **Opslaan:** na elke stap `RunState` met `schemaVersion` in localStorage van de host. Startscherm toont "Ga verder". Bij losse telefoons opent de host met een nieuwe code; spelers krijgen hun stoel terug via hun profiel-id (bestaat al in `hostLoop`). `createHostLoop` krijgt daarvoor een optionele beginstate.

### Bestaande assets

- **Direct uit core:** 52 kaartillustraties en achterkant, `Card`/`StaticCard`, `DrinkShots` (biertjes die naar de drinker vliegen), alle geluiden en trilpatronen, `Coaster`, `QrShare`, wake lock.
- **Overnemen met aangepaste kleuren** (hangen aan app-eigen thema en teksten): `BeerGlass`, `WaterLadder`, `CupMeter`, `RaceTrack`, `TableBoard`, `Dice` (vijveren), `ScorePop` (bussen).
- **Sfeer per kroeg:** `data-game` op `<html>` wisselt achtergrond, accentkleur en textuur (`planks`, `stars`, `harlequin`, `cracks`, `pond`, `horseshoes`, `diamonds`). De kleuren staan al per spel in `apps/hub/public/index.html`.
- **Nieuw te maken:** titelkaarten en charm-iconen (emoji op een bierviltje), een "Sneller!"-geluid in de bestaande synth. Geen nieuwe packages.

## 6. Bouwvolgorde

Branch `feat/kroegentocht`, per stap een commit en groene checks.

1. **Regels eerst:** `docs/kroegentocht-regels.md` met alle tabellen hierboven als bron van waarheid.
2. **Kern:** RunState, zak, klok, opslaan, adapters voor Kaputt, Vijveren, Mexxen en Fuck the Dealer. Speelbaar op één telefoon en losse telefoons.
3. **Doorsijpelen** met slokkenboeking, plafond en uitleg per slok. **Speelmoment:** hier testen we of de kern leuk is, vóór de winkel erbij komt.
4. **Nachtwinkel** en 16 charms.
5. **Kingsen, Paardenrace, Bussen**, daarna de drie bazen, telefoon en titels.
6. **Afwerking:** overgangen, NL + EN, landingspagina, README's, `CLAUDE.md`, Obsidian.

Later, niet in deze versie: microgames, Yaniv, permanente unlocks tussen avonden, groot scherm.

## 7. Controle

- **Unit-tests:** per adapter dat een bezoek stopt en de stand bij het volgende bezoek gelijk is; elke rij uit sectie 3; elke charm; geen kettingreacties; plafond; `hide` lekt geen stapel, hand of winkel.
- **Opslaan:** state naar JSON en terug midden in elk spel, daarna verder spelen met hetzelfde resultaat.
- **Simulatie:** 1000 runs van 3 etappes met willekeurige zetten, 2 tot 8 spelers. Nooit vastlopen. Meet slokken per speler per ronde (doel: gemiddeld 2 tot 4), munten, en of een charm te sterk is.
- **Browser:** hele etappe op één telefoon en met drie toestellen, host verversen en hervatten, speler hard laten wegvallen, klok laten aflopen.
- `npm run lint`, `test` en `build` voor alle workspaces, zodat de bestaande spellen aantoonbaar gelijk blijven.
- **Speelavond** op echte telefoons na stap 3 en na stap 5.

## Bronnen

[WarioWare: microgames en bazen](https://gamestudies.org/0501/gingold), [WarioWare: Speed Up](https://www.mariowiki.com/Microgame), [Balatro: jokers](https://saschb2b.github.io/game-mechanics/games/balatro/jokers), [Balatro: economie en blinds](https://saschb2b.github.io/game-mechanics/games/balatro/), [CloverPit: deadlines en telefoon](https://adventuregamers.com/article/cloverpit-explained). Gebaseerd op zoekresultaten, niet op de volledige artikelen; de vertaling naar ons spel is eigen ontwerp.
