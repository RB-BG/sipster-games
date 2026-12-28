# Paardenrace: spelregels (bron van waarheid voor de engine)

Dit document is de bron van waarheid voor `src/engine/`. Paardenrace kent veel varianten; dit is de variant die deze app speelt.

Eén kaartspel van 52 kaarten, geen jokers. De vier azen zijn de paarden. De overige 48 kaarten worden geschud: 7 daarvan liggen dicht langs de baan (de baankaarten), 41 vormen de trekstapel.

## 1. Inzetten

- Elke speler kiest één paard (kleur) en zet 1 tot en met `maxInzet` slokken in. Meerdere spelers mogen op hetzelfde paard wedden.
- Een inzet staat vast. Zodra iedereen heeft ingezet, begint de race.
- De host kan medespelers op wie gewacht wordt overslaan (telefoon weggevallen, naar de wc); die doen deze race niet mee.

## 2. De race

- De baan is 8 vakken lang. Alle paarden starten op 0; vak 8 is de finish.
- De host draait steeds één kaart om. Het paard van die kleur gaat één vak vooruit.
- Zijn **alle** paarden minstens in vak N (N = 1 t/m 7) en ligt baankaart N nog dicht, dan is de volgende kaart die omgaat baankaart N. Het paard van die kleur gaat één vak **terug**. Elke baankaart gaat maar één keer om.
- Komt een paard op vak 8, dan wint het meteen; er gaat geen baankaart meer om.

De stapel kan niet opraken: zonder winnaar staan de paarden samen op hooguit 28 vakken, plus hooguit 7 stappen terug is 35 kaarten.

## 3. Halverwege: verdubbelen of niet

- Zodra het eerste paard vak 4 bereikt, stopt de race. Dat gebeurt één keer per race.
- Iedere speler met een inzet kiest: **verdubbelen** of **laten staan**. Van paard wisselen kan niet.
- Als iedereen heeft gekozen, gaat de race verder. (Een baankaart kan nooit op ditzelfde moment aan de beurt zijn: die vraagt dat alle paarden een nieuw vak halen, en dan was het eerste paard al eerder op 4.)
- De host kan ook hier spelers overslaan; hun inzet blijft dan staan.

## 4. Uitslag

"Inzet" is hier de inzet na eventueel verdubbelen.

- Op de winnaar gewed: je deelt **2x je inzet** uit aan medespelers, vrij te verdelen. Niet aan jezelf.
- Op een ander paard gewed: je drinkt **je inzet**.

| Inzet 3 | Winst | Verlies |
| --- | --- | --- |
| Laten staan | 6 uitdelen | 3 drinken |
| Verdubbeld | 12 uitdelen | 6 drinken |

Als alles is uitgedeeld, start de host een nieuwe race (de totalen lopen door) of sluit het potje af. Slaat de host een winnaar over, dan vervalt wat die nog moest uitdelen.

## Instelbare regels (`RuleConfig`)

- **`maxInzet`** (standaard 5, 1 t/m 10): de hoogste inzet per race.
