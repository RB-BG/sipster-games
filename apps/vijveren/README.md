# Vijveren 🪷

Het dobbel-borrelspel *Vijveren*, als webgame. Gooi vijven, verzamel 3 punten in één beurt en ga van de vijver via meer, rivier en zee naar de oceaan. Hoe dieper je zit, hoe meer je drinkt bij elk punt dat iemand scoort. Geen backend, geen accounts: de lobby-maker is de host en alles loopt peer-to-peer over WebRTC.

De spelregels staan in [docs/vijveren-regels.md](docs/vijveren-regels.md); het bouwplan in [docs/plan.md](docs/plan.md).

## Features

- **Waterlagen in beeld**: wie zit waar, en wat kost een punt daar.
- **Verslag per worp**: punten, wie hoeveel drinkt en wie eruit moet.
- **Achtergrond die meezakt**, van mosgroene vijver tot donkere oceaan.
- **P2P multiplayer** met QR-code of link, en een modus voor één telefoon.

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
