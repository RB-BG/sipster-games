# Kaputt Machen 🍺

Het dobbel-borrelspel *Kaputt Machen* (ook "Evil Six"), als webgame. Zes glazen op een rij, één dobbelsteen: gooi je een leeg glas, dan vul je het; gooi je een vol glas, dan drink je het leeg en gooi je door. Pas na twee gevulde glazen is je beurt voorbij. Geen backend, geen accounts: de lobby-maker is de host en alles loopt peer-to-peer over WebRTC.

De spelregels staan in [docs/kaputt-regels.md](docs/kaputt-regels.md); het bouwplan in [docs/plan.md](docs/plan.md).

## Features

- **Zes glazen in beeld** met bierniveau en het exacte aantal slokken per glas.
- **2.5D-dobbelsteen** (CSS-3D, geen WebGL): de worp komt van de host en ziet er op elk toestel hetzelfde uit.
- **P2P multiplayer** met QR-code of link, en een modus voor één telefoon.
- **Huisregels**: aantal te vullen glazen per beurt en het maximum aantal slokken per glas.
- **Eindstand** met slokken en glazen per speler.

De architectuur is gelijk aan de zusterspellen, zie de root-`CLAUDE.md`.

## Development

```bash
npm install
npm run dev      # dev-server
npm run test     # engine- en net-tests (vitest)
npm run lint     # ESLint
npm run build    # typecheck + productie-build
```

Deployment: Vercel (SPA, zie `vercel.json`). Stack: React 19, TypeScript, Vite, Tailwind 4, zustand, framer-motion, PeerJS.

## License

Dit project valt onder de [PolyForm Noncommercial License 1.0.0](LICENSE). Niet-commercieel gebruik, aanpassen en delen is toegestaan; commercieel gebruik of (her)verkoop is niet toegestaan zonder voorafgaande schriftelijke toestemming van de houder. De volledige voorwaarden staan in het [LICENSE](LICENSE)-bestand.
