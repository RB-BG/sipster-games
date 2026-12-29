# sipster-games

Monorepo voor de Sipster borrelspellen. Elke app is een losstaande build met een
eigen Vercel-site en een eigen Capacitor-app; gedeelde, spel-agnostische code komt
(gefaseerd) in `packages/core`.

## Apps
- `apps/mexxen` — Mexxen (dobbelspel), appId `nl.mexxen.app`, domein `mex.sipster.games`.
- `apps/bussen` — Bussen (kaartspel), appId `games.sipster.bussen`, domein `bus.sipster.games`.
- `apps/kingsen` — Kingsen (kaartspel, kings cup), appId `games.sipster.kingsen`, domein `king.sipster.games`.
- `apps/yaniv` — Yaniv (kaartspel uit de Yaniv/Yousef-familie), appId `games.sipster.yaniv`, domein `yaniv.sipster.games`.
- `apps/kaputt` — Kaputt Machen (dobbelspel met zes glazen), appId `games.sipster.kaputt`, domein `kaputt.sipster.games`.
- `apps/vijveren` — Vijveren (dobbelspel met waterstelsels), appId `games.sipster.vijveren`, domein `vijver.sipster.games`.
- `apps/paardenrace` — Paardenrace (kaartspel, wedden op de azen), appId `games.sipster.paardenrace`, domein `horse.sipster.games`.
- `apps/dealer` — Fuck the Dealer (kaartspel, raad de bovenste kaart), appId `games.sipster.dealer`, domein `dealer.sipster.games`.
- `apps/kroegentocht` — Kroegentocht (mash-up van de andere spellen, in aanbouw), domein `pubcrawl.sipster.games`.

- `apps/hub` — de landingspagina op `sipster.games`, met een kaart per spel.

De spelregels per spel staan in `apps/<naam>/docs/<naam>-regels.md`.

## Packages
- `packages/core` — gedeelde laag (in opbouw, zie `apps/bussen/docs/monorepo-migratie.md`).

## Commando's (root)
- `npm run dev` — draait de dev-servers via Turborepo.
- `npm run build` / `npm run test` / `npm run lint` — over alle workspaces.

Per app kun je ook gericht draaien, bijvoorbeeld:
`npm run build -w @sipster/bussen`.

Testen op een telefoon op hetzelfde wifi-netwerk:
`npm run dev -w @sipster/kaputt -- --host`, en open het Network-adres dat Vite toont.

## Historie
mexxen en bussen zijn met behoud van git-historie geïmporteerd via `git subtree`;
commits van vóór de monorepo staan onder hun `apps/<naam>/`-pad.
