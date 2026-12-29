# Kroegentocht: spelregels (bron van waarheid)

Dit document is de **bron van waarheid** voor de engine. Pas eerst dit document aan als een regel
verandert. De regels van de losse spellen staan in hun eigen `docs/`; hier staat alleen wat
Kroegentocht erbij doet of anders instelt.

## Tocht

- Elk spel is een kroeg. Elke ronde bezoek je er één: titelkaart, kort bezoek, afrekening.
- Vooraf kies je welke kroegen op de route liggen, minstens 2. Wat je kiest, wordt onthouden.
- De volgorde komt uit een geschudde zak met de gekozen kroegen. Paardenrace zit er twee keer in, met
  minstens twee andere kroegen ertussen (als de route daar lang genoeg voor is), omdat een race gemiddeld vier bezoeken duurt. Pas als die leeg is, wordt er opnieuw
  geschud, en nooit met dezelfde kroeg twee keer achter elkaar.
- Vijf rondes vormen een straat (etappe). Het spel is eindeloos; de host stopt vanuit de pauze.
- 2 tot 8 spelers, op losse telefoons of op één telefoon.

## Klok

- 10 seconden per keuze in straat 1, elke straat 1 seconde minder, minimaal 4. Op één telefoon
  10 seconden extra om door te geven. Aftellen begint pas na de animatie.
- De titelkaart en de afrekening hebben geen klok: de host tikt door als iedereen klaar is.
- Te laat: de app kiest een geldige zet (gooien, 3 slokken inschenken, het midden
  van de mogelijke kaarten raden).
- Kingsen-opdrachten die de tafel in het echt uitvoert (vrouwen, mannen, hemel, rijmen, categorie) en
  een nieuwe regel bedenken hebben geen klok.
- Wie geen verbinding heeft, wordt na ongeveer een seconde automatisch gespeeld en krijgt geen
  slokken. Dat gebeurt ook met de klok uit.

## Huisregels per kroeg

Onder "Geavanceerd" stel je per kroeg de regels bij. Grenzen en standaard staan in
`src/engine/house.ts`; de tabellen hieronder beschrijven steeds de standaard.

| Kroeg | Instelbaar (standaard) |
| --- | --- |
| Mexxen | Slokken voor de verliezer 1 tot 5 (2), worpen 1 tot 3 (2), eerste bepaalt het tempo (uit), omgekeerde mex (uit), ridder (aan), dubbele ridder (uit), kamp: hoogste verliest (aan) |
| Kaputt Machen | Glazen vullen per beurt 1 tot 3 (1), maximaal slokken per glas 2 tot 8 (5) |
| Vijveren | Punten waarmee je beurt begint 0 tot 2 (1), zelf drinken bij eigen punten (aan) |
| Fuck the Dealer | Deler drinkt bij eerste gok 1 tot 10 (6) en tweede gok 1 tot 10 (3), missers tot nieuwe deler 1 tot 6 (3) |
| Kingsen | Slokken per opdracht 1 tot 5 (2), maximaal schenken per koning 2 tot 8 (5) |
| Paardenrace | Hoogste inzet 1 tot 5 (3), slokken als jouw paard terugvalt 0 tot 3 (1) |
| Bussen | Alle slokken keer 1 tot 3 (1) |

- Niet instelbaar, omdat het niet in een kort bezoek om de beurt past: afslaan in Mexxen, bluffen en
  de bus zelf in Bussen.
- Bepaalt de eerste het tempo, dan mag die (en alleen die) eerder stoppen; de rest gooit evenveel.
- Een dubbele ridder drinkt ook in andere kroegen twee keer het aantal ogen.
- Zonder Fuck the Dealer op de route is er geen deler, en de nachtwinkel verkoopt geen charms die op
  de gekozen route niets doen.

## Bezoeken

Elke kroeg draait de engine van het losse spel; wat hier niet als verschil staat, werkt dus precies
zoals in de `docs/` van dat spel. Wie begint, schuift elke kroeg een plek op. Bij Mexxen begint de
verliezer van het vorige bezoek, en bij Paardenrace geldt de volgorde alleen voor het draaien van de
kaarten.

