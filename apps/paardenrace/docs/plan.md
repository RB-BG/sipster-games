# Paardenrace: plan en stand

Schil geforkt van Kingsen (kaarten, P2P, hotseat); eigen engine, baan en panelen.

## Eerste versie (op `main` sinds 28 december 2026)

- Engine: inzetten, race, baankaarten, halverwege verdubbelen, uitslag, meerdere races per potje.
- UI: renbaan met vier paarden, inzet-, verdubbel- en uitdeelpaneel, eindstand. NL + EN.
- P2P: iedereen zet in, verdubbelt en deelt uit op het eigen toestel; de host draait de kaarten.

## Keuzes

- Een baankaart is een eigen draai-actie. In één stap zou een paard dat vooruit en meteen terug gaat, stil lijken te staan.
- De host kan altijd overslaan op wie gewacht wordt. Een hard weggevallen telefoon meldt de verbindingslaag pas laat of niet als weg.
- `publicState` stuurt geen deck mee, dus gasten kunnen de baankaarten en de winnaar niet vooraf uitlezen.

## Open

- Testen op echte telefoons (geluid, trillen, animaties).
- Vercel-project (root directory `apps/paardenrace`) en domein `race.sipster.games`. De landingspagina linkt er al naar.
