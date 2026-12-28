# Fuck the Dealer: spelregels (bron van waarheid voor de engine)

Dit document is de bron van waarheid voor `src/engine/`. Er zijn veel varianten; dit is de variant die deze app speelt.

Eén geschud kaartspel van 52 kaarten, geen jokers. Alleen de waarde telt: 2 (laag) tot en met aas (hoog). Boer = 11, vrouw = 12, heer = 13, aas = 14.

## Een beurt

De deler kijkt naar de bovenste kaart. De speler links van de deler raadt de waarde.

1. **Eerste gok goed:** de deler drinkt 10 slokken.
2. **Eerste gok fout:** de speler hoort "hoger" of "lager" en gokt nog één keer, verplicht in die richting.
3. **Tweede gok goed:** de deler drinkt 5 slokken.
4. **Tweede gok fout:** de speler drinkt het verschil tussen de tweede gok en de kaart. Gok 9, kaart boer (11): 2 slokken.

Daarna gaat de kaart open op tafel en is de volgende speler aan de beurt (met de klok mee, de deler wordt overgeslagen). Alle gespeelde kaarten blijven zichtbaar, dus raden wordt steeds makkelijker en delen steeds gevaarlijker. Gokken op een waarde die al vier keer op tafel ligt mag: het kan het verschil kleiner maken.

## Nieuwe deler

Hebben 3 spelers op rij het fout (beide gokken mis), dan wordt de speler links van de deler de nieuwe deler. Een goede gok zet de teller terug op 0. Bij twee spelers telt elke beurt van dezelfde speler mee.

## Einde

Het potje is afgelopen als alle 52 kaarten op tafel liggen, of als de host eerder stopt.

## Overslaan

- Weggevallen spelers worden overgeslagen, als rader en als nieuwe deler.
- De host kan degene die moet raden altijd overslaan. Was de hint al gegeven, dan gaat de kaart onder op de stapel; anders zou de volgende speler met voorkennis raden.

## Wie ziet de kaart

Met meerdere telefoons ziet alleen de deler de bovenste kaart. Op één telefoon ziet niemand hem; de app geeft de hint.

## Instelbare regels (`RuleConfig`)

- **`eersteGok`** (standaard 10, 1 t/m 20): slokken voor de deler bij in één keer goed.
- **`tweedeGok`** (standaard 5, 1 t/m 20): slokken voor de deler bij de tweede gok goed.
- **`missers`** (standaard 3, 1 t/m 6): aantal missers op rij voordat de deler wisselt.
