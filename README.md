
<img width="32" height="32" alt="image" src="https://github.com/user-attachments/assets/da601ae4-1599-4e6c-a09d-42d0209f5c85" />

# Eduarte Tools

Een browserextensie die het Eduarte-studentenportaal fijner maakt om te
gebruiken: automatisch inloggen op meerdere Eduarte-omgevingen, donkere modus,
thema's, widgets op de startpagina, een cijfercalculator en je rooster in je
eigen agenda. Geïnspireerd door [Study Tools voor
Magister](https://github.com/QkeleQ10/Study-Tools).

**[Installeer Eduarte Tools in de Chrome Web Store](https://chromewebstore.google.com/detail/mmjkngjpdflanccahmndkofkpgnkbcnm)**
(werkt ook in Edge) · **[Firefox Add-ons](https://addons.mozilla.org/nl/firefox/addon/eduarte-tools/)** · [Website](https://sbase25.github.io/eduarte-tools/) · Volg [@eduartetools](https://www.instagram.com/eduartetools/) op Instagram

## Nieuwe functies in de testversie

- **Nederlands en Engels** kies je boven in de pop-up. Vernieuw daarna Eduarte.
  Schoolinhoud en delen van de oorspronkelijke site blijven in hun eigen taal.
- **Presentie → Overzicht** toont hoeveel extra lesuren je aaneengesloten kunt
  missen bij een persoonlijk doel. Deel de marge door de ingestelde lesduur voor
  hele lessen. Geoorloofde en ongeoorloofde afwezigheid tellen als gemist,
  ongeregistreerde uren tellen niet mee. De school kan andere regels hanteren.
- **NS-reis instellen** staat bij het rooster. Kies beide stations en de minuten
  vóór en na de trein. Open **Plan bij NS**, kies een trein en vul de vertrektijd
  in voor de berekening vanaf huis. Hiervoor heb je geen API-sleutel nodig.
  Automatisch reisadvies is optioneel. Alleen een beheerder configureert dit
  met een abonnement op de Reisinformatie API via https://apiportal.ns.nl/,
  een Worker-secret `NS_API_KEY` en de twee limieten in `calendar-server/wrangler.toml`.
  Controleer voor publicatie de limieten en test de koppeling met een echte sleutel.
- **Teams-huiswerk** kun je handmatig opslaan via **Deadlines → + Nieuw**
  of via de rechtermuisknop op een directe Teams-link in de webversie.
  Kies **Bewaar als huiswerk in Eduarte** en vul opdracht en datum in.
  Afvinken verwijdert de lokale deadline. Het levert niets in bij Teams.
- **Teams-opdrachten automatisch** zet je aan via **Deadlines → Teams → Inschakelen**.
  Open daarna **Opdrachten** in Teams op het web (`teams.cloud.microsoft`).
  De extensie leest de zichtbare opdrachten met hun inleverdatum, toont in Teams
  een bevestiging hoeveel er zijn opgeslagen en zet ze bij je deadlines in
  Eduarte. Alles blijft in je browser; er wordt niets opgehaald op de achtergrond.
- **Menu inklappen** met de knop naast het Eduarte-logo. Het zijmenu wordt een
  smalle balk met iconen en blijft zo na herladen.

## Functies

- **Automatisch inloggen** op Eduarte/ADFS- en Microsoft-inlogpagina's van
  verschillende Eduarte- en Educus-omgevingen, met optioneel automatisch
  verzenden (geen klik nodig).
- **Cijfertools** — calculator met geselecteerde Eduarte-cijfers, gewogen
  gemiddelde en voorspelling, statistieken met cijferverdeling, een sorteerbare
  lijst en lokale JSON-back-up/import. De ingebouwde `EduarteApi`-adapter leest
  cijfers uit de resultatenpagina zelf; dit is een lokale client-API, geen
  publieke Eduarte-server-API en verstuurt geen cijfers.
- **Volledig scherm pack-opening** — open vanaf een Eduarte-pagina een pack met
  maximaal drie willekeurig gekozen echte cijfers uit de zichtbare
  resultatenpagina. De cijfers worden tijdelijk lokaal doorgegeven aan de
  extensiepagina, niet naar een server gestuurd en niet bewaard. De
  3D-packanimatie is met toestemming aangepast van Magister Ultimate Team
  v6.10.2.3.
- **Eduarte Team** — kaarten die je uit packs onthult worden lokaal verzameld
  (rarity en rating uit je echte cijfer). Stel een team van 5 samen, krijg
  teamchemie via vakgroepen (bijv. Engels + Duits), speel een penalty-minigame
  en kies seizoensthema's. Geluidseffecten worden ter plekke gesynthetiseerd;
  er is geen muziek en er worden geen gegevens verstuurd. Geïnspireerd op
  Magister Ultimate Team, met toestemming van de maker.
- **Material 3 Expressive-contextmenu** — rechtsklik op een lege plek op een
  Eduarte-pagina om Eduarte Tools of de pack-opening direct te openen. In
  invoervelden, op links en bij geselecteerde tekst blijft het browsermenu
  beschikbaar. Het menu kan in de thema-instellingen worden uitgeschakeld.
- De interface gebruikt Google's officiële
  [Material Web Components](https://material-web.dev/) voor Material 3-
  bedieningselementen, gecombineerd met Material 3 Expressive-kleur-, vorm- en
  bewegingstokens.
- **Start Dashboard Weer- & Begroeting Widget** — live temperatuur, weersicoon,
  neerslagkans en tijdgebonden begroeting direct op je Eduarte startpagina,
  met een compacte studiequote en snelkoppelingenbalk.
  Kies eenmaal **Gebruik huidige locatie** in de extensie; het weer wordt daarna
  automatisch voor je huidige locatie geladen, iedere 15 minuten vernieuwd en
  direct aangepast wanneer je locatie verandert. Een plaatsnaam blijft
  beschikbaar als alternatief.
- **Thema's**: kies uit onder andere Donker, Blauw, Paars, Smaragd,
  Nachtblauw, Sunset, OLED Zwart, Nord, Framboos of Licht. Nachtblauw heeft
  een diepblauwe achtergrond met heldere blauwe accenten en doorzichtige,
  afgeronde Eduarte-panelen. De afgeronde portaalstijl wordt standaard bij elk
  thema gebruikt en kan onafhankelijk in de instellingen worden uitgeschakeld.
- **Eigen achtergrond & Glassmorphism** — stel je eigen wallpaper URL in met
  aanpasbare achtergrondvervaging (blur) en overlay-intensiteit.
- **Typografie / Lettertypen** — kies uit strakke fonts zoals Inter, Roboto, Poppins,
  Lexend of JetBrains Mono.
- **Donkere modus & Accentkleuren** — herschrijft Eduarte's eigen CSS-tokens
  (`--color-bg`, `--color-text-primary`, ...) met dynamische accenten en custom CSS ondersteuning.
- **Eigen thema** — kies 4 basiskleuren (achtergrond, oppervlak, tekst,
  randen); de rest wordt automatisch afgeleid.
- **Rooster in je agenda** — zet je Eduarte-rooster in Outlook, Google Agenda
  of de agenda van je telefoon via een persoonlijke agenda-link. Je koppelt één
  keer je Eduarte-account (de login van de Eduarte Student-app); daarna haalt de
  extensie elke 2 uur zelf 4 weken rooster op, ook als Eduarte niet open is.
  Uitgevallen lessen krijgen ❌, gewijzigde ⚠️. Je login blijft versleuteld in je
  browser; alleen lesnaam, tijden, lokaal, docentcode en wijzigingen gaan naar de
  agendaserver. Zie het [privacybeleid](docs/privacy.html).
- **Huiswerk & Deadlines Widget** — houd zelf je huiswerk en deadlines bij
  (vak, omschrijving, datum) met kleurcodering naar urgentie, direct op het
  dashboard.
- **CSV-export cijfers** — exporteer je ingevoerde cijfers en wegingen vanuit
  de Cijfercalculator als CSV-bestand (Excel-compatibel) met één klik.
- De gewogen-gemiddelde- en voorspellingberekening is aangepast van Study Tools;
  de licentievermelding staat in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
- De agenda-koppeling werkt zoals [Eduarte-to-iCal](https://github.com/Vexirale/Eduarte-to-iCal)
  van Vexirale: de app-login met PKCE en een refresh token, de API-endpoints
  `/account/me`, `/afspraak` en `/afspraakwijzigingen`, ❌/⚠️ bij uitval en
  wijzigingen, en een vaste UID per afspraak. De code is opnieuw geschreven in
  JavaScript; dank aan Vexirale voor het uitzoekwerk.
- **Aanpasbare Sneltoetsen** — spring met een zelf ingestelde toetscombinatie
  (bijv. Alt+Shift+A voor Agenda, Alt+Shift+R voor Resultaten) direct naar een Eduarte-pagina.
- **Aan/uit-zetbare Widgets** — Pomodoro Focus Timer, Snelle Cijfercalculator en
  Snelkoppelingen, elk apart in- of uit te schakelen.
- **Meldingen-badge op extensie-icoon** — toont het aantal ongelezen items dat
  Eduarte zelf al toont (bijv. bij Berichten) als cijfer op het extensie-icoon.
  Best-effort: de detectie is generiek en kan per schoolomgeving verschillen.

## Volg ons op Instagram

Eduarte Tools heeft nu ook een Instagram-account met nieuws, tips en updates:
[@eduartetools](https://www.instagram.com/eduartetools/). Ook te vinden in de
extensie onder **Over**, en als sluitbare melding op de Eduarte-startpagina.

## Firefox

Eduarte Tools staat op [Firefox Add-ons](https://addons.mozilla.org/nl/firefox/addon/eduarte-tools/) en werkt in Firefox 128 of
nieuwer. Geef de extensie na het installeren toegang tot je Eduarte-site
(Add-ons → Eduarte Tools → Machtigingen), anders draait hij daar niet.

Zelf bouwen kan met:

```
node scripts/build-firefox.mjs
```

Dit maakt `dist/firefox/` en `dist/eduarte-tools-firefox-<versie>.zip`. Laad tijdelijk via
`about:debugging` → **Deze Firefox** → **Tijdelijke add-on laden** (kies `dist/firefox/manifest.json`),
of upload de zip naar addons.mozilla.org.

Een nieuwe versie naar Firefox Add-ons sturen: merge `main` in de branch `firefox`
en push. De workflow op die branch test, bouwt en dient de versie in bij Mozilla.

## Installatie

De makkelijkste manier: installeer Eduarte Tools via de
[Chrome Web Store](https://chromewebstore.google.com/detail/mmjkngjpdflanccahmndkofkpgnkbcnm)
of, in Firefox, via [Firefox Add-ons](https://addons.mozilla.org/nl/firefox/addon/eduarte-tools/).
Je krijgt dan ook automatisch updates.

### Zelf laden (voor ontwikkelaars)

1. Download of clone deze repository.
2. Open `chrome://extensions` in Chrome of Edge.
3. Zet **Ontwikkelaarsmodus** aan (rechtsboven).
4. Klik **Uitgepakte extensie laden** en kies de map `extension/` in deze repository.
5. Klik op het extensie-icoon, vul je gegevens in bij **Inloggen**, en
   stel je uiterlijk in bij **Uiterlijk** / **Eigen thema**.

Instellingen, inloggegevens en cijfers worden alleen lokaal in je browser
opgeslagen (`chrome.storage.local`) en nergens naartoe verzonden. Alleen als je
zelf een agenda-link maakt, gaat je rooster naar de agendaserver van Eduarte
Tools (zie het [privacybeleid](docs/privacy.html)).

Voor het weer kan de extensie, na jouw toestemming, je huidige locatie
gebruiken. De coördinaten worden lokaal bewaard en alleen naar Open-Meteo
(weer) en OpenStreetMap Nominatim (plaatsnaam) gestuurd.

## Waarom dit bestaat

Eduarte's studentenportaal draait op een server-gerenderde Java/Wicket-app
zonder een publieke JSON-API zoals Magister die heeft, dus de extensie
leest wat de pagina zelf al toont. Ze richt zich op wat robuust en breed
toepasbaar is: theming via Eduarte's eigen CSS-tokensysteem, aangevuld met
een eigen startdashboard en cijfertools.

## Mapindeling

| Pad | Wat |
| --- | --- |
| `extension/` | De extensie zelf: `manifest.json`, de scripts, `icons/` en de gebouwde popup (`popup-dist/`). **Deze map laad je als uitgepakte extensie.** |
| `popup-app/` | Bron van het instellingenvenster (Vue + Vite). `npm run build --prefix popup-app` schrijft naar `extension/popup-dist/`. |
| `test/` | Tests (`npm test`). |
| `scripts/` | `build-firefox.mjs` (Firefox-pakket) en `gen_icons.py` (iconen genereren). |
| `calendar-server/` | De server voor het agenda-abonnement. |
| `docs/` | De website op GitHub Pages. |
| `.github/workflows/` | Publicatie naar de Chrome Web Store bij een push naar `main` (Firefox Add-ons: bij een push naar de branch `firefox`). |

## Bijdragen

Heb je toegang tot een andere Eduarte-omgeving en werkt iets niet? Open een
issue met de relevante HTML (Rechtsklik → Inspecteren → Copy outerHTML) zodat
selectors gericht aangepast kunnen worden.

## Licentie

MIT — zie [LICENSE](LICENSE).
