# Kroegentocht: spelregels (bron van waarheid)

Dit document is de **bron van waarheid** voor de engine. Pas eerst dit document aan als een regel
verandert. De regels van de losse spellen staan in hun eigen `docs/`; hier staat alleen wat
Kroegentocht erbij doet of anders instelt.

## Tocht

- Elk spel is een kroeg. Elke ronde bezoek je er één: titelkaart, kort bezoek, afrekening.
- De volgorde komt uit een geschudde zak met alle kroegen. Pas als die leeg is, wordt er opnieuw
  geschud, en nooit met dezelfde kroeg twee keer achter elkaar.
- Vijf rondes vormen een straat (etappe). Het spel is eindeloos; de host stopt vanuit de pauze.
- 2 tot 8 spelers, op losse telefoons of op één telefoon.

## Klok

- 10 seconden per keuze in straat 1, elke straat 1 seconde minder, minimaal 4. Op één telefoon
  10 seconden extra om door te geven. Aftellen begint pas na de animatie.
- De titelkaart en de afrekening hebben geen klok: de host tikt door als iedereen klaar is.
- Te laat: de app kiest een geldige zet (gooien, blijven staan, 3 slokken inschenken, het midden
  van de mogelijke kaarten raden).
- Een steen vastzetten in Mexxen start de klok niet opnieuw.
- Wie geen verbinding heeft, wordt na ongeveer een seconde automatisch gespeeld en krijgt geen
  slokken. Dat gebeurt ook met de klok uit.

## Bezoeken

| Kroeg | Eén bezoek | Blijft bewaard | Anders dan los |
| --- | --- | --- | --- |
| Mexxen | Iedereen één beurt, laagste drinkt | De ridder | 2 worpen in plaats van 3. Is er nog geen ridder, dan maakt elke dubbel je ridder |
| Kaputt Machen | Iedereen vult 1 glas | Slokken per glas | 1 vulling in plaats van 2 |
| Vijveren | Iedereen één beurt | Waterstelsels | Je begint elke beurt met 1 punt |
| Fuck the Dealer | Iedereen behalve de deler raadt 1 kaart (met z'n tweeën 2) | Stapel, open kaarten, deler, missers op rij | Deler drinkt 6 of 3 in plaats van 10 of 5. Lege stapel wordt opnieuw geschud |

De ridder- en vijverregel zijn soepeler omdat die statussen anders bijna nooit ontstaan in zulke
korte bezoeken, terwijl het doorsijpelen erop draait.

## Doorsijpelen

| Status | Uit | Geldt in alle andere kroegen |
| --- | --- | --- |
| In het water | Vijveren | Elke 5 (steen of kaart): slokken gelijk aan je stelselnummer |
| Ridder | Mexxen | Elke dubbel: slokken gelijk aan het aantal ogen |
| Deler | Fuck the Dealer | Elke 1 (steen) of aas: 1 slok |

- In de eigen kroeg regelt het spel zelf het drinken.
- Slokken door doorsijpelen veroorzaken nooit een nieuw effect.
- Volgorde: slokken van het spel, dan doorsijpelen, dan plafond.

## Plafond

Niemand drinkt meer dan 8 slokken per kroeg (instelbaar, 3 tot 20). De rest vervalt.

## Nog niet gebouwd

Munten, nachtwinkel en charms, baasrondes, telefoon, Kingsen, Paardenrace en Bussen. Zie `plan.md`.
