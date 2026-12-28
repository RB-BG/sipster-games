# Vijveren: bouwplan

Geforkt van `apps/kaputt`; `src/engine/` en het speelscherm zijn nieuw. De spelregels staan in
[`vijveren-regels.md`](./vijveren-regels.md) (bron van waarheid).

## Eerste versie (op `main` sinds 28 december 2026)

1. **Regels** uitgeschreven, verduidelijkingen onderaan het regeldocument.
2. **Engine**: puntentabel, doorgooien, stelsels, slokken en verdringen; vitest-gedekt.
3. **Speelscherm**: waterlagen, twee dobbelstenen, verslag per worp, meezakkende achtergrond.
4. **Hub**: kaart op de landingspagina.

## Nog open

- Vercel-project (root directory `apps/vijveren`) en domein `vijver.sipster.games`. De landingspagina linkt er al naar.
- Rooktest op twee echte toestellen.
