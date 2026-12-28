# Kaputt Machen: bouwplan

De schil (`net/store/protocol/screens/i18n`) is geforkt van `apps/kingsen`, de dobbelsteen van
`apps/mexxen`. Alleen `src/engine/` en het speelscherm zijn echt nieuw. De spelregels staan in
[`kaputt-regels.md`](./kaputt-regels.md) (bron van waarheid).

## Eerste versie (`feat/kaputt-machen`)

1. **Regels**: bron uitgewerkt, open punten beslist.
2. **Scaffold**: unieke namespaces, appId `games.sipster.kaputt`, domein `kaputt.sipster.games`,
   bordeaux thema met gebarsten glas.
3. **Engine**: zes glazen, vullen/leegdrinken, beurt klaar na N vullingen; vitest-gedekt.
4. **Speelscherm**: rij glazen met niveau en aantal, dobbelsteen, vullen met live voorbeeld,
   eindstand. Hotseat en P2P.
5. **Hub**: kaart op de landingspagina.

## Nog open

- Vercel-project (root directory `apps/kaputt`) en DNS voor `kaputt.sipster.games`. **Doe dit
  vóór de merge naar main**, anders linkt de landingspagina naar een site die niet bestaat.
- Rooktest op twee echte toestellen (P2P, geluid, haptiek).
- Ideeën: meer dobbelstenen bij meer dan 6 spelers, `DrinkShots`-effect, Android-build.
