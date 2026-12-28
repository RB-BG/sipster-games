# Fuck the Dealer: plan en stand

Schil geforkt van Paardenrace (kaarten, P2P, hotseat); eigen engine en scherm.

## Eerste versie (op `main` sinds 28 december 2026)

- Engine: twee gokken met hint, slokken voor deler of rader, dealerwissel, overslaan.
- UI: de open kaarten per waarde zijn tegelijk het toetsenbord om te raden. NL + EN.
- P2P: ieder raadt op het eigen toestel; de deler ziet als enige de bovenste kaart.

## Keuzes

- `viewFor` maakt per speler een eigen weergave. De host-loop stuurt de state daarom per speler, niet als broadcast.
- Een gok draagt het beurtnummer mee, zodat een dubbele tik nooit op de volgende kaart telt.
- Op één telefoon laat de app de kaart aan niemand zien; de hint komt van de app.

## Open

- Testen op echte telefoons (geluid, trillen, animaties).
- Vercel-project (root directory `apps/dealer`) en domein `dealer.sipster.games`. De landingspagina linkt er al naar.