| Kroeg | Eén bezoek | Blijft bewaard | Anders dan los |
| --- | --- | --- | --- |
| Mexxen | Iedereen één beurt, laagste drinkt | De ridder | 2 worpen in plaats van 3, en iedereen maakt ze vol: niet blijven staan en geen stenen vrijwillig vastleggen. Een verse 1 of 2 blijft wel één worp liggen; mex en 32 beëindigen de beurt. De ridder staat standaard aan (los uit); alleen dubbel 1 maakt je ridder. Met omgekeerde mex gaat een 65 op je laatste worp altijd om. Afslaan bestaat niet |
| Kaputt Machen | Iedereen vult 1 glas | Slokken per glas | 1 vulling in plaats van 2. Het maximum per glas is hooguit 8 in plaats van 10 |
| Vijveren | Iedereen één beurt | Waterstelsels | Je begint elke beurt met 1 punt in plaats van 0 |
| Fuck the Dealer | Iedereen behalve de deler raadt 1 kaart (met z'n tweeën 2) | Stapel, open kaarten, deler, missers op rij | Deler drinkt 6 of 3 in plaats van 10 of 5. Is de stapel op, dan stopt het bezoek en wordt er de volgende keer opnieuw geschud; de deler blijft. Een nieuwe deler hoeft dat bezoek niet meer te raden |
| Kingsen | Iedereen draait 1 kaart en voert hem uit | Stapel, glas, koningen, regels, duim- en vraagmeester, maatje | Zie hieronder |
| Paardenrace | Eerst inzetten (1 tot 3), daarna om de beurt een kaart draaien tot er een baankaart omgaat of een paard wint. Wie op het paard van de baankaart inzette, drinkt 1 slok | Paarden, inzetten, verdubbeling | Inzet hooguit 3 in plaats van 5. Los draait de host alle kaarten en kost een baankaart geen slokken. Uitdelen gaat in twee porties. Een bezoek duurt gemiddeld 7 kaarten, een race gemiddeld 4 bezoeken |
| Bussen | Bezoek 1: rood/zwart en hoger/lager. Bezoek 2: binnen/buiten en heb je de kleur. Bezoek 3: onderste twee rijen van de piramide. Bezoek 4: de rest | Handkaarten, piramide | Alleen het voorspel, zonder bluffen. Wie de omgedraaide kaart heeft, legt hem altijd af en deelt uit (los mag je hem houden) |

### Kingsen in slokken

Los telt Kingsen geen slokken per speler; hier moet dat wel.

| Kaart | Wat er gebeurt |
| --- | --- |
| Aas, waterval | Iedereen 1 slok |
| 2, jij | Wijs iemand aan: 2 slokken |
| 3, ik | Zelf 2 slokken |
| 4, 6, 7, 9, 10 | Speel het in het echt en tik aan wie drinkt: 2 slokken per persoon |
| 5, nieuwe regel | Typ een regel, of sla over |
| 8, maatje | Kies een maatje; dat drinkt overal 1 slok mee als jij drinkt, tot de volgende 8 |
| Boer, vrouw | Je wordt duimmeester of vraagmeester |
| Heer 1 tot 3 | Schenk 1 tot 5 slokken in het glas |
| Heer 4 | Drink het glas leeg. Het bezoek stopt en Kingsen begint de volgende keer opnieuw, zonder de oude regels, rollen en het maatje |

### Waarom Vijveren met 1 punt begint

Per beurt is de kans om een stelsel verder te komen dan 27%, tegen 16% vanaf 0 punten. Het
doorsijpelen draait op spelers in het water. Wie het origineel wil, zet de huisregel op 0.

## Doorsijpelen

| Status | Uit | Geldt in alle andere kroegen |
| --- | --- | --- |
| In het water | Vijveren | Elke 5 (steen of kaart): slokken gelijk aan je stelselnummer |
| Ridder | Mexxen | Elke dubbel: slokken gelijk aan het aantal ogen. Buiten Mexxen gooi je alleen in Vijveren met twee stenen |
| Deler | Fuck the Dealer | Elke 1 (steen) of aas: 1 slok |
| Maatje | Kingsen | Drinkt degene die je koos, dan drink jij 1 slok mee (per zet, ook in Kingsen) |
| Regels, duim- en vraagmeester | Kingsen | Bij elke afrekening kan de host iedereen die een regel brak, te laat was met de duim of antwoord gaf 1 slok geven (hooguit 1 per persoon per kroeg, nogmaals tikken haalt hem weg) |

- In de eigen kroeg regelt het spel zelf het drinken.
- Slokken door doorsijpelen veroorzaken nooit een nieuw effect.
- Volgorde: slokken van het spel, dan doorsijpelen, dan plafond.

## Plafond

Niemand drinkt meer dan 8 slokken per kroeg (instelbaar, 3 tot 20). De rest vervalt.

Slokken die een charm tegenhoudt, tellen niet mee voor het plafond.

## Munten en nachtwinkel

- Elke geboekte slok levert 1 munt op. Iedereen begint met 3. Vervallen slokken leveren niets op.
- Rente bij elk winkelbezoek: 1 munt per 5 bewaarde munten, hooguit 2.
- De nachtwinkel is twee keer per straat open: na kroeg 3 en na kroeg 5, zonder klok. Kopen hoeft niet; de host gaat van daaruit door.
- Je krijgt elke keer 3 nieuwe charms aangeboden, nooit een die je al hebt. Verversen kost 1
  munt, daarna 2, enzovoort. Verkopen levert de helft op, naar beneden afgerond.
- Je kunt 4 charms dragen. Charms ziet iedereen; andermans aanbod niet.
- Streken gelden voor de volgende kroeg en worden meteen aan iedereen getoond.

| Charm | Prijs | Werking |
| --- | --- | --- |
| 🎲 Geladen steen | 5 | Je eerste worp per kroeg wordt twee keer gegooid, de beste telt (Mexxen: hoogste, Kaputt: leeg glas, Vijveren: minste punten) |
| 🔍 Spiekbriefje | 3 | Je ziet of de volgende kaart laag (2 tot 8) of hoog is, bij Fuck the Dealer en bij hoger/lager en binnen/buiten in Bussen |
| 🍀 Geluksvijf | 4 | Elke 5 van jou: 1 munt, en je drinkt er zelf niet om als je in het water zit |
| ⏳ Extra tijd | 3 | 5 seconden extra per keuze (niet te koop met de klok uit) |
| 🧆 Bitterbal | 7 | Je eerste slok per kroeg vervalt |
| 🛟 Zwembandje | 5 | Water kost de helft, naar beneden afgerond |
| 🦾 Harnas | 3 | Als ridder drink je hooguit 2 per dubbel |
| ☂️ Paraplu | 3 | Houdt één streek tegen, daarna op |
| 🍻 Rondje! | 5 | Eenmalig: iemand drinkt de volgende kroeg jouw slokken van het spel zelf (niet die van het doorsijpelen) |
| 🦢 Zwaan-kleef-aan | 4 | Eenmalig: iemand drinkt de volgende kroeg elke slok met je mee |
| 👋 Duw | 4 | Eenmalig: iemand gaat één waterstelsel dieper; wie daar al zat, gaat naar de kant |
| 🫗 Gulle barman | 3 | Eenmalig: 1 slok erbij in alle glazen van Kaputt Machen, tot het maximum per glas |
| ♻️ Statiegeld | 4 | 2 munten als iemand een glas leegdrinkt bij Kaputt Machen |
| 🫙 Fooienpot | 5 | 1 munt extra na elke kroeg |
| 🚗 De Bob | 4 | 2 munten als je een kroeg droog blijft |
| ⛓️ Kettingreactie | 4 | 1 munt extra elke keer dat je drinkt door doorsijpelen |

Volgorde per slok: rondje, dan zwembandje of harnas, dan bitterbal, dan plafond, dan munten.
Meedrinken (maatje, zwaan) komt daarna en veroorzaakt zelf geen meedrinken. Boetes voor een
gebroken regel houdt geen enkele charm tegen.

## Nog niet gebouwd

Baasrondes (waaronder de bus zelf) en de telefoon. Zie `plan.md`.
