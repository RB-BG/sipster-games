# @sipster/hub

De apex-site op `sipster.games`: een statische landingspagina die naar de negen
spellen linkt (Mexxen, Bussen, Kingsen, Yaniv, Kaputt Machen, Vijveren, Paardenrace, Fuck the Dealer, Kroegentocht) en de gedeelde `ads.txt` serveert.

Bewust géén build-tooling: alles staat kant-en-klaar in `public/`. Vercel serveert
die map één-op-één (`outputDirectory: "public"`, geen build, geen SPA-rewrite, want
een catch-all rewrite zou `/ads.txt` breken).

## Bestanden
- `public/index.html` — zelfstandige landingspagina (inline CSS, geen externe requests).
- `public/ads.txt` — autoritatief voor de apex én de subdomeinen; crawlers zoeken
  `ads.txt` op de domeinroot, dus dit dekt ook `mex./bus./king./yaniv./kaputt./vijver./horse./dealer./pubcrawl.sipster.games`.
- `public/favicon.svg`.

## Vercel
Project `sipster-games-bussen` (de naam is historisch, dit is niet het spel Bussen), root
directory `apps/hub`, domein `www.sipster.games`; `sipster.games` verwijst daarnaartoe door. Framework preset: Other. Build command: leeg. Output directory: `public`.

## AdSense
Verificatie kan via alle drie de methoden: de regel in `public/ads.txt` bevat het
publisher-ID, en `index.html` bevat zowel de `<meta name="google-adsense-account">`
als het `adsbygoogle.js`-loader-script.

Op de pagina staat één display-banner onder het spellen-overzicht, gekoppeld aan
de AdSense Display-ad-unit "Sipster" (`data-ad-slot="9882571867"`).

Dit script hoort BEWUST alleen op de hub: AdSense in de Capacitor-apps schendt het
beleid, dus de spel-apps laden het nooit (zie `@sipster/core/ads`, web-only).
