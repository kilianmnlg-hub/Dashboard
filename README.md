# Kilian – Dashboard

Statisches HTML/CSS/JS-Dashboard mit Überblick über Bricklink, Bricks On The Floor,
The Brainwalkers, Jahresziele, Zeittracker, Google Kalender und Tages-To-Do. Installierbar
als PWA ("Zum Homescreen hinzufügen"). Keine Frameworks, kein Build-Schritt.

## Dateien

- `index.html`, `styles.css`, `script.js` — das Dashboard selbst
- `health.js`, `health.css` — Abschnitt "Gesundheit" (Google Health), siehe unten
- `private.js` — holt vor dem Start `data.js` aus dem **privaten** Repo `dashboard-privat` und startet erst dann `script.js` (siehe Abschnitt "Privater Daten-Speicher")
- `data.js` — alle Inhalte/Zahlen; liegt **nicht mehr in diesem öffentlichen Repo**, sondern in `dashboard-privat`. Manuelle Felder trägst du dort von Hand ein;
  automatisierte Felder werden von den Skripten überschrieben (siehe unten)
- `scripts/sync-all.mjs` — zieht **alle** automatisierbaren Daten und schreibt sie
  in `data.js`. Ruft die Fetcher in `scripts/fetchers/` nacheinander auf (nicht parallel,
  da youtube.mjs und tiktok.mjs beide das `goals`-Array aktualisieren):
  - `time-tracker.mjs` — Notion "Zeittracker" (Historie für die Zeittracker-Sektion), `push-timetracker.mjs` schreibt im Dashboard erfasste Zeiten nach Notion
  - `youtube.mjs` — YouTube-Abonnenten/Video-Anzahl/letztes **Longform**-Upload-Datum
    (Bricks On The Floor, The Brainwalkers) → speist auch die Upload-Rhythmus-Ampel und erkennt neue Videos für die After-Upload-Checkliste
  - `tiktok.mjs` — TikTok-Follower (@bricksonthefloor) per Profilseiten-Scrape
  - `bricklink.mjs` — offene Bricklink-Bestellungen (Versand-Alarm) + Umsatz pro Woche
    und pro Monat (Umsatz-Trend-Charts)
- `.github/workflows/sync-all.yml` — automatischer Sync jeden Morgen kurz vor 8 Uhr (vom Push-Worker gestartet, GitHub-Zeitplan als Rückfall)
  (plus manuell auslösbar über den Sync-Button im Dashboard oder den Actions-Tab)
- `.github/workflows/protect-private.yml`, `scripts/protect-sync-data.py` — Schutz gegen überschreibende Geräte, arbeitet im privaten Repo (siehe Abschnitt "Schutz gegen überschreibende Geräte")
- `.github/workflows/check-uploads.yml` — stündlicher Schnellcheck auf neue YouTube-Videos (schreibt `data.js` nur, wenn eines dazugekommen ist), siehe Abschnitt "After-Upload-Checkliste"
- `.github/workflows/check-prices.yml` — regelmäßige Kontrolle des Preis-Checks alle 2 Stunden und auf Knopfdruck (schreibt `data.js` nur bei einer Änderung), siehe Abschnitt "Shop-Radar"
- `boot.js` — startet `script.js`, sobald die privaten Daten geladen sind (eigene Datei, damit `index.html` keine eingebetteten Skripte braucht)
- `scripts/lib/datafile.mjs` — liest `data.js` als Daten (JSON), ohne sie auszuführen
- `scripts/lib/goalplan.mjs` — Zielplan: Ziele für das nächste Jahr im Voraus festlegen, Wechsel zum Stichtag, Stände aus den Rohzahlen (siehe Abschnitt "Ziele für das nächste Jahr (Zielplan)")
- `scripts/lib/income.mjs` — Einnahmen-Schätzung aus dem Aufrufzähler des Kanals (siehe Abschnitt "Einnahmen-Schätzung (YouTube)")
- `scripts/lib/uploads.mjs` — Vergleich der abgerufenen Videos mit dem letzten Stand (welches Video ist neu?), ohne Node-Abhängigkeiten
- `manifest.webmanifest`, `icon-*.png`, `sw.js` — machen das Dashboard als PWA installierbar
- `scenery.js` — Pixel-Dschungel: das animierte Pixelbild hinter der Brain-Karte (und als Streifen über einigen Bereichen) mit den Easter Eggs (siehe Abschnitt "Pixel-Dschungel")
- `guests.js`, `guests-data.js` — Pixel-Gäste: 255 Film-, Serien- und Spielfiguren als Easter Eggs im Dashboard mit Skilltree (siehe Abschnitt "Pixel-Gäste"); `guests-data.js` ist erzeugt (Sprites und Level-Themen)
- `totop.js` — Nach-oben-Knopf nur am Rechner: kleines Feld unten rechts, erscheint nach etwas Scrollen und scrollt zum Seitenanfang (Stil `.to-top` in `styles.css`, am Handy gibt es das Sprungmenue)
- `palette.js` — Schnellsuche und Befehle (siehe Abschnitt "Schnellsuche")
- `msgseen.js` — merkt sich, welche Bricklink-Nachrichten du geöffnet hast (siehe Abschnitt "Ungelesene Nachrichten")
- `community.js` — Community-Post-Rhythmus für Bricks On The Floor und The Brainwalkers: Knopf GEPOSTET, Ampel, Zähler, Erinnerung (siehe Abschnitt "Community-Post-Rhythmus")
- `coop.js` — Kooperationsanfragen aus dem Postfach: Hinweise mit ANTWORTEN / IGNORIEREN, Liste, Wahl in der Cloud (siehe Abschnitt "Kooperationsanfragen (Postfach-Check)")
- `uploadcal.js`, `uploadcal.css` — Upload-Kalender: Videoideen, Community-Posts und Termine beider Kanäle in einem Plan (siehe Abschnitt "Upload-Kalender")
- `shopradar.js` — Shop-Radar: Ausklappmenü in der Bricklink-Karte (Hinweise, Kennzahlen, Zeit und Umsatz, Lager, Wochenziel aus dem Jahresziel, Bestseller pro Monat, Rabattvorschlag und Preis-Check mit Bildern, jeder Bereich einzeln ein- und ausklappbar; siehe Abschnitt "Shop-Radar")
- `afterupload.js` — After-Upload-Checkliste: erscheint ganz oben, sobald ein neues Video erkannt wird (siehe Abschnitt "After-Upload-Checkliste")
- `room.js` — Anbindung des Minigames "Mein Raum" (Kachel, Stunden und Level, Spielstand in der Cloud, Spiel als Vollbild-Overlay; siehe Abschnitt "Mein Raum")
- `raumspiel/index.html` — das Minigame selbst: ein eigenständiges isometrisches Pixelspiel in einer einzigen Datei (gebaut aus dem Spiele-Projekt, Quellcode liegt dort); `raumspiel/vorschau.png` ist das Kachelbild, bis dein eigener Raum gespeichert ist
- `training.js` — Training: Trainingsplan, Workout-Modus und Verlauf mit Statistiken, mit selbst gezeichneten Pixel-Symbolen (siehe Abschnitt "Training")
- `training-data.json` (im privaten Repo) — Cloud-Datei des Trainings (Pläne, Einheiten, eigene Übungen); entsteht beim ersten Speichern und wird direkt aus dem Browser aktualisiert
- `outfit-core.js`, `outfit-photo.js`, `outfit-collage.js`, `outfit-inspo.js`, `outfit-gen.js`, `outfit-genui.js`, `outfit-ui.js`, `outfit.css` — Outfits: Kleiderschrank mit freigestellten Fotos, Collage-Editor, Nach Foto nachbauen und der Generator (siehe Abschnitt "Outfits"); die Daten liegen in einem **privaten** zweiten Repo, nicht hier
- `lego.js`, `lego.css` — LEGO-Sammlung: Sets mit Einkaufspreisen, Bricklink-Wert, Rendite und Verlauf (siehe Abschnitt "LEGO-Sammlung"); die Daten liegen im **privaten** Repo
- `scripts/lego-prices.mjs`, `scripts/lib/lego.mjs`, `.github/workflows/lego-prices.yml` — holen die Bricklink-Werte der Sets (täglich im 08:00-Sync, sofort nach "+ SET")
- `scripts/bricklink-price.mjs`, `scripts/lib/priceedit.mjs`, `.github/workflows/bricklink-price.yml` — ändern auf Knopfdruck den Preis eines Lots bei Bricklink (Knopf PREIS ANPASSEN im Preis-Check des Shop-Radars, siehe Abschnitt "Shop-Radar")
- `worker/outfit-worker.js` — Cloudflare-Worker für die KI-Erkennung der Outfits (kostenlos mit der Cloudflare-KI oder mit Claude, Einrichtung steht im Kopf der Datei)
- `push.js`, `push.css`, `badge-96.png`, `worker/push-worker.js` und die `push`-Ereignisse in `sw.js` — echte Handy-Benachrichtigungen und das Status-Fenster (siehe Abschnitt "Benachrichtigungen (Web-Push)")
- `habits-data.json` (im privaten Repo) — Cloud-Kopie des Habit-Trackers, wird vom Sync-Button im Dashboard
  direkt aus dem Browser aktualisiert (siehe Abschnitt "Habit-Tracker")
- `sync-data.json` (im privaten Repo) — Cloud-Kopie von Video-Ideen, Studium-Termin, Tages-To-Do und
  Aufgaben, ebenfalls vom Sync-Button direkt aus dem Browser aktualisiert (siehe
  Abschnitt "Cloud-Sync: Video-Ideen / Studium-Termin / Tages-To-Do / Aufgaben / Einkaufsliste")

## Privater Daten-Speicher (Repo `dashboard-privat`)

Dieses Repo ist öffentlich, weil GitHub Pages in der kostenlosen Stufe nur öffentliche Repos ausliefert. Damit Zahlen und Persönliches nicht für jeden lesbar sind,
liegen sie seit der Umstellung im Oktober 2026 in einem **zweiten, privaten** Repo `dashboard-privat`. Hier bleibt nur der Code.

| Wo | Was |
|---|---|
| **Öffentlich** (dieses Repo) | Code (`index.html`, `script.js`, `private.js` …), Symbole und Bilder, Workflows, Skripte, Worker-Code, Anleitung |
| **Privat** (`dashboard-privat`) | `data.js` (Kennzahlen, Bricklink, Notizen, Ziele), `sync-data.json`, `habits-data.json`, `training-data.json`, `lego-data.json`, `lego-prices.json`, `lego-img.json` |
| **Privat, eigene Repos** | Outfits (`outfit-daten`) |

**Wie das Dashboard an die Daten kommt:** `private.js` lädt `data.js` über die GitHub-API aus dem privaten Repo, **bevor** `script.js` startet (der Start am Ende von `index.html` wartet darauf).
Dazu nimmt es denselben GitHub-Token wie der Sync-Knopf (nur im Browser, `localStorage` `dashboard-gh-token`). Fehlt der Token oder klappt der Zugriff nicht, erscheint statt des Dashboards ein Hinweis
(*Token fehlt*, *Token ungültig*, *Zugriff verweigert*, *Privates Projekt nicht gefunden*, *Keine Verbindung*) mit Eingabefeld für den Token und Knopf zum Neuversuch. Dasselbe private Repo nutzen
danach alle Cloud-Dateien (Habits, Sync, Training); `private.js` trägt dafür `github.dataOwner` und `github.dataRepo` in `DASHBOARD_DATA` ein, `github.owner` und `github.repo` bleiben für den Workflow-Start
(Sync-Knopf, Status). Ein privates Repo antwortet ohne Zugriff mit 404: das gilt nie als "noch kein Stand", ohne Token wird gar nicht gelesen. Anderes Repo oder anderer Besitzer pro Gerät:
`localStorage` `dashboard-private-repo` und `dashboard-gh-owner`.

**Token:** der fine-grained Token braucht weiter **Actions: Read and write** und **Contents: Read and write** für das öffentliche Dashboard-Repo (Sync-Knopf, Status) und zusätzlich
**Contents: Read and write** für `dashboard-privat` (unter *Settings → Developer settings → Fine-grained tokens* bearbeiten und das zweite Repo unter "Repository access" ergänzen).

**Workflows:** laufen weiter im öffentlichen Repo (private Repos haben nur 2.000 Gratis-Minuten pro Monat). Sie checken `dashboard-privat` zusätzlich nach `private/` aus, lesen und schreiben dort
(`DATA_DIR=private`, siehe `scripts/sync-all.mjs`, `scripts/push-timetracker.mjs`) und pushen dorthin. Dafür gibt es das Secret **`PRIVATE_DATA_TOKEN`**: ein eigener fine-grained Token, nur für
`dashboard-privat`, Permission *Contents: Read and write*. Die Workflows selbst haben im öffentlichen Repo nur `contents: read`.
Die geplanten Workflows (`sync-all`, `check-uploads`, `protect-private`) prüfen zuerst, ob dieses Secret gesetzt ist. Fehlt es (zum Beispiel nach dem Neuanlegen des Repos),
überspringen sie ihren Lauf mit einer Warnung im Protokoll, statt jedes Mal mit einer Fehlermail zu scheitern. Ein abgelaufener oder falscher Token scheitert weiterhin laut.

**Absicherung:** `data.js` wird nur als Daten gelesen (JSON zwischen `DASHBOARD_DATA =` und `};`), nie als Programm ausgeführt: im Dashboard (`private.js`), im Sync (`scripts/lib/datafile.mjs`) und
im Worker. `index.html` hat eine Schutzrichtlinie (Content-Security-Policy): Skripte nur aus eigenen Dateien, jsDelivr (Freisteller) und Google (Kalender), Verbindungen nur zu den genutzten
Diensten, keine eingebetteten Skripte. Wer einen neuen Dienst einbaut, muss ihn dort eintragen, sonst blockiert ihn der Browser.

**Cloudflare-Worker (Web-Push):** liest die Daten über die GitHub-API aus dem privaten Repo. Dafür im Worker die Variable `DATA_REPO` (`besitzer/dashboard-privat`) und das Secret `DATA_TOKEN`
(Token mit *Contents: Read* auf `dashboard-privat`) setzen; ohne beide versucht er noch die alte öffentliche Seite (`DATA_BASE`), die nach der Umstellung keine Daten mehr hat.

**Lokales Brain-Map-Skript:** `scripts/sync-brainmap.ps1` arbeitet in einer lokalen Kopie von `dashboard-privat` (`%LOCALAPPDATA%\dashboard-privat`, wird beim ersten Lauf geklont; der Git-Zugang ist derselbe wie für
dieses Repo) und pusht dorthin. Den Obsidian-Vault sucht es neben dem Dashboard-Ordner (`OneDrive\Claude\Kilian Obsidian`), alternativ über die Umgebungsvariable `DASHBOARD_VAULT`.

**Läuft regelmäßig:** Der Windows-Task "Dashboard Brain-Map Sync" startet täglich um 08:15 `scripts/run-brainmap-sync.ps1` (als dein Benutzer, ohne Administratorrechte).
War der PC um die Zeit aus, holt Windows den Lauf beim nächsten Start nach, der Vault wird also mindestens einmal pro Woche abgeglichen, solange der PC läuft.
`run-brainmap-sync.ps1` führt `sync-brainmap.ps1` ohne Rückfragen aus (Git darf im Hintergrund nicht nach einem Passwort fragen) und schreibt jeden Lauf nach
`%LOCALAPPDATA%\dashboard-brainmap-sync.log`. Wann zuletzt abgeglichen wurde, steht in `brainMap.syncedAt` (`data.js` im privaten Repo).
Einrichten einmal pro PC (PowerShell, im Dashboard-Ordner):

    $a = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$PWD\scripts\run-brainmap-sync.ps1`""
    $s = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
    Register-ScheduledTask -TaskName "Dashboard Brain-Map Sync" -Action $a -Trigger (New-ScheduledTaskTrigger -Daily -At 08:15) -Settings $s -Force

**Keine Kundendaten:** Von den offenen Bricklink-Bestellungen speichert der Sync nur Status und Bestelltag (kein Name, keine Adresse, kein Betrag, keine Bestellnummer). Bei den Nachrichten stehen nur Bestellnummer,
Nachrichten-ID und Zeitpunkt in den Daten, nie ein Text oder ein Name.
Auch die **Protokolle der Actions** (im öffentlichen Repo für jeden lesbar) nennen keine Zahlen aus dem Shop, keine Set-Nummern, Namen oder Preise: Bricklink-Abrufe melden nur "abgerufen", das LEGO-Skript schreibt Fehler
statt ins Protokoll in den Eintrag des Sets in `lego-prices.json` (Feld `err`, privates Repo).

**Neu angelegt am 30.10.2026:** Dieses Repo wurde ohne Verlauf neu angelegt, die frühere Fassung samt Verlauf ist gelöscht. Es enthält nur Code. Gespeichert werden aus dem Bricklink-Shop nur Zahlen
(Anzahlen, Umsatzsummen, Bestell- und Nachrichtennummern, Zeitpunkte), nie Namen, Adressen oder Texte von Kunden.

## Lokal ansehen

`data.js` wird aus dem privaten Repo geholt (siehe "Privater Daten-Speicher"), dafür braucht die Seite Internet und deinen GitHub-Token. Ohne Server per Doppelklick auf `index.html` geht
es trotzdem (der Token wird dann einmal abgefragt; nur der Service Worker/PWA-Teil braucht http/https, siehe Abschnitt "PWA" unten).
Alternativ liegt `preview.ps1` bei (Rechtsklick → "Mit PowerShell ausführen"),
das startet einen lokalen Server auf `http://localhost:8934/`.

## Was automatisch synchronisiert wird — und was nicht

| Daten | Quelle | Status |
|---|---|---|
| Zeittracker: Historie (YouTube/Bricklink-Stunden) | Notion "Zeittracker" | ✅ automatisch |
| Abonnenten Bricks On The Floor & Brainwalkers | YouTube Data API | ✅ automatisch |
| Video-Anzahl Brainwalkers | YouTube Data API | ✅ automatisch |
| Letztes Longform-Upload-Datum (Upload-Rhythmus-Ampel, Shorts zählen nicht) | YouTube Data API | ✅ automatisch |
| Offene Bricklink-Bestellungen / Versand-Alarm | Bricklink API | ✅ automatisch |
| Umsatz-Trend pro Woche & pro Monat (Bricklink) | Bricklink API | ✅ automatisch |
| Lager: Lots, Teile, Lagerwert, Alter, neu eingestellt, Ladenhüter-Liste (Shop-Radar) | Bricklink API (Inventar) | ✅ automatisch, siehe Abschnitt "Shop-Radar" |
| Bestseller pro Monat (Shop-Radar) | Bricklink API (Positionen der Bestellungen) | ✅ automatisch, siehe Abschnitt "Shop-Radar" |
| Preis-Check: Teile und Minifiguren mit starker Abweichung vom 6-Monats-Schnitt (Shop-Radar) | Bricklink API (Price Guide) | ✅ automatisch in Etappen, siehe Abschnitt "Shop-Radar" |
| TikTok-Follower (@bricksonthefloor) | TikTok-Profilseite (Scrape) | ✅ automatisch, siehe Hinweis unten |
| Wochenvergleich-Trendpfeile (Abos, Bricklink-Umsatz) | abgeleitet aus obigen Quellen | ✅ automatisch, siehe Hinweis unten |
| Views und Umsatz (28 Tage), Bricks On The Floor | YouTube Data API (Aufrufzähler des Kanals, Umsatz = 2 € je 1.000 Aufrufe) | ✅ als Schätzung, sobald 28 Tage Verlauf da sind, siehe Abschnitt "Einnahmen-Schätzung (YouTube)" |
| Wiedergabezeit (28 Tage) | — | ❌ manuell (siehe unten, warum) |
| Ungelesene Bricklink-Nachrichten (nur Nachrichten zu Bestellungen) | Bricklink API + dein Abhaken im Dashboard | ✅ automatisch, siehe Abschnitt "Ungelesene Nachrichten" |
| Bricklink Store-Besuche, Feedback gesamt, Drive-Thru-Mails, Ohne Feedback | — | ❌ manuell (siehe unten, warum) |
| Ziel-Fortschritt (YouTube-Umsatz pro Monat) | aus der Einnahmen-Schätzung | ✅ sobald es die 28-Tage-Schätzung gibt (Mitte Januar 2027), bis dahin von Hand |
| Ziele aus Rohzahlen: Lots im Shop, Minifiguren (Stück), Bricklink-Jahresumsatz (nur im Zielplan) | Bricklink API | ✅ automatisch, siehe Abschnitt "Ziele für das nächste Jahr (Zielplan)" |
| Nächste Video-Idee | — | eigene Notiz, ✅ Cloud-Sync über Sync-Button (siehe unten) |
| Nächste Prüfung/Abgabe (Studium) | — | eigene Notiz, ✅ Cloud-Sync über Sync-Button (siehe unten) |
| Tages-To-Do | — | eigene Notiz, ✅ Cloud-Sync über Sync-Button (siehe unten) |
| Aufgaben (persistent) | — | eigene Notiz, ✅ Cloud-Sync über Sync-Button (siehe unten) |
| Training (Pläne, Einheiten, eigene Übungen) | — | eigene Daten, ✅ Cloud-Sync automatisch und über den Sync-Button, dazu lokale Kopie am Gerät (siehe Abschnitt "Training") |

**Warum nicht alles automatisch geht:**
- YouTube **Views/Wiedergabezeit/Umsatz** stammen aus YouTube Analytics, nicht aus der
  öffentlichen Data API. Das erfordert einen OAuth2-Login des Kanalinhabers (Consent-Flow
  im Browser) statt eines einfachen API-Keys — für einen unbeaufsichtigten täglichen
  Cronjob deutlich aufwändiger einzurichten. Bei Bedarf später nachrüstbar. Views und Umsatz
  von Bricks On The Floor ersetzt eine **Schätzung** aus dem öffentlichen Aufrufzähler (nächster Abschnitt),
  die Wiedergabezeit bleibt von Hand.
- Bricklink bietet **keine API** für Store-Besuche, aggregiertes Feedback oder deine
  "Drive-Thru-Mail"-Zähler an. Automatisiert wird gezielt das, was die Order-API
  tatsächlich hergibt: offene Bestellungen und deren Status.

## Einrichtung: die drei Datenquellen

### 1. Notion (Zeittracker)

1. [notion.so/my-integrations](https://www.notion.so/my-integrations) → "New integration"
   → Namen vergeben (z.B. "Dashboard") → Token kopieren (`secret_...` oder `ntn_...`).
2. Deine "Zeittracker"-Datenbank in Notion öffnen → "..." Menü → "Connections" →
   die neue Integration hinzufügen.
3. Token als GitHub-Secret `NOTION_TOKEN` hinterlegen (siehe "GitHub Secrets" unten).
4. **Für den Zeittracker im Dashboard:** Die Integration braucht in den Einstellungen (notion.so/my-integrations →
   "Capabilities") zusätzlich **"Insert content"** und **"Update content"**, damit im Dashboard erfasste Zeiten nach Notion
   geschrieben werden können. Ohne diese Rechte läuft alles weiter (Lesen), nur der Abgleich Dashboard → Notion meldet im
   Actions-Log eine Warnung.

### 2. YouTube (Abonnenten)

1. [console.cloud.google.com](https://console.cloud.google.com) → Projekt anlegen
   (oder ein bestehendes nutzen) → "APIs & Services" → "Library" → **"YouTube Data API v3"**
   aktivieren.
2. "APIs & Services" → "Credentials" → "Create Credentials" → "API key". Kein OAuth
   nötig, da nur öffentliche Statistiken abgefragt werden.
3. Als GitHub-Secret `YOUTUBE_API_KEY` hinterlegen. Kostenlos im Rahmen des
   Standard-Kontingents (10.000 Einheiten/Tag, ein täglicher Sync verbraucht ~3).

### 3. Bricklink (offene Bestellungen / Versand-Alarm)

1. Auf [bricklink.com/v2/api/register_consumer.page](https://www.bricklink.com/v2/api/register_consumer.page)
   eine neue "Consumer"-App registrieren → du erhältst **Consumer Key** und
   **Consumer Secret**.
2. Auf derselben Seite (oder unter "API" → "Manage Tokens") einen Token für diese
   App erzeugen → du erhältst **Token Value** und **Token Secret**.
3. Alle vier Werte als GitHub-Secrets hinterlegen:
   `BRICKLINK_CONSUMER_KEY`, `BRICKLINK_CONSUMER_SECRET`,
   `BRICKLINK_TOKEN_VALUE`, `BRICKLINK_TOKEN_SECRET`.
4. **Wichtig, einmal prüfen:** `scripts/fetchers/bricklink.mjs` markiert Bestellungen
   mit Status `PAID`, `PACKED` oder `READY` als "noch zu verschicken". Falls dein
   Bricklink-Workflow andere Status-Bezeichnungen nutzt, als zusätzliches Secret/Env
   `BRICKLINK_SHIP_STATUSES` mit deiner eigenen kommagetrennten Liste überschreiben
   (z.B. `PAID,PACKED`).
5. Für die Umsatz-Trends werden zusätzlich archivierte ("filed") Bestellungen
   abgefragt: standardmäßig die letzten 8 Wochen (Wochenchart) bzw. 6 Kalendermonate
   (Monatschart). Anpassbar über `BRICKLINK_REVENUE_WEEKS` bzw. `BRICKLINK_REVENUE_MONTHS`.

### GitHub Secrets hinterlegen

Repo → **Settings → Secrets and variables → Actions → New repository secret**,
für jeden der oben genannten Namen einmal wiederholen. Jede Datenquelle ist optional:
fehlt ein Secret, überspringt `sync-all.mjs` nur diese eine Quelle (mit Warnung im
Log) statt komplett abzubrechen.

## Kostenlos hosten (GitHub Pages)

```bash
git init
git add .
git commit -m "Dashboard"
git branch -M main
git remote add origin https://github.com/<dein-user>/<repo-name>.git
git push -u origin main
```

Dann im Repo: **Settings → Pages → Source: "Deploy from a branch" → Branch: `main` / `root`**.
Nach ein bis zwei Minuten ist es unter `https://<dein-user>.github.io/<repo-name>/` live.

Trag danach in `data.js` unter `github: { owner: "...", repo: "..." }` deinen
GitHub-Benutzernamen und Repo-Namen ein — das nutzt der Sync-Button im Dashboard,
um den richtigen Workflow anzustoßen. Lässt du es leer, fragt dich der Button beim
ersten Klick danach und merkt es sich im Browser.

## Sync auslösen

- **Automatisch:** läuft jeden Morgen kurz vor 8 Uhr (deutsche Zeit) von selbst und
  synchronisiert alle Quellen, sobald deren Secrets hinterlegt sind. Gestartet wird er vom Push-Worker
  (siehe "Pünktliche Abläufe"), der GitHub-Zeitplan dient als Rückfall.
- **Manuell im Dashboard:** Button "Sync" oben rechts. Fragt beim ersten Klick
  einmalig nach einem GitHub Personal Access Token (siehe nächster Abschnitt) und
  merkt sich das im Browser — danach reicht ein Klick.
- **Manuell über GitHub:** Repo → Tab "Actions" → Workflow "Sync all dashboard data"
  → Button "Run workflow".
- **Manuell lokal:**
  ```bash
  NOTION_TOKEN=... YOUTUBE_API_KEY=... BRICKLINK_CONSUMER_KEY=... BRICKLINK_CONSUMER_SECRET=... BRICKLINK_TOKEN_VALUE=... BRICKLINK_TOKEN_SECRET=... node scripts/sync-all.mjs
  ```
  Mit `DATA_DIR=<Ordner>` schreibt das Skript `data.js` in eine lokale Kopie von `dashboard-privat` (ohne die Angabe in den Hauptordner). Danach dort `git add data.js && git commit -m "Sync" && git push`,
  damit es online sichtbar wird.

### Sync-Button: welcher Token, und warum sicher

Der Button ruft die GitHub-API auf, um denselben Workflow anzustoßen, der auch
automatisch läuft (`sync-all.yml`). Dafür braucht er einen **GitHub Personal
Access Token** — anlegen unter
[github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new)
(**fine-grained**, nicht "classic"):

- "Repository access" → nur dein Dashboard-Repo **und** `dashboard-privat` auswählen
- "Permissions" → "Actions" → **"Read and write"** (für den Sync-Button)
- "Permissions" → "Contents" → **"Read and write"** (für die Daten im privaten Repo: ohne sie startet das Dashboard
  gar nicht, siehe "Privater Daten-Speicher"; auch der Habit-Tracker-Cloud-Sync braucht sie)

Dieser Token landet **nirgends im Code oder Repo** — er wird nur einmal im
Browser abgefragt und lokal in `localStorage` auf deinem eigenen Gerät gespeichert
(einer der wenigen Werte, die bewusst im Browser bleiben — siehe Abschnitt "Cloud-only").
Ein Token mit voller Repo-Berechtigung würde ich hier nicht eintragen; die
fine-grained Variante oben kann wirklich nur Workflows anstoßen und diese zwei Dateien
schreiben, sonst nichts.

## Versand-Alarm (Bricklink)

Der Banner ganz oben im Dashboard erscheint automatisch, sobald
`bricklinkOrders.pendingShipments` (befüllt von `scripts/fetchers/bricklink.mjs`)
mindestens einen Eintrag enthält, und verschwindet von selbst, sobald eine
Bestellung nicht mehr in den "noch zu verschicken"-Status fällt. Mit dem ×
lässt er sich für die aktuelle Browser-Sitzung ausblenden.

## Ungelesene Nachrichten (Bricklink)

Die Bricklink-API kennt **keinen allgemeinen Posteingang**, nur die Nachrichten zu einzelnen Bestellungen (`GET /orders/{id}/messages`), und sie verrät **nicht, was du in
Bricklink schon gelesen oder geöffnet hast**: die Nachrichten haben nur `body`, `dateSent`, `from`, `messageID`, `subject` und `to`, die Bestellungen gar kein Lese-Feld
(`GET /notifications` liefert nur ungelesene Push-Meldungen an Programme, keinen Lesestatus deines Postfachs). Deshalb teilen sich zwei Stellen die Arbeit:

1. **Der Sync** (`scripts/fetchers/bricklink.mjs`) prüft bei jedem Lauf die noch nicht abgeschlossenen Bestellungen und alle der letzten 120 Tage (neueste zuerst, höchstens 150
   Abfragen) und listet die **offenen Käufer-Nachrichten** einzeln auf: alle Nachrichten des Käufers nach der letzten Nachricht des Shops. Das Ergebnis steht in
   `data.bricklinkMessages` (`items` = je Nachricht Bestellnummer, Nachrichten-ID und Zeitpunkt, höchstens 10 je Bestellung und 120 insgesamt; `unanswered` = Zahl der Bestellungen
   mit offener Nachricht, dazu `checkedOrders`, `ordersWithMessages`, `failed`, `fields`, `checkedAt`, `lastError`). Es werden nie Inhalte oder Namen gespeichert, weil das Repo öffentlich ist.
   **Neues Feedback** schickt Bricklink ebenfalls als Nachricht. Der Sync holt dafür die erhaltenen Bewertungen (`GET /feedback?direction=in`) und kennzeichnet Nachrichten, die
   höchstens 2 Minuten neben einem Feedback zur selben Bestellung liegen (`fb: true`). Sie zählen nicht als Nachricht, sondern erscheinen als "neues Feedback"; auch die
   Handy-Meldung heißt dann so (Worker). `feedbackUser` ist dein eigener Bricklink-Name für den Link zur Feedback-Seite.
2. **Das Dashboard** (`msgseen.js`) merkt sich, welche dieser Nachrichten du **geöffnet** oder abgehakt hast. **Ungelesen** heißt: offene Käufer-Nachricht, die du noch nicht
   geöffnet hast. Antwortest du in Bricklink, verschwindet die Nachricht beim nächsten Sync von selbst, weil dann die letzte Nachricht vom Shop kommt.

- **Hinweis ganz oben:** "Bricklink: N Nachrichten ungelesen · neues Feedback" mit einer Marke je Bestellung (`#Bestellnummer · Anzahl`; nur Feedback: `· Feedback`, die Marke öffnet
  dann deine Feedback-Seite). Ein Klick auf die Marke öffnet die Bestellung in Bricklink
  (neuer Tab) und hakt ihre Nachrichten ab, "ALLE GELESEN" hakt alles auf einmal ab (für Nachrichten, die du direkt in Bricklink geöffnet hast). Das Kreuz blendet den Hinweis nur für
  die Sitzung aus.
- **Karte Bricklink:** Zeile "Nachrichten ungelesen" mit derselben Zahl (Stand des letzten Syncs minus deine Häkchen).
- **Wo das Abhaken liegt:** in der Cloud (Feld `msgSeen` in `sync-data.json`: Liste der Nachrichten-IDs, höchstens 300), damit Handy und PC dasselbe wissen. Es wird nur vereinigt, nie
  zurückgenommen; solange nichts abgehakt ist, fehlt das Feld.
- **Bis zum ersten Sync mit Einzelnachrichten** (nach dem Update) kennt `data.js` die Liste noch nicht: dann steht weiter die bisherige Zahl als "unbeantwortet", ohne Marken. Einmal
  Sync drücken (oder den täglichen Lauf abwarten), danach erscheint "ungelesen".
- **Nicht erfasst:** Nachrichten, die nicht zu einer Bestellung gehören (z.B. Fragen vor dem Kauf), und Nachrichten zu Bestellungen, die älter als 120 Tage und abgeschlossen sind.
- Der Link nutzt `https://www.bricklink.com/orderDetail.asp?ID=<Bestellnummer>`; ändert Bricklink diese Adresse, steht sie als `BL_ORDER_URL` in `script.js`.
- Schlägt die Abfrage fehl (z.B. fehlende Berechtigung), bleibt der letzte gute Stand stehen und `lastError` nennt den Grund; der Rest des Syncs läuft normal weiter.
- Einstellbar über Umgebungsvariablen im Workflow: `BRICKLINK_MESSAGES=off` (abschalten), `BRICKLINK_MESSAGE_DAYS`, `BRICKLINK_MESSAGE_MAX_ORDERS`.

## Umsatz-Trend (Bricklink)

Zwei kleine Charts nebeneinander unter den Business-KPIs — **Wöchentlich** und
**Monatlich** — erscheinen automatisch sobald `bricklinkRevenue.weekly` bzw.
`.monthly` (befüllt von `scripts/fetchers/bricklink.mjs`) Daten enthalten.
Wöchentlich zeigt die letzten `BRICKLINK_REVENUE_WEEKS` Kalenderwochen (Default
8), monatlich die letzten `BRICKLINK_REVENUE_MONTHS` Kalendermonate (Default 6).
Storniert/nicht bezahlte Bestellungen zählen in beiden nicht mit. Der Abruf beginnt am Montag der ältesten Woche
und am 1. des ältesten Monats (nicht mitten drin), damit auch die älteste Woche und der älteste Monat vollständig sind;
`weeklyFrom`/`monthlyFrom` in `bricklinkRevenue` sagen, ab wann die Listen vollständig sind (Wochen ohne Bestellung fehlen in der Liste).

## Shop-Radar (Bricklink)

Ausklappmenü **SHOP-RADAR** in der Karte "Bricklink Store" (zu, bis du es öffnest; die Zeile zeigt die Zahl der Hinweise und den wichtigsten). Aufgeklappt nimmt die
Karte am Rechner die ganze Reihe, am Handy die ganze Breite. Es beantwortet "Warum läuft der Shop (nicht)?" mit festen Regeln, keiner Schätzung.

**Bereiche ein- und ausklappen:** Ein Klick auf die Überschrift eines Bereichs (Pfeil davor) klappt ihn ein oder aus. Zugeklappt steht daneben das Wichtigste in einer Zeile, zum Beispiel beim
Preis-Check "191 zu teuer · 0 zu billig · 98 erledigt"; der Inhalt wird dann gar nicht erst gebaut (am Handy also auch keine Bilder geladen). Welche Bereiche zu sind, merkt sich der Browser
(`localStorage` `dashboard-shopradar-ui`, Feld `closed`; Handy und Rechner also getrennt, am Anfang ist alles offen). Der Hinweis oben und die Handy-Meldung "seit 2 Wochen im Rabatt" (`#rabatt`)
klappen den Rabattvorschlag von selbst auf. Die Bereiche:

- **Hinweise** (rot, gelb, grün, die schlimmsten zuerst): Bestellungen pro Woche (letzte 4 volle Wochen gegen die 4 davor, gelb ab −25 %, rot ab −40 %), Ø Warenkorb (letzter voller
  Monat gegen den Schnitt der Monate davor), Bricklink-Zeit gegen dein Wochen-Soll im Zeittracker, Lager (Tage seit dem letzten neuen Lot: gelb ab 7, rot ab 14; Anteil Lots über ein Jahr)
  und das **Jahresziel Teile** (bei deinem Tempo: grün ab Ziel, gelb ab 90 %, sonst rot).
- **Kennzahlen:** Umsatz im letzten vollen Monat (gegen den Vormonat und den besten Monat), Bestellungen pro Woche, Ø Warenkorb, Umsatz pro Bricklink-Stunde (Umsatz, nicht Gewinn; dazu YouTube
  als Vergleich: Ziel "Umsatz/Monat" geteilt durch die YouTube-Stunden derselben Wochen). Das **i** blendet zu jeder Kennzahl die Rechnung ein.
- **Zeit und Umsatz pro Woche:** neun Wochen (die laufende gedimmt), Umsatz mit einem Quadrat je Bestellung, darunter die Bricklink-Stunden mit der Soll-Linie. Die drei Wochen mit den meisten
  Stunden sind hinterlegt, der Satz darunter vergleicht sie mit den drei Wochen mit den wenigsten ("ein Zusammenhang, kein Beweis"). **Ø Warenkorb pro Monat:** die letzten sechs vollen Monate.
- **Lager** (aus `bricklinkInventory`): Lots im Shop (mit Teilen, neu/gebraucht und Stockroom), neu eingestellt in 30 Tagen, **Lagerwert**, zuletzt eingestellt, Alter der Lots in vier Stufen.
- **Wochenziel "Neue Teile einstellen":** wird aus dem Jahresziel "Bricklink-Teile" (Ziel `bricklink-parts`, Stichtag `due`, sonst 31.12.) abgeleitet: Was bis zum Jahresende noch fehlt, **ohne die Teile, die
  diese Woche schon eingestellt wurden**, geteilt durch die Wochen ab dieser Woche. Das Ziel bleibt so die ganze Woche stehen und passt sich von Woche zu Woche an. Dazu der Schnitt der letzten 4 vollen Wochen und
  was das zum Jahresende ergäbe (Verkäufe nicht eingerechnet). Wie ein Habit: Wochenserie und **15 XP** je erreichter Woche (einmal je Woche, Schlüssel `partsweek@<Montag>`; die Vorwoche zählt mit).
  Vergangene Wochen werden mit demselben Verfahren zurückgerechnet. Es gibt keinen Schalter mehr, das Ziel folgt dem Jahresziel.
- **Bestseller pro Monat:** Reiter für die Monate der Umsatzliste (der laufende mit `*`), darunter die zehn meistverkauften Artikel nach Stückzahl (neu und gebraucht zusammen, bei gleicher Stückzahl nach Umsatz),
  jeweils mit **Rang, Bild, Teilenummer** (Link zur Katalogseite in Bricklink), Name, Farbe, Stückzahl, Umsatz und Zahl der Bestellungen.
- **Rabattvorschlag:** die **zehn Ladenhüter**, getrennt in zwei Reiter **Teile** (alles außer Minifiguren) und **Minifiguren** (die Wahl merkt sich der Browser), ebenfalls mit Rang, Bild und Teilenummer. Bricklink verrät nicht, wie oft ein einzelnes Lot verkauft wurde; "schlecht verkauft" heißt deshalb: Lot über 1 Jahr alt
  und viel Wert gebunden. Sortiert wird nach Warenwert mal Alter in Tagen. Der Vorschlag richtet sich nach dem Alter (`DISCOUNT_TIERS` in `scripts/lib/inventory.mjs`: ab 1 Jahr 10 %, ab 2 Jahren 15 %, ab 3 Jahren 20 %
  auf den Listenpreis); Lots, die schon so stark rabattiert sind, fehlen. Angezeigt werden alter Preis, neuer Preis, Stückzahl, gebundener Wert und Alter. **RABATT SETZEN** stellt den Rabatt direkt bei Bricklink ein
  (Sale in Prozent, `sale_rate`; der Listenpreis bleibt): Fenster mit dem Vorschlag nach Alter (änderbar, ganze Prozent, höchstens 50), danach derselbe Weg wie bei PREIS ANPASSEN (Auftrag im privaten Repo, Workflow
  `bricklink-price.yml`, Art `sale`): geändert wird nur, wenn Listenpreis und bisheriger Rabatt noch so sind wie im Dashboard, geschrieben wird ausschließlich das Feld `sale_rate` (am 26.11.2026 mit einem Test
  ohne Änderung geprüft), danach liest der Workflow das Lot erneut. Die Zeile zeigt dann "✓ −15 % gesetzt" mit **RÜCKGÄNGIG** (alter Rabatt zurück). Die regelmäßige Kontrolle (alle 2 Stunden, JETZT PRÜFEN im
  Preis-Check) rechnet den Rabattvorschlag aus demselben Inventar neu: ein rabattiertes Lot fällt heraus, das nächste rückt nach.
- **Rabatt-Wache (Reiter Im Rabatt, Hinweis oben, Handy-Meldung):** Der dritte Reiter des Rabattvorschlags zeigt alle Lots im Shop mit eigenem Rabatt, die ältesten zuerst: Rabatt, Preis für Käufer,
  seit wann (ab 2 Wochen hervorgehoben), was seitdem verkauft wurde (Unterschied der Menge seit Beginn) und **RABATT ÄNDERN** (gleiches Fenster, 0 % nimmt den Rabatt weg). Bricklink nennt kein Startdatum:
  `scripts/lib/discounts.mjs` merkt es sich in `data.bricklinkDiscounts` (regelmäßige Kontrolle alle 2 Stunden und Tages-Sync, gleiches Inventar); bei Rabatten über RABATT SETZEN steht das genaue Datum
  im Protokoll `bricklink-price-changes.json` (wird übernommen), bei anderen zählt der Tag, an dem die Kontrolle den Rabatt zum ersten Mal sah ("mindestens"). Ist ein Lot **seit 2 Wochen** (`ALERT_DAYS` 14)
  im Rabatt, steht oben ein Hinweis (ANSEHEN öffnet den Reiter, GESEHEN hakt ab; gesehen ist in der Cloud, Feld `discSeen` in `sync-data.json`, wie bei den Bricklink-Nachrichten) und der Worker schickt
  einmal je Lot eine Handy-Meldung (Anlass "Rabatt seit 2 Wochen", 10:00 Uhr, mehrere Lots in einer Meldung, ein Tipp öffnet über `#rabatt` den Reiter).
- **Preis-Check:** Teile und Minifiguren aus deinem Inventar, deren Preis **stark vom Durchschnitt der Verkäufe der letzten 6 Monate abweicht** (Bricklink Price Guide "sold", Europa, ohne MwSt., nach Stückzahl gewichtet,
  wie beim Wert der LEGO-Sammlung). Zwei Reiter: **Zu teuer** (dein Preis liegt darüber, das Lot verkauft sich womöglich nicht) und **Zu billig** (darunter, du verschenkst Geld). Jede Zeile mit Rang, Bild, Teilenummer,
  Name, Farbe, deinem Preis, dem Durchschnitt, der Abweichung in Prozent, der Zahl der Verkäufe und dem Unterschied für das ganze Lot; **sortiert nach der Abweichung in Prozent, die größte zuerst** (bei gleichem Prozentsatz der größere Unterschied), zehn Zeilen, "Alle anzeigen" zeigt alle gespeicherten (bis zu 200 je Richtung).
  Es zählen nur Lots mit mindestens 3 Verkäufen in den 6 Monaten, ab 30 % Abweichung und ab 0,50 € Unterschied.
- **Regelmäßige Kontrolle (Erledigt, NEU, JETZT PRÜFEN):** Die Liste hält sich von selbst aktuell und wächst nach. Alle 2 Stunden (`check-prices.yml`, `SYNC_ONLY=prices` in `scripts/sync-all.mjs`) holt ein leichter Lauf das Inventar
  (ein Aufruf) und hält die gespeicherten Zeilen gegen den Bestand (`refreshRows` in `scripts/lib/pricecheck.mjs`): Hat sich der Preis eines Lots in der Liste geändert (in Bricklink oder über PREIS ANPASSEN), wird die Abweichung mit dem
  gespeicherten 6-Monats-Schnitt neu gerechnet. Passt der Preis jetzt (unter 30 % Abweichung oder unter 0,50 € Unterschied), wandert das Lot in den Reiter **Erledigt** (alter und neuer Preis, Abweichung, Tag), sonst bleibt es mit dem neuen
  Preis und dem Vermerk "schon geändert, war …" stehen. Verkaufte, gelöschte oder ins Stockroom verschobene Lots stehen ebenfalls unter Erledigt (eine Woche lang, höchstens 100; ältere Einträge verschwinden bei der nächsten Kontrolle von selbst,
  `DONE_DAYS` in `scripts/lib/pricecheck.mjs`). Dabei sucht der Lauf **weiter nach Lots, die geändert werden müssen**, statt auf den Tages-Sync zu warten: (1) **Neu eingestellte Lots** (Erstelldatum ab der Marke `newFrom`) werden gleich auf
  einen schlechten Preis geprüft (höchstens 150 je Lauf und 600 je Tag); (2) ein **Durchlauf** prüft zusätzlich die nächsten Lots der Reihe nach Lot-Nummer (Zeiger `sweepAfter`, am Ende geht es vorn weiter): im Zeitplan 60 je Lauf, auf Knopfdruck 150,
  höchstens 1.200 am Tag (`BRICKLINK_PRICE_SWEEP_RUN`, `_DAY`, `_MINUTES`; der Workflow setzt 60 bzw. 150 je nach Auslöser). Die Etappen im Tages-Sync laufen unverändert weiter. So wächst die Liste nach dem Abarbeiten von selbst nach; bis zu
  200 Zeilen je Richtung werden gespeichert (angezeigt werden zehn, "Alle anzeigen" zeigt alle). Zeilen, die in den letzten drei Tagen zum ersten Mal auffielen (`since`), tragen **NEU**.
  Oben steht, wann zuletzt kontrolliert wurde und wie viele Lots dabei geprüft wurden (`liveAt`, `liveChecked`; der Zeitstempel wird mindestens alle 4 Stunden erneuert, nach 9 Stunden ohne Lauf weist die Zeile darauf hin). **JETZT PRÜFEN** startet denselben Lauf sofort
  (mit mehr Lots und immer mit Speichern, `BRICKLINK_PRICE_FORCE=1`): Der Workflow bekommt eine Kennung, das Dashboard wartet auf sein Ende (bis zu 5 Minuten, ein laufender Sync hält ihn auf), lädt dann `data.js` neu und meldet, wie viele neu und wie viele
  erledigt sind und wie viele Lots geprüft wurden; ist das Tageslimit für zusätzliche Abfragen erreicht, steht das dabei. Auch der Sync hält die Zeilen bei einem zweiten Lauf am selben Tag gegen den Bestand (vorher blieb ein inzwischen geänderter
  Preis bis zum nächsten Tag stehen). Der Lauf teilt sich die Warteschlange mit dem Sync (`concurrency: sync-all`, nie gleichzeitig) und schreibt `data.js` bei einer Änderung. Eine leere oder um mehr als 40 % kleinere Inventar-Antwort gilt als Aussetzer der
  API und ändert nichts. Beim Speichern genügt bei einem Zusammenstoß mit einem anderen Schreiber (z.B. mehrere Preis-Aufträge kurz hintereinander) ein schnelles Rebase, neu gerechnet wird nur, wenn `data.js` selbst fremd geändert wurde.
  Weitere Einstellungen: `BRICKLINK_PRICE_NEW_RUN` (150), `BRICKLINK_PRICE_NEW_DAY` (600), `BRICKLINK_PRICE_NEW_MINUTES` (5).
- **Preis anpassen:** Jede Zeile des Preis-Checks hat einen Knopf **PREIS ANPASSEN**. Er öffnet ein kleines Fenster mit dem Durchschnitt der letzten 6 Monate als Vorschlag (änderbar); nach "Bei Bricklink ändern" setzt der
  Workflow `bricklink-price.yml` den **Listenpreis (`unit_price`) dieses einen Lots** bei Bricklink. Nach etwa einer halben Minute meldet die Zeile "✓ jetzt …"; mit **RÜCKGÄNGIG** kommt der alte Preis zurück. Der Auftrag
  (Lot-Nummer, bisheriger und neuer Preis) liegt im **privaten** Repo (`bricklink-price-order.json`), das Ergebnis dort in `bricklink-price-changes.json` (Artikel, alter und neuer Preis); im öffentlichen Repo stehen nur
  die Kennung des Auftrags und im Protokoll Zähler. Geändert wird nur, wenn das Lot noch **genau den Preis hat, den das Dashboard kennt** (sonst bleibt es unberührt und wird beim nächsten Sync neu geprüft), nur bei Teilen und
  Minifiguren, höchstens 25 Lots je Auftrag, nicht unter 0,001 € oder über 10.000 € und nicht über das 2000-Fache. Hat das Lot einen eigenen Rabatt (Sale in Prozent), bleibt der Prozentsatz stehen und der Listenpreis wird so
  gesetzt, dass der Preis nach Rabatt der eingegebene ist (das ist auch der Preis, den die Liste zeigt). Danach liest der Workflow das Lot erneut und prüft den Preis. Geschrieben wird ausschließlich das Feld `unit_price`
  (am 25.11.2026 mit einem Test ohne Änderung geprüft: Bricklink nimmt den Zugang an, es ändert sich sonst nichts, auch das Erstelldatum nicht). Braucht einen Token mit Schreibrecht auf beide Repos (wie der Sync-Knopf).
  Die Zeile mit dem alten Preis bleibt bis zum nächsten Sync stehen (dann prüft der Preis-Check das Lot neu); bis dahin zeigt sie "✓ jetzt …". Von Hand: Tab "Actions" → "Bricklink price change"; `dry` prüft nur und schreibt nichts.

**Bilder:** die kleinen Vorschaubilder von Bricklink, direkt eingebunden (`https://img.bricklink.com/ItemImage/<P|S|M…>T/<Farbe>/<Nummer>.t1.png`, rund 5 KB), nichts wird gespeichert; fehlt ein Bild, bleibt der leere Rahmen.

**Herkunft:** Der tägliche Sync (`scripts/fetchers/bricklink.mjs`) ruft das Inventar (`GET /inventories`) mit **einem** Aufruf ab, der auch die Summe für das Ziel "Teile" liefert, und macht daraus Zahlen und die Rabattliste
(`scripts/lib/inventory.mjs`, reine Funktionen ohne Node-Abhängigkeiten): Lots mit Stückzahl über 0, Stockroom getrennt, Wert = Stückzahl × Preis je Stück (bei `sale_rate` abzüglich Rabatt), Alter und "neu eingestellt"
aus `date_created` (Erstelldatum des Lots), Teile je Woche aus `date_created` mal Stückzahl (alle Lots, damit es zur Gesamtzahl des Jahresziels passt). Fehlt ein Feld in der Antwort, bleibt die Zahl weg und das Radar zeigt "–".
Die Bestseller kommen aus den Positionen der Bestellungen (`GET /orders/{id}/items`, rund 100 Aufrufe pro Lauf, nicht stornierte Bestellungen seit Beginn der Monatsliste; `scripts/lib/sales.mjs`;
`BRICKLINK_SALES=off` schaltet es ab); die Farbnamen der Listen kommen aus `GET /colors`.
Der **Preis-Check** braucht je Lot eine Abfrage `GET /items/{PART|MINIFIG}/{Nr}/price` (Price Guide, `guide_type=sold`, Region `europe`, EUR; bei Teilen mit `color_id`). Bricklink erlaubt nur 5.000 Aufrufe am Tag, deshalb
läuft er **in Etappen und höchstens einmal am Tag** (auch wenn der Sync öfter läuft): `scripts/lib/pricecheck.mjs` wählt die Teile und Minifiguren im Shop (nicht Stockroom, Zustand neu/gebraucht, ab 1 € Warenwert), ein
voller Durchlauf dauert `ceil(Lots / 1500)` Tage, und heute kommt der Teil an die Reihe, dessen Lot-Nummer (`inventory_id`) zum Tag passt, ohne gespeicherten Stand. Die Zeilen früherer Tage bleiben stehen, solange das Lot noch
da ist und seinen Preis nicht geändert hat. Ein Lot ohne Preisdaten bei Bricklink (404) zählt als geprüft; bei vielen Fehlern (429, 5xx, Zeit) bricht die Etappe ab und darf am selben Tag noch einmal laufen.
Einstellbar über Umgebungsvariablen im Workflow: `BRICKLINK_PRICECHECK=off` (abschalten), `BRICKLINK_PRICE_CAP` (Abfragen am Tag, Standard 1500), `BRICKLINK_PRICE_MIN_VALUE` (Warenwert in €, 1), `BRICKLINK_PRICE_DEV` (Abweichung in %, 30),
`BRICKLINK_PRICE_REGION` (europe), `BRICKLINK_PRICE_MINUTES` (Zeitbudget, 10). Die Rechnung ist ohne MwSt., damit sie zu deinem Listenpreis passt. Eine leere Inventar-Antwort wird als Aussetzer der API behandelt und überschreibt nichts, bei zu vielen fehlgeschlagenen
Positionen-Abfragen bleiben die alten Bestseller stehen. Im Protokoll steht keine Zahl und kein Artikel (das Repo ist öffentlich).
**Störungen:** Alle Bricklink-Abrufe haben ein Zeitlimit und versuchen es bei einer kurzen Störung (Webseite statt Daten, 429, 5xx, Zeitüberschreitung) bis zu dreimal, mit 4 und 15 Sekunden Wartezeit (`BRICKLINK_RETRY_WAITS`, Preis-Check kürzer); nach 5 solchen Fehlschlägen in Folge gibt es keine Wiederholungen mehr, damit der Lauf nicht minutenlang wartet. Fachliche Fehler (z.B. 404) werden nicht wiederholt. Scheitert ein Lauf trotzdem, bleiben die Bricklink-Daten des Vortags stehen und der Rest des Syncs läuft normal weiter.
**Daten und Datenschutz:** Gespeichert (privates Repo, `data.js`) werden Zahlen und zwei kurze Artikellisten: `bricklinkInventory.slow` und `.slowMini` (je zehn Lots: Lot-Nummer, Typ, Nummer, Name, Farbe, Menge, Preis, Alter) und
`bricklinkSales.months[].top` (zehn Artikel je Monat) und `bricklinkPrices.over/under` (bis zu 200 Lots je Richtung, die mit der größten Abweichung), dazu `bricklinkPrices.done` (Liste Erledigt: bis zu 100 Einträge der letzten 7 Tage mit Nummer, Name, Farbe, Menge, altem und neuem Preis) und die Zeitstempel und Zähler der Kontrolle (`liveAt`, `liveChecked`, `newFrom`, `sweepAfter`), außerdem `bricklinkDiscounts` (Lots mit eigenem Rabatt: Lot-Nummer, Artikel, Rabatt, Listenpreis, Menge, seit wann). Das sind Artikeldaten, **keine Kundendaten**: von Käufern wird nichts gespeichert (keine Namen, Adressen, Nachrichten, Bestellnummern in diesen Listen).
**Grenzen:** Der Lagerwert ist der **Verkaufs**wert, kein Einkaufswert. "Neu eingestellt" und die Teile je Woche zählen nur Lots, die noch im Bestand sind; eine vergangene Woche kann deshalb nur schrumpfen, der höchste je
gesehene Wert bleibt stehen (`weekly`, 12 Wochen). Wer Lots per Upload ersetzt statt zu aktualisieren, setzt womöglich das Erstelldatum zurück; dann stimmen Alter, "neu eingestellt" und die Ladenhüter an dem Tag nicht.
Stunden kommen aus dem Zeittracker (`timeTrackerBoard.weekHours`). Das Radar speichert selbst nichts (Ausnahme: PREIS ANPASSEN ändert einen Preis bei Bricklink, siehe oben); auf/zu und das **i** merkt sich nur dieser Browser (der Monat der Bestseller nur bis zum Neuladen).
Die Rechenregeln stehen in `ShopRadarCalc.compute` (`shopradar.js`) und lassen sich dort ohne Seite prüfen. Die Schnellsuche (Strg+K) hat den Befehl "Shop-Radar öffnen".

## TikTok-Follower (@bricksonthefloor)

Speist das Ziel "Bricks On The Floor – TikTok-Follower" (10.000er-Marke). Anders als
YouTube bietet TikTok keine öffentliche Statistik-API mit einfachem API-Key — die
offizielle API erfordert eine von TikTok geprüfte Developer-App plus OAuth-Login des
Kontoinhabers. `scripts/fetchers/tiktok.mjs` liest deshalb bewusst die **öffentliche
Profilseite** von `tiktok.com/@bricksonthefloor` aus (kein Login, kein Secret nötig).

**Bekannte Einschränkung:** Das ist kein von TikTok unterstützter Weg. Ändert TikTok das
Seitenformat, bricht nur dieser eine Fetcher (mit Warnung im Actions-Log), der Rest des
Syncs läuft normal weiter — die TikTok-Zahl bleibt dann einfach auf dem letzten Stand,
bis du sie in `data.js` von Hand nachträgst oder das Skript anpasst. Falls du stattdessen
die offizielle TikTok-API willst: [developers.tiktok.com](https://developers.tiktok.com)
→ App registrieren → Review abwarten (kann mehrere Tage dauern) → Login Kit/Display API.

**Ab 2027 ohne TikTok-Ziel:** Der Fetcher arbeitet nur, solange es ein Ziel mit der `id` `tiktok-follower` gibt. Ohne dieses Ziel überspringt er den Abruf
(Log-Zeile "Kein TikTok-Ziel vorhanden", keine Anfrage an TikTok). Der Zielplan für 2027 enthält es nicht mehr.

## Einnahmen-Schätzung (YouTube)

Für Bricks On The Floor schätzt der tägliche Sync die Einnahmen aus den Aufrufen: Die Data API liefert den **Aufrufzähler des Kanals** (`statistics.viewCount`, alle öffentlichen Aufrufe bisher, ohne Anmeldung und
ohne zusätzliche Kontingent-Kosten, er kommt mit den Abos). `scripts/fetchers/youtube.mjs` merkt sich ihn einmal am Tag in `business.bricksOnTheFloor.income.views` (`{ "JJJJ-MM-TT": Zähler }`, 400 Tage);
`scripts/lib/income.mjs` rechnet daraus (Aufrufe im Zeitraum × `income.rpm` / 1.000, Standard **2 € je 1.000 Aufrufe**, von Hand änderbar):

- `last28Views`, `last28`: Aufrufe und geschätzte Einnahmen der **letzten 28 Tage**. Es gibt sie erst, wenn der Verlauf 28 Tage zurückreicht (die Aufzeichnung begann am 18.12.2026, der erste Wert kommt also Mitte
  Januar 2027); bei Lücken im Verlauf wird auf 28 Tage umgerechnet. Sobald es sie gibt, ersetzen sie die von Hand gepflegten Kennzahlen **"Views (28 Tage)"** und **"Umsatz (28 Tage)"** in der Karte (Umsatz als "ca. ...") und
  das Ziel `bricks-umsatz` (€/Monat, Quelle in `goalplan.mjs`). Vorher bleiben die Handwerte stehen.
- `months`: je Kalendermonat `views` und `eur` (Monatsanfang und -ende zwischen zwei Tagesständen geschätzt); `partial` bei einem laufenden Monat oder einem, dessen Anfang vor der Aufzeichnung liegt (`from` = erster
  aufgezeichneter Tag). Noch nicht in der Oberfläche zu sehen, sie liegen für eine Monatsübersicht bereit.
- Brainwalkers haben keine Schätzung (kein Studio-Zugriff auf Umsatzdaten). Der Stundencheck fasst nichts davon an, nur der volle Sync.

**Grenzen:** Das ist eine Schätzung, kein Umsatz. Der Zähler enthält alle öffentlichen Aufrufe (auch Shorts, die kaum etwas bringen) und weicht von den Wiedergaben im Studio ab; Aufrufe, die YouTube nachträglich streicht,
senken den Zähler (der Monat zeigt dann 0, nie ein Minus). Der echte Umsatz steht nur im Studio. Im Protokoll des Syncs stehen nur Anzahlen, keine Zahlen.

## Ziele für das nächste Jahr (Zielplan)

Die Ziele des nächsten Jahres lassen sich im Voraus festlegen und gelten erst ab einem Stichtag. In `data.js` (privates Repo) liegt dafür neben `goals` das Feld
`goalPlan`: `{ "from": "2027-01-01", "goals": [ ... ] }`, jedes Ziel mit denselben Feldern wie in `goals` (`id`, `label`, `project`, `current`, `target`, `unit`, `due`,
optional `note` und `source`). Bis zum Stichtag ändert sich im Dashboard nichts.

- **Wechsel um Mitternacht (Berlin):** Ab `from` zeigt die Seite sofort die Ziele des Plans (`private.js`, `PrivateData.applyGoalPlan`, nur im Arbeitsspeicher). Festgeschrieben wird der
  Wechsel vom nächsten Sync-Lauf, auch vom stündlichen Schnellcheck: `applyGoalPlan` in `scripts/lib/goalplan.mjs` läuft in `sync-all.mjs` vor allen Abrufen. Es ersetzt `goals` durch die Ziele
  des Plans, legt die alten Ziele mit ihrem Endstand in `goalHistory` (`[{ until, goals }]`) ab und löscht `goalPlan`. Eine `id`, die es schon gab, behält ihren Stand (`current`),
  neue Ziele starten mit dem Wert aus dem Plan. Ein fehlerhafter Plan (kein `from`, Ziel ohne Zielwert oder Frist, doppelte `id` ...) wird nicht übernommen: der Sync meldet es im Log
  (`[zielplan] ...`), alles bleibt wie es ist.
- **Stände bleiben frisch:** `refreshGoalValues` (ebenfalls `goalplan.mjs`, bei jedem Lauf nach den Abrufen) rechnet die Stände aus den Rohzahlen nach, auch für die Ziele im Plan, damit sie
  am Stichtag schon stimmen. `bricklink-lots` = Lots im Shop (sichtbar plus Stockroom: `bricklinkInventory.lots + stockroomLots`), `bricklink-minifigs` = Minifiguren in Stück (`bricklinkInventory.minifigs`,
  Summe der Mengen aller Minifiguren-Lots, auch Stockroom), `bricklink-umsatz` = Bestellsumme des Jahres der Frist (`bricklinkRevenue.yearTotals`, neu: Summe je Kalenderjahr für das Vorjahr und das laufende Jahr,
  Stornierte nicht). Abos, Videos und Teile kommen weiter von den Fetchern (`youtube.mjs` zählt Longform-Videos je Jahr über die `id` `<kanal>-longform-<Jahr>`, `bricklink.mjs` die Teile in
  `bricklink-parts`), Gym zählt die Seite selbst.
- **Gewohnheiten als Quelle:** Ein Ziel mit `"source": "habit:<id>"` (z.B. `habit:gym`) zählt live aus dem Habit-Tracker: jeder abgehakte Tag im Jahr der Frist ist ein Besuch, auch die vom Training
  automatisch gesetzten Haken. Die Karte rechnet nach jedem Haken neu (Tempo je Woche aus den Haken der letzten 28 Tage im Zieljahr).
- **Belohnungen je Jahr:** Für Ziele mit Frist nach 2026 gelten XP und Meilenstein-Hinweise je Jahr (Schlüssel `<id>@<Jahr>`, `goalKey` in `script.js`), damit ein Ziel mit gleicher `id` im neuen Jahr
  neu belohnt wird. Die erste Begegnung mit einem Ziel merkt sich nur den Stand, ohne Hinweis.
- **Überschrift und Tempo:** "Ziele bis Ende <Jahr>" nimmt das Jahr der spätesten Frist. Die Karten `bricklink-lots` (Ø der letzten vier vollen Wochen neu eingestellter Lots,
  `bricklinkInventory.weekly[].listed`, Verkäufe nicht eingerechnet) und `bricklink-umsatz` (Ø Wochenumsatz der letzten vier vollen Wochen, `bricklinkRevenue.weekly`) zeigen wie die Teile
  AKTUELL und PROGNOSE.

## Upload-Rhythmus-Ampel

Auf den Bricks-On-The-Floor- und Brainwalkers-Karten: vergleicht das Datum des
letzten **Longform**-Uploads mit deinem Zielrhythmus (`uploadRhythmDays` in
`data.js`, aktuell 7 Tage bzw. 14 Tage) und zeigt 🟢/🟡/🔴. **Shorts zählen
nicht** — `youtube.mjs` schaut sich die letzten 50 Uploads an, holt deren Länge
über die Data API und ignoriert alles bis 180 Sekunden (aktuelles YouTube-Short-
Limit) als Short. Faustregel für die Ampel: 🟢 im Ziel-Rhythmus, 🟡 bis zum
1,5-fachen des Zielrhythmus, 🔴 danach. `uploadRhythmDays` änderst du direkt in
`data.js`, falls sich dein angestrebter Rhythmus mal ändert.

## After-Upload-Checkliste

Sobald auf einem der beiden Kanäle ein **neues Longform-Video** erscheint, zeigt das Dashboard ganz oben (über dem Brain-Bild) das Fenster "After Upload" mit einer Checkliste für genau
dieses Video. Shorts lösen sie nicht aus. Der Code steht in `afterupload.js`.

**Die Standardliste** (drei Gruppen; die Reihenfolge und alle Texte lassen sich ändern):

| Gruppe | Punkt |
|---|---|
| Auf YouTube | Titel und Thumbnail prüfen · Beschreibung: Kapitel, Links, Hashtags · Playlist zuordnen, Untertitel prüfen · **End Screen** und Karten setzen · **Kommentar** schreiben und anheften · **Post** im Community-Tab veröffentlichen |
| Verbreiten | **Short** schneiden und hochladen · **Instagram** (Reel oder Story, Link in Bio) · **Facebook** (Seite und Gruppen) · TikTok |
| Danach | Kommentare beantworten (erste Stunden) · nach 24 Stunden Klickrate und Zuschauerbindung ansehen · nächste Video-Idee festlegen |

**Bedienung:**
- Punkt anklicken = abgehakt (Fortschritt "4 / 13" und Balken oben, die Kennzahl steht auch in der Titelzeile, wenn das Fenster eingeklappt ist). Bei den meisten Punkten führt der kleine Pfeil
  direkt an die richtige Stelle in **YouTube Studio** (Details, Editor mit End Screen und Karten, Kommentare, Analytics) bzw. auf die Videoseite; "Nächste Video-Idee" springt zur Ideen-Liste des Kanals.
- **Link kopieren** legt `https://youtu.be/<ID>` in die Zwischenablage (für Instagram, Facebook und Co.), **Im Studio öffnen** öffnet die Videodetails.
- **Liste anpassen:** Texte umbenennen, mit ▲ ▼ verschieben, mit × löschen, unten neue Punkte hinzufügen, "Standard wiederherstellen" setzt alles zurück. Gilt für alle Videos beider Kanäle;
  schon gesetzte Haken bleiben, weil sie am Punkt hängen, nicht an der Position.
- **Fertig:** Sind alle Punkte abgehakt, steht kurz "ALLES ERLEDIGT" und das Fenster verschwindet. **Schließen** blendet die Liste auch mit offenen Punkten aus. Beides ist endgültig für dieses Video;
  ohne Zutun verschwindet die Liste nach 7 Tagen.
- **Wieder öffnen:** Button "After-Upload-Checkliste" in den Karten Bricks On The Floor und The Brainwalkers (öffnet die Liste des letzten Videos dieses Kanals, auch wenn sie schon erledigt war) oder
  Strg+K → "After-Upload-Checkliste öffnen".
- **XP:** 3 XP je Punkt (jeder nur einmal je Video, auch nach Abhaken und Wiederabhaken) und +15 XP, wenn die ganze Liste fertig ist (siehe Level-System).

**Wie ein neues Video erkannt wird:**
1. `youtube.mjs` speichert in `data.business.<Kanal>.recentUploads` die letzten Longform-Videos (`id`, `title`, `at` = Veröffentlichung, `detectedAt`). Ein Video bekommt `detectedAt` (Zeitpunkt der Entdeckung),
   wenn es im Stand des letzten Abrufs noch nicht stand **und** neuer ist als alles dort (`scripts/lib/uploads.mjs`). Beim allerersten Abruf wird nur der Stand gemerkt: **alte Videos lösen keine Liste aus,
   erst das nächste neue.** Für das letzte bekannte Video gibt es die Liste über den Button in der Kanal-Karte.
2. Der Abruf läuft **stündlich** (`check-uploads.yml`, Minute 17; GitHub startet geplante Läufe manchmal einige Minuten später), beim **täglichen Sync** um 08:00 und bei jedem Druck auf den **Sync-Knopf**.
   Der Stundencheck fragt nur YouTube (3 Abfragen je Kanal) und schreibt `data.js` nur, wenn ein neues Video dabei ist, sonst gibt es keinen Commit. Er braucht dasselbe Secret wie der Sync (`YOUTUBE_API_KEY`).
3. Die Seite liest `data.js` beim Laden: nach dem Hochladen also **einmal neu laden** (oder Sync drücken und danach neu laden), dann steht die Liste oben. Sie erscheint erst, wenn die Cloud geladen ist.

**Speicherung:** In der Cloud (Feld `afterUpload` in `sync-data.json`): je Video die Haken mit Zeitstempel (`lists.<Video-ID>.d`), dazu `x` (geschlossen), `c` (erledigt) und `u` (zuletzt geändert), und die
angepasste Vorlage (`items`, Zeitstempel `tAt`). Je Video gewinnt der neuere Stand, die Vorlage nach ihrem eigenen Zeitstempel. Listen älter als 90 Tage werden aufgeräumt; solange nichts abgehakt oder
angepasst wurde, fehlt das Feld.

**Grenzen:** Die Liste erscheint nur für Videos, die YouTube öffentlich zeigt (kein Entwurf, kein privates Video); ein geplantes Video bekommt sie, sobald es live geht. Links in YouTube Studio öffnen sich im
zuletzt benutzten Google-Konto des Browsers. Das Posten auf Instagram, Facebook und TikTok kann das Dashboard nicht für dich übernehmen: diese Punkte sind Erinnerungen.

## Community-Post-Rhythmus (Bricks On The Floor und The Brainwalkers)

Erinnerung, öfter Community-Posts auf den beiden Kanälen zu machen: Ziel **alle 3 Tage**, für jeden Kanal getrennt (Brainwalkers seit 25.11.2026, genau wie Bricks). YouTube verrät über die API
nichts über Community-Posts, darum tippst du in der Karte des Kanals ("Bricks On The Floor" bzw. "The Brainwalkers", direkt unter dem Upload-Rhythmus) auf **GEPOSTET**, sobald du gepostet hast.
Daneben steht **GESTERN** (falls du das Tippen vergessen hast), darunter "anderer Tag" (Datumsfeld) und "zurücknehmen" (nimmt den neuesten Eintrag zurück). Die Zeile ist 🟢 bis zum 2. Tag nach
dem letzten Post, 🟡 am 3. Tag ("heute fällig") und 🔴 danach ("überfällig") und zählt die Posts der letzten 30 Tage. Ist ein Post fällig, erscheint ganz oben ein Achtung-Banner wie beim
Upload-Rhythmus, je Kanal einer ("Bricks On The Floor: …" bzw. "Brainwalkers: 4 Tage ohne Community-Post"; pro Sitzung wegklickbar). In der Schnellsuche (Strg+K) tragen die zwei Befehle
"Community-Post gepostet (heute)" (Zeile "Bricks On The Floor" bzw. "The Brainwalkers") den heutigen Tag ein. Der Upload-Kalender zeigt nur die Posts von Bricks On The Floor.

**Handy-Erinnerung:** Der Cloudflare-Worker liest beide Felder und meldet "Bricks On The Floor: N Tage ohne Community-Post" bzw. "Brainwalkers: N Tage ohne Community-Post", solange ein Post fällig ist,
einmal pro Tag und Kanal um 12:00 (Uhrzeit und Schalter im Fenster "Benachrichtigungen", Anlass "Community-Post fällig", gilt für beide Kanäle). Ohne eingetragenen Post meldet er für den Kanal
nichts: beim ersten Mal also GEPOSTET oder "anderer Tag" tippen. Nach einer Änderung an `worker/push-worker.js` muss der Worker in Cloudflare neu eingespielt werden (Code einfügen, Deploy), sonst fehlt
die Handy-Erinnerung (das Dashboard selbst funktioniert auch so); die Brainwalkers-Meldung gibt es erst nach dem Einspielen vom 25.11.2026 (auch die Beispielmeldung, jetzt 14).

**Daten:** Felder in `sync-data.json` (privates Repo), je Kanal eines: `community` (Bricks On The Floor) und `communityBw` (The Brainwalkers), beide mit `posts` = Tage `JJJJ-MM-TT` (die letzten 120),
`days` = Rhythmus (3), `updatedAt`; der neuere Stand gewinnt, Code in `community.js` (eine Instanz je Kanal, Speicherschlüssel `dashboard-community-v1` bzw. `dashboard-community-bw-v1`). `communityBw`
entsteht erst beim ersten Eintrag; das Feld `community` ist unverändert, der bisherige Worker läuft also weiter. Der Rhythmus ist fest auf 3 Tage eingestellt (`DEFAULT_DAYS` in `community.js`, im Worker der Rückfall `3`).

## Kooperationsanfragen (Postfach-Check)

Neue **Kooperationsanfragen** aus dem Gmail-Kanal-Postfach (das Konto, mit dem die Gmail-Verbindung von Claude verknüpft ist) erscheinen ganz oben als Hinweis im Look der anderen: Firma, Art
(BEZAHLT / PRODUKT / PROVISION / ANFRAGE), eine Kurzfassung und der Link zur Mail. **ANTWORTEN** legt direkt eine Aufgabe "Kooperation beantworten: …" an (mit Mail-Link, kleiner
Pfeil in der Aufgabenzeile), **IGNORIEREN** blendet die Anfrage aus, das × schiebt die Entscheidung auf (nur für diese Sitzung). Beides lässt sich im Hinweis mit RÜCKGÄNGIG
zurücknehmen. Die ganze Liste (auch Erledigtes mit WIEDER ÖFFNEN) steht unter Strg+K → "Kooperationsanfragen anzeigen" und über ALLE ANZEIGEN in der Karte Bricks On The
Floor; diese Zeile zeigt auch, wann das Postfach zuletzt geprüft wurde (rot, wenn länger als 30 Stunden nicht).

**Wer das Postfach liest:** eine Cloud-Routine bei claude.ai ("Dashboard: Kooperationsanfragen aus Gmail", morgens 8 und abends 19 Uhr): Claude mit der Gmail-Verbindung, erlaubt
sind nur die Werkzeuge `search_threads` und `get_thread` (nichts senden, entwerfen, labeln oder löschen). Gezählt werden neue Erstanfragen von Marken, Agenturen und Plattformen
(auch Erinnerungen), keine Newsletter (Amazon Creator, YouTube Creator Community, vidIQ …) und keine Verhandlungen, in denen schon geantwortet wurde. Pro Anfrage steht nur Firma,
Marke, Art, eine Kurzfassung (höchstens 170 Zeichen), Sprache, Frist, Postfach und der Mail-Link in der Datei, keine Mailtexte, keine Personennamen, keine Adressen.
Mails an ein zweites Kanal-Konto werden nur gelesen, wenn dieses sie an das Kanal-Postfach weiterleitet (die Gmail-Verbindung liest immer nur ein Konto).

**Daten:** `coop-inbox.json` (von der Routine geschrieben: `checkedAt` und `items` mit `id` = Gmail-Thread, `at`, `firma`, `fuer`, `art`, `kurz`, `typ`, `sprache`, `frist`,
`postfach`, `url`) liegt im privaten Repo auf dem Branch `claude/coop-inbox`, nur diese Datei (so kommen sich Routine und Syncs nie in die Quere, und die Routine darf auch dann
schreiben, wenn sie nur auf `claude/`-Branches pushen kann). Deine Wahl liegt wie alles andere in der Cloud (Feld `coop` in `sync-data.json`:
`done` = `{ <Thread-ID>: { s: "reply" | "ignore" | "open", t } }`, `updatedAt`); je Eintrag gewinnt der neuere Zeitstempel, beim Zusammenführen zweier Geräte geht nichts verloren.
Das Dashboard liest die Inbox-Datei beim Start, alle 10 Minuten und beim Zurückkehren in den Tab (`readCloudJson(file, ref)` in `script.js`). Weil die Datei von einem KI-Lauf
stammt, wird alles streng geprüft (`cleanItem` in `coop.js`: Längen, erlaubte Werte, nur Gmail-Links aus erlaubten Zeichen) und nichts als HTML eingesetzt.

**Handy-Meldung:** Der Worker liest dieselben Dateien (Anlass "Neue Kooperationsanfrage", im Fenster "Benachrichtigungen" einzeln abschaltbar) und meldet jede neue, noch nicht
entschiedene Anfrage der letzten 3 Tage einmal (in der Ruhezeit gesammelt); Älteres bleibt still, damit der erste Lauf nicht viele Meldungen auslöst. Ist der Postfach-Check länger
als 36 Stunden nicht gelaufen, kommt einmal pro Tag "Postfach-Check läuft nicht mehr". Ohne die Datei bleibt der Worker still. Nach der Änderung an `worker/push-worker.js` muss er
in Cloudflare neu eingespielt werden (Code einfügen, Deploy); eine Beispielmeldung gibt es unter "Alle Beispiele senden".

## Upload-Kalender

Eigenes aufklappbares Fenster direkt unter den Business-KPIs (Menü "Uploads", Strg+K → "Upload-Kalender öffnen"). Beide Kanäle in einem Plan, Code in `uploadcal.js` und `uploadcal.css`.

- **Oben:** je Kanal das Jahresziel (Longform-Videos, aus `goals` in `data.js`) mit "noch X, Y pro Woche" und dem Tag, an dem nach deinem Rhythmus (`uploadRhythmDays`) der nächste Upload fällig ist; dazu je Kanal eine Karte für die Community-Posts ("POST" = Bricks On The Floor, "BW-POST" = The Brainwalkers; Posts der letzten 7 Tage, Rhythmus und nächster fälliger Tag aus `community.js`).
- **Ideenspeicher links:** die Ideen aus den Kanal-Karten ("Nächste Video-Idee" und "Weitere Ideen"), dazu die Karten "+ Community-Post" (Bricks On The Floor) und "+ Brainwalkers-Post". Abgehakte Ideen verschwinden von selbst, geplante stehen grau mit Datum da.
- **Kalender rechts:** Monat oder Woche (Woche mit je einer Spur für BOTF, BW, Posts und Termine). Gefüllt = schon online (aus den YouTube-Daten, jedes veröffentlichte Video trägt sich von selbst ein, siehe "Veröffentlichte Videos"), gestrichelt = geplantes Video (■ zeigt den Stand von Idee bis Fertig), gepunktet = Community-Post (in der Farbe des Kanals: "POST" für Bricks On The Floor, "BW-POST" für The Brainwalkers; eingetragene Posts stehen als "gepostet" da), Rahmen = Termin. "BOTF fällig", "BW fällig", "POST fällig" und "BW-POST fällig" markieren, wann nach deinem Rhythmus der nächste Eintrag dran wäre (verschwinden, sobald dafür etwas geplant ist). Geplantes in der Vergangenheit ohne Upload ist rot (überfällig). Filter oben: BOTF, BW, Posts, Koop/Fristen, LEGO, MTG.
- **Planen:** Idee auf einen Tag **ziehen**, oder **antippen** und dann im Kalender auf HIER tippen. Geplante Einträge lassen sich verschieben und auf den Ideenspeicher zurückziehen (Videos werden wieder frei, Posts gelöscht). In der Wochenansicht gilt jeder Kanal nur in seiner Spur. Am Handy (bis 720 px): Punkte im Raster, darunter die Einträge des gewählten Tages; IDEE PLANEN öffnet ein Blatt mit den Ideen zum Antippen.
- **Beim Drüberfahren** (Maus) erscheint ein kurzes Infofeld (Titel, Datum, Uhrzeit, Stand). **Ein Klick** öffnet ein Fenster mit allen Angaben: Kanal, Art, Datum, Uhrzeit, Abstand zum vorigen Upload oder Post, bei Videos die Stufen IDEE bis FERTIG und eine Notiz, bei Online-Videos der Link zu YouTube, bei Posts ALS GEPOSTET EINTRAGEN (trägt den Tag im Community-Rhythmus ein). Datum, Uhrzeit, Stand und Notiz werden beim Ändern sofort gespeichert.
- **Termine** (Kooperationen, Fristen, LEGO, MTG) trägst du über + TERMIN ein; der Stichtag der Jahresziele steht automatisch als Frist drin. Die LEGO- und MTG-Termine tippst du selbst ein (eine automatische Quelle gibt es noch nicht).
- **Daten:** Das Geplante liegt in der Cloud (Feld `uploadPlan` in `sync-data.json`: `items` = geplante Videos und Posts mit `kind`, `ch`, `idea`, `title`, `date`, `time`, `st`, `note`, `t`; `events` = Termine mit `kind`, `title`, `date`, `time`, `note`, `t`; `updatedAt`). Wie bei den Kooperationen gewinnt je Eintrag der neuere Zeitstempel `t`, Löschen ist ein Grabstein (`del`, nach 60 Tagen vergessen), beim Zusammenführen zweier Geräte geht nichts verloren; nach 120 Tagen verfallen alte Einträge. Uploads, Ziele, Rhythmus und gepostete Tage werden nicht doppelt gespeichert, sie kommen aus `data.js`, `community.js` und den Ideen-Listen. Ein geplanter Eintrag, dessen Upload oder Post schon passiert ist, wird nicht mehr doppelt gezeigt. Geplante Posts tragen den Kanal in `ch` (`botf` oder `bw`; ältere Einträge ohne gültigen Kanal gelten als Bricks On The Floor), "ALS GEPOSTET EINTRAGEN" trägt den Post beim richtigen Kanal ein (Feld `community` bzw. `communityBw`). Die Texte kommen aus der Cloud und werden streng geprüft (Längen, erlaubte Werte, nichts wird als HTML eingesetzt).
- **Veröffentlichte Videos tragen sich von selbst ein:** Jedes Longform-Video (länger als 3 Minuten, Shorts nicht) steht an seinem Veröffentlichungstag als ONLINE-Eintrag im Kalender, ohne dass du etwas einträgst, und bleibt dort. Die Quelle ist die dauerhafte Liste `business.<Kanal>.uploadHistory` in `data.js` (je Video `id`, `title`, `at`, neueste zuerst, höchstens 400 je Kanal; Code in `scripts/lib/uploads.mjs` und `scripts/fetchers/youtube.mjs`): der **Stundencheck** (`check-uploads.yml`) ergänzt ein neues Video, sobald es online ist, der **volle Sync** holt alle Longform-Videos seit dem 1. Januar des Vorjahres (dieselben Abfragen wie für das Jahresziel, nur über zwei Jahre; ein voller Sync kostet damit wenige Dutzend der 10.000 täglichen Kontingent-Einheiten) und gleicht damit ab: gelöschte oder auf privat gestellte Videos aus diesem Zeitraum verschwinden wieder, ältere bleiben stehen. Dazu kommen wie bisher die letzten fünf (`recentUploads`, auch für die After-Upload-Checkliste); dasselbe Video aus beiden Listen zählt einmal, `recentUploads` liefert den frischesten Titel. Ein **geplantes** Video am selben Tag und im selben Kanal wird nicht doppelt gezeigt (der geplante Eintrag verschwindet, die Idee steht im Ideenspeicher als "online"); erscheint das Video an einem anderen Tag als geplant, bleibt der geplante Eintrag rot (überfällig), bis du ihn auf den Tag ziehst oder zurück in die Ideen legst. Vor dem ersten vollen Sync nach dem Einbau stehen nur die letzten fünf Videos je Kanal im Kalender. Die Standard-Uhrzeit beim Planen richtet sich weiter nur nach den letzten fünf Uploads.
- **Handy-Meldung:** Der Anlass "Upload-Kalender: heute dran" (im Fenster "Benachrichtigungen", Standard 10:00 Uhr, einzeln abschaltbar) meldet am Tag eines geplanten Uploads, Posts oder Termins einmal, was heute ansteht; schon Erledigtes zählt nicht. Nach der Änderung an `worker/push-worker.js` muss der Worker in Cloudflare neu eingespielt werden; die Zeile erscheint im Menü erst danach. Eine Beispielmeldung gibt es unter "Alle Beispiele senden".

## Artlist-Credits (Erinnerung vor der Erneuerung)

Das Artlist-Abo (Plan "AI Suite 40K") erneuert sich monatlich, ungenutzte Credits verfallen dann. Damit nichts verfällt, kommt kurz davor eine Meldung. Alles läuft in der Cloud, auf dem PC läuft nichts.

- **Routine** (claude.ai, "Dashboard: Artlist-Credits pruefen", `CRON_TZ=Europe/Berlin 0 9 1-11 * *`, also nur vom 1. bis 11. jedes Monats): Claude mit der offiziellen Artlist-Verbindung (erlaubt ist nur `get_balance`, nichts, was Credits kostet) schreibt den Stand in `artlist-credits.json` auf den Branch `claude/artlist-credits` des privaten Repos (`checkedAt`, `planName`, `creditsLeft`, `planCredits`, `renewsOn`). Bei einem Fehler bleibt die alte Datei stehen.
- **Letzter Tag:** Artlist nennt als Erneuerung z. B. den 12.; das Abo erneuert sich "immer am 11.", darum gilt der Tag vor dem genannten Datum als letzter Tag.
- **Meldung aufs Handy** (Worker, Anlass "Artlist-Credits laufen aus", 10:00 Uhr, einzeln abschaltbar): 7, 3 und 1 Tag vor dem letzten Tag, je einmal (wer später einsteigt, bekommt nur die aktuelle Stufe), wenn dann noch mindestens 1.000 Credits übrig sind und der Stand nicht älter als 48 Stunden ist. Bleibt die Routine in den ersten elf Tagen aus, kommt einmal pro Tag "Artlist-Check läuft nicht mehr". Nach der Änderung an `worker/push-worker.js` muss der Worker in Cloudflare neu eingespielt werden; eine Beispielmeldung gibt es unter "Alle Beispiele senden".
- **Im Dashboard:** in den letzten 7 Tagen steht dieselbe Meldung als gelber Hinweis ganz oben (pro Sitzung wegklickbar; Code in `script.js`, Block "Artlist-Credits").

## Nächste Video-Idee

Auf beiden YouTube-Karten: eine kleine Ideen-Liste statt eines einzelnen
Notizfelds. Eine Idee ist farblich hervorgehoben als "die nächste
Video-Idee"; darunter der Rest als "Weitere Ideen", der eingeklappt ist (mit der
Anzahl daneben) und erst per Klick aufgeht. Beim Laden ist er immer zu, damit nur
die nächste Idee zu sehen ist. Welche Idee oben steht,
wird **ausschließlich manuell** per Klick festgelegt (Text oder ↑-Pfeil in
"Weitere Ideen") — es rutscht nichts automatisch nach. Hakst du die aktuelle
"nächste Idee" ab (Video ist fertig), bleibt der Platz bewusst **leer**, bis
du selbst eine neue auswählst; die übrigen Ideen in "Weitere Ideen" bleiben
dabei unverändert stehen. Neue Ideen landen immer in "Weitere Ideen" (auch
wenn der Platz oben gerade leer ist) und werden nie automatisch befördert.
Häkchen setzen (oben wie unten) markiert eine Idee als erledigt — sie
verschwindet kurz durchgestrichen aus der Liste. Neue Ideen über das
größere Textfeld darunter eintragen (Enter fügt hinzu, Shift+Enter für einen
Zeilenumbruch).

Wird ausschließlich in der Cloud gespeichert (siehe Abschnitt "Cloud-only" unten) —
bewusst kein Sync-Feld in `data.js`, das läuft über eine eigene, kleinere Datei
(`sync-data.json`).

## Wochenvergleich-Trendpfeile

Bei den Ziele-Karten für Bricks-On-The-Floor-Abos, Brainwalkers-Abos und
TikTok-Follower sowie beim wöchentlichen Bricklink-Umsatz-Chart erscheint ein
🟢↑/🔴↓/⚪→ neben dem aktuellen Wert: Vergleich zum Stand vor ~7 Tagen
(bzw. zur Vorwoche beim Umsatz). Dafür schreibt `scripts/sync-all.mjs` bei
jedem erfolgreichen YouTube-/TikTok-Sync einen Tages-Snapshot in
`metricsHistory` (60 Tage Rolling-Window) — der Bricklink-Umsatzvergleich
braucht das nicht extra, der nutzt einfach die letzten zwei Einträge aus dem
ohnehin vorhandenen `bricklinkRevenue.weekly`.

**Erst nach ein paar Tagen sichtbar:** Direkt nach Einführung dieses Features
gibt es noch keine 7 Tage Verlauf — die Badge bleibt so lange einfach weg,
statt mit zu wenig Daten zu raten. "Bricks On The Floor – Umsatz/Monat" hat
keinen Trendpfeil, weil dieser Wert manuell gepflegt wird und kein
automatischer Verlauf dafür existiert.

### Verlaufskurve in den Kanal-Karten

In den Karten "Bricks On The Floor" und "The Brainwalkers" (Business-KPIs) zeichnet sich unter der Abonnenten-Zeile eine Kurve der Abonnenten, Linie mit Fläche und
einem Endpunkt (Farbe je Kanal). Sie nutzt dieselben Tageswerte aus `metricsHistory` (`bricksOnTheFloorAbos`, `brainwalkersAbos`, bis zu 60 Tage), also keine
neue Datenquelle. Darüber steht der Zuwachs im Zeitraum, darunter Datum und Wert am Anfang und am Ende. Der Wert eines einzelnen Tages erscheint beim
Darüberfahren oder Antippen und mit den Pfeiltasten (← → Home Ende) auf der fokussierten Kurve. Ohne mindestens zwei Tageswerte erscheint keine Kurve.
Die Bricklink-Karte und der Umsatz-Trend bleiben unverändert (Code: `buildSparkline()` und `bindSparkline()` in `script.js`, Block "Verlaufskurve" in `styles.css`).

## Studium-Countdown

Kleine Karte in der Ziele-Sektion für die nächste Prüfung/Abgabe (z.B. IU
Berlin) — bewusst nur eine einzelne editierbare Karte, kein voller
Termin-Manager und keine Rückkehr zu einer großen "Privat"-Sektion. Bezeichnung
und Datum trägst du über den "Termin eintragen"/"Ändern"-Link ein (zwei simple
Eingabefelder), gespeichert in der Cloud (siehe unten).

## Habit-Tracker

Wöchentliche Gewohnheiten (z.B. Gym, Rauchfreier Tag, &lt;2x Koffein) mit Tages-Checkboxen,
plus Monats- und Jahresansicht (GitHub-Style-Heatmap). Eigene Gewohnheiten hinzufügen/
entfernen über das Eingabefeld direkt über der Wochenansicht.

**Wochenziel statt "jeden Tag":** Jede Gewohnheit hat ein Wochenziel (Default 7 = täglich).
Klick in der Wochenansicht auf die kleine Zähler-Badge (z.B. "3/7") neben dem Namen, um es
zu ändern (1–7) — z.B. Sport auf 3× pro Woche. Sobald so oft abgehakt wurde, färbt sich die
Badge ein (✓ 3/3) und die Woche zählt als erledigt, auch wenn nicht jeder Tag angekreuzt ist.
Das Ziel wird pro Gewohnheit mitgespeichert und läuft über denselben Cloud-Sync mit.

**Wochenziel erreicht = Rest der Woche automatisch (heller):** Sind so viele Tage selbst abgehakt wie das Wochenziel, gelten alle übrigen Tage dieser
Woche (Mo bis So, auch die kommenden) als "automatisch erreicht" und erscheinen im helleren Ton der Farbe der Gewohnheit (Klasse `auto`), selbst abgehakte
Tage bleiben in voller Farbe. Das wird nur berechnet (`isAutoDone()` in `script.js`), nichts davon wird gespeichert, es gibt keine XP dafür, und es gilt in
Woche, Monat und Jahr (auch für ältere Wochen). Nimmt man einen Haken weg und das Ziel ist nicht mehr erreicht, verschwinden die hellen Felder von selbst.
Ein Tipp auf ein helles Feld macht es zu einem echten Haken. Serie (Streak) und der Zähler "3/3" zählen nur selbst abgehakte Tage; die Kennzahl "x / y HEUTE"
zählt automatische Felder mit.

**Farbe je Gewohnheit:** 12 Farben (`--hc-0` bis `--hc-11` in `styles.css`, für hell und dunkel); jede Gewohnheit bekommt die am wenigsten benutzte
(bei Gleichstand die erste) und behält sie (Feld `color` in `habits-data.json`; fehlt es bei Alt-Einträgen, wird es reihum vergeben und beim nächsten
Speichern mitgeschrieben). Ein kleines Farbquadrat vor dem Namen zeigt sie in allen drei Ansichten.

**Wochen zurückblättern:** Über der Wochenansicht stehen ‹ und › (Diese Woche, Letzte Woche, dann Datumsbereich), damit man z.B. am Montag den Sonntag davor noch
abhaken kann. **Löschen** (×) fragt erst nach, weil sonst die Gewohnheit samt allen Haken sofort weg (und in der Cloud) wäre.

**Streak-Badge (Wochenserie):** Gezählt werden Wochen, nicht Tage: wie viele Wochen (Mo bis So) hintereinander das Wochenziel
erreicht wurde (nur selbst abgehakte Tage). Ab der ersten erfüllten Woche erscheint neben dem Namen ein kleines Badge mit
dieser Zahl, in allen drei Ansichten (Woche/Monat/Jahr). Die laufende Woche zählt, sobald das Ziel erreicht ist; vorher
bricht sie die Serie nicht. Gerechnet wird immer mit dem aktuellen Wochenziel, auch für ältere Wochen.

**Speicherung: nur Cloud.** Der Habit-Stand liegt ausschließlich in `habits-data.json`
im Repo — nichts davon wird im Browser gespeichert (Details im Abschnitt "Cloud-only"
unten). Jede Änderung wird nach ca. 0,7 Sekunden automatisch gepusht; Voraussetzung ist
ein GitHub-Token mit "Contents: Read and write". Beim Laden wird die Datei frisch über die
GitHub-API gelesen (nicht über GitHub Pages, dessen Cache bis zu 10 Minuten alt sein kann).
Der Stand trägt einen Zeitstempel (`updatedAt`), der bei jeder Änderung aktualisiert wird.
Dadurch synct auch ein **Entfernen** eines Häkchens korrekt auf andere Geräte. Einzige
Einschränkung: ändert man auf zwei Geräten annähernd gleichzeitig etwas, gewinnt der Stand
mit dem späteren Zeitstempel vollständig.

**Warum GitHub und nicht Notion, obwohl du dort schon einen "Habit Tracker" hast:**
Notions API blockiert direkte Aufrufe aus dem Browser (kein CORS) — ein Klick im
Dashboard könnte also gar nicht bei Notion ankommen, ohne einen zusätzlichen Server
dazwischenzuschalten. GitHubs API erlaubt das (das nutzt der Sync-Button hier schon die
ganze Zeit), deshalb landet der Habit-Stand als JSON-Datei im selben Repo statt in Notion.

## Google Kalender

Karte direkt über dem Tages-To-Do: zeigt die heutigen Termine deines Google-Kalenders,
lässt dich per Kurztext neue Termine anlegen ("Zahnarzt morgen 10 Uhr" — Google parst
Datum/Uhrzeit selbst über den `quickAdd`-Endpunkt) und öffnet über "Ganzen Kalender
ansehen" ein Overlay mit deinem echten, eingebetteten Google-Kalender (offizielles
Google-Embed, alle Ansichten inklusive).

**Autorisierung:** Google Identity Services (GIS) im Browser, über einen waschechten
OAuth2-Consent-Popup. Die Google Calendar API selbst wird danach direkt per `fetch()` aus
dem Browser angesprochen (CORS ist erlaubt) — kein Server nötig für die eigentlichen
Kalender-Aufrufe.

**Dauerhaft verbunden bleiben:** Der Access-Token lebt nur ~1 Stunde. Damit dafür nicht
jedes Mal ein erneuter Klick auf "Kalender verbinden" nötig ist, holt sich das Dashboard
beim ersten Verbinden zusätzlich einen langlebigen `refresh_token` (OAuth
Authorization-Code-Flow statt des einfacheren Implicit-Flows). Der Tausch
`code → {access_token, refresh_token}` bzw. später `refresh_token → neuer access_token`
läuft über einen kleinen **Cloudflare-Worker-Proxy** (`worker/gcal-proxy.js`), weil dafür
das Google-Client-Secret nötig ist — das darf niemals im öffentlichen Browser-Code stehen.
Der `refresh_token` selbst bleibt **nur lokal** in `localStorage` auf dem jeweiligen Gerät
(nie Teil von `sync-data.json` / GitHub, da das Repo öffentlich ist). Die Erneuerung läuft
danach als ganz normaler `fetch()` im Hintergrund — kein Popup mehr, also auch nicht vom
Browser blockierbar. Pro Gerät ist trotzdem einmalig der "Kalender verbinden"-Klick nötig.

### Einrichtung

1. [console.cloud.google.com](https://console.cloud.google.com) → Projekt anlegen (oder
   ein bestehendes nutzen) → "APIs & Services" → "Library" → **"Google Calendar API"**
   aktivieren.
2. "APIs & Services" → "OAuth consent screen" → Typ "External" (für ein privates
   Google-Konto) → Namen/E-Mail eintragen → Scope `.../auth/calendar.events` hinzufügen
   → dich selbst unter "Test users" eintragen. Im Status "Testing" reicht das für den
   persönlichen Gebrauch, eine Google-Verifizierung ist nicht nötig.
3. "APIs & Services" → "Credentials" → "Create Credentials" → **"OAuth client ID"** →
   Anwendungstyp **"Web application"** → unter "Authorized JavaScript origins" die
   Dashboard-URL eintragen (z.B. `https://kilianmnlg-hub.github.io`, für lokales Testen
   zusätzlich `http://localhost:8934`) → erstellen. Du bekommst eine **Client-ID**
   (`....apps.googleusercontent.com`) sowie ein **Client-Secret** — das Secret wird NICHT
   im Dashboard-Code verwendet, sondern nur gleich als Cloudflare-Worker-Secret hinterlegt
   (Schritt 4).
4. **Cloudflare-Worker-Proxy einrichten** (hält das Client-Secret sicher server-seitig):
   - [dash.cloudflare.com](https://dash.cloudflare.com) → kostenloser Account → "Workers &
     Pages" → "Create application" → "Start with Hello World!" → einen Namen vergeben
     (z.B. `dashboard-gcal-proxy`) → deployen.
   - Den Inhalt von `worker/gcal-proxy.js` aus diesem Repo als Worker-Code hinterlegen
     (per Cloudflare-Dashboard-Editor oder per API/`wrangler`).
   - Unter den Worker-Einstellungen zwei Variablen setzen: `GOOGLE_CLIENT_ID` (Plaintext,
     die Client-ID aus Schritt 3) und `GOOGLE_CLIENT_SECRET` (als **Secret**, verschlüsselt
     — das Client-Secret aus Schritt 3).
   - Falls sich die Dashboard-URL ändert oder ein weiteres Gerät/Origin dazukommt: die
     `ALLOWED_ORIGINS`-Liste oben in `worker/gcal-proxy.js` entsprechend erweitern und neu
     deployen.
   - Die resultierende Worker-URL (`https://<name>.<dein-account>.workers.dev`) in
     `data.js` unter `googleCalendar: { workerUrl: "..." }` eintragen.
5. Beim ersten Klick auf "Kalender verbinden" im Dashboard fragt dich ein Prompt einmalig
   nach Client-ID und Worker-URL (falls nicht schon in `data.js` hinterlegt) und merkt sie
   sich pro Browser/Gerät in `localStorage`. Direkt danach öffnet sich Googles
   Consent-Popup (Login + Berechtigung erteilen) — danach lädt das Dashboard deine
   heutigen Termine und bleibt ab jetzt dauerhaft verbunden (siehe oben).

**Kalender-ID für den eingebetteten "Ganzer Kalender"-Link:** wird nach dem Verbinden
automatisch über die API ermittelt (deine `primary`-Kalender-ID, meist deine
Gmail-Adresse) und lokal gemerkt. Optional in `data.js` unter
`googleCalendar: { calendarId: "du@gmail.com" }` fest eintragen, falls du einen anderen
Kalender als deinen Haupt-Kalender einbetten willst.

## Gesundheit (Google Health)

Der Abschnitt steht zwischen "Aufgaben" und "Habit-Tracker" und zeigt Schritte, Schlaf, Sleep Score, Ruhepuls, Gewicht und Aktivitäten aus der
[Google Health API](https://developers.google.com/health). Die Werte werden bei jedem Öffnen frisch geholt und **nirgends gespeichert**; im Browser liegen
nur die Anmelde-Token (`dashboard-health-token`, `dashboard-health-refresh-token`). Angemeldet wird pro Gerät einmal, über denselben Google-Client und
Cloudflare-Worker wie beim Kalender.

**Einmalig in der Google Cloud Console (im Projekt des Kalenders):**

1. "APIs & Dienste" → "Bibliothek" → **Google Health API** aktivieren.
2. "Google Auth Platform" → "Datenzugriff" → diese Bereiche hinzufügen (jeweils `https://www.googleapis.com/auth/googlehealth.…`):
   `activity_and_fitness.readonly`, `health_metrics_and_measurements.readonly`, `sleep.readonly`
3. "Zielgruppe": dein eigenes Konto als Testnutzer. Steht die App auf "Testing", läuft die Anmeldung nach 7 Tagen ab.
4. Die Google-Health-App auf dem Handy mit demselben Konto einrichten und dein Gerät verbinden.
5. Im Dashboard auf **"Google Health verbinden"** tippen.

**Sleep Score:** Google liefert keinen, er wird hier berechnet: 100 Punkte, abgezogen werden fehlende Schlafdauer unter 8 h (0,3 je Minute), Unruhe (0,4 je
Minute, Summe der kurzen Wachmomente) und Wachzeit (0,25 je Minute). Ausgerichtet an nur drei Nächten aus der App (25. bis 27.12.2026), er kann abweichen.
Die Ziele (10.000 Schritte, 8 h Schlaf, 150 aktive Minuten pro Woche) stehen oben in `health.js`.

**Habits "Schlafscore ab 90" und "10k Steps":** werden im Habit-Tracker einmal angelegt und haken sich selbst ab, wenn der Score einer Nacht
mindestens 90 ist (Tag = Aufwachtag) bzw. an einem Tag 10.000 Schritte erreicht sind.
Das passiert beim Öffnen des Dashboards auf einem Gerät mit verbundenem Google Health. Ein von Hand entfernter Haken bleibt weg, eine gelöschte Gewohnheit
kommt nicht wieder.

## Tages-To-Do

Trägst du direkt im Dashboard ein (drei Spalten: Business, Studium & Job,
Privates). Wird ausschließlich in der Cloud gespeichert (siehe unten) und setzt
sich jeden Tag automatisch zurück. Die Cloud-Kopie trägt das jeweilige Datum.

**Nicht abgehakte Punkte verfallen nicht** — beim nächsten Laden des
Dashboards an einem neuen Tag wandert jeder noch offene (nicht abgehakte)
Punkt aus dem alten Tages-To-Do (so wie es in der Cloud steht) automatisch nach
"Aufgaben" (siehe unten), wo er dauerhaft stehen bleibt statt zu verschwinden.
Abgehakte Punkte verfallen wie bisher einfach mit dem Tageswechsel.

## Aufgaben

Direkt unter dem Tages-To-Do, aber bewusst getrennt gespeichert (eigenes
Feld ohne Datum in `sync-data.json`) — im Gegensatz zum Tages-To-Do **kein täglicher
Reset**. Einträge bleiben stehen, bis du sie abhakst; nach dem Abhaken werden
sie automatisch (kurz sichtbar durchgestrichen) aus der Liste entfernt. Läuft
ebenfalls über den Cloud-Sync (siehe unten). Sammelt zusätzlich automatisch
alles, was aus dem Tages-To-Do vergangener Tage nicht abgehakt wurde (siehe
oben).

**Zurück ins Tages-To-Do:** Der Pfeil (↩) an jeder Aufgabe öffnet ein kleines
Menü mit den drei Tages-To-Do-Spalten (Business, Studium & Job, Privates) —
Klick auf eine Spalte verschiebt die Aufgabe dorthin (als neuer, nicht
abgehakter Punkt) und entfernt sie aus "Aufgaben".

**Priorität und Remote (seit 25.11.2026):** Es gibt nur noch **eine** Liste (die frühere Unterscheidung Aufgaben | Remote ist weg). Vor dem Text steht ein
Quadrat in der Farbe der **Priorität**: rot, gelb oder grün. Antippen öffnet ein kleines Menü mit den drei Farben; nach der Wahl springt die Zeile an ihren Platz und
blitzt kurz auf. Angezeigt wird **rot zuerst, dann gelb, dann grün**, innerhalb einer Farbe in der Reihenfolge, in der die Aufgaben eingetragen wurden. Neue Aufgaben (auch die aus dem
Tages-To-Do vergangener Tage und aus den Kooperationsanfragen) sind **gelb**, solange du nichts änderst. Rechts am Eintrag sitzt ein kleiner **Weltkugel-Knopf**: Antippen
markiert die Aufgabe als **Remote** (alles, was unterwegs oder von überall erledigt werden kann; der Knopf bekommt einen orangen Rahmen und bleibt sichtbar), nochmal Antippen nimmt die Markierung
zurück. Gespeichert wird beides an der Aufgabe in `sync-data.json`: `prio` (`"red"`, `"yellow"` oder `"green"`; fehlt es, gilt gelb) und `remote` (`true`; fehlt es, ist die Aufgabe nicht markiert).

## Remote Tasks (nur noch eine Markierung)

Bis 25.11.2026 gab es neben "Aufgaben" eine eigene Liste "Remote Tasks" (Umschalter AUFGABEN | REMOTE) für alles, was remote/unterwegs erledigt wird. Die Liste ist weg:
Remote ist jetzt ein Knopf an jeder Aufgabe (siehe "Aufgaben", Abschnitt "Priorität und Remote"). **Übernahme der alten Einträge:** Beim ersten Laden mit der neuen Version
kommt jeder offene Punkt aus dem Cloud-Feld `remoteTasks` mit gesetzter Remote-Markierung in die Aufgaben (`takeOver` in `script.js`; eine schon vorhandene ID wird übersprungen,
nichts wird doppelt), danach wird `remoteTasks` in `sync-data.json` geleert (`{ items: [], updatedAt }`) und nie wieder beschrieben. Schreibt ein Gerät mit alter Version die
alte Liste später zurück, wird sie beim nächsten Laden genauso übernommen und wieder geleert (nur eine inzwischen erledigte Aufgabe kann dabei einmal wiederkommen). Der Worker
zählt für die Morgen-Zusammenfassung weiter beide Felder (die alte Liste ist leer).

## Benachrichtigungen (Web-Push) und Status

Echte Handy-Meldungen, auch bei geschlossener App. **Menü:** der kleine Pfeil rechts neben dem Sync-Knopf öffnet drei Einträge: **Status**, **Benachrichtigungen**, **Jetzt synchronisieren**.

**So funktioniert es:** Der Cloudflare-Worker `worker/push-worker.js` läuft alle 10 Minuten (Cron), fragt Bricklink nach Bestellungen und Käufer-Nachrichten, liest die Daten-Dateien aus dem privaten Repo
(`habits-data.json`, `sync-data.json`, `training-data.json`, `data.js`; Variable `DATA_REPO` und Secret `DATA_TOKEN`, siehe "Privater Daten-Speicher") und schickt verschlüsselte Web-Push-Meldungen (RFC 8291, VAPID) an die angemeldeten Handys. `sw.js` zeigt sie an (Ereignis `push`);
ein Tipp holt das Dashboard nach vorn und springt zum Bereich (`#business`, `#habits`, `#training`, `#afterupload`, `#zeit`). Die Schlüssel (VAPID) erzeugt der Worker beim ersten Aufruf selbst und legt sie im KV-Speicher ab.
GitHub-Zeitpläne (Actions) sind dafür zu unzuverlässig (der tägliche Lauf kam oft 3 bis 6 Stunden zu spät, der "stündliche" nur alle 4 bis 7 Stunden), darum der Worker.

**Pünktliche Abläufe:** Aus demselben Grund startet der Worker auch die GitHub-Abläufe selbst: den Tages-Sync morgens ab 07:40, die Preis-Kontrolle alle 2 Stunden, den Upload-Check
und den Datenschutz-Wächter stündlich (`SCHEDULE` in `worker/push-worker.js`, `workflow_dispatch`). Dafür im Worker das Secret `GH_ACTIONS_TOKEN` anlegen: fine-grained Token,
**nur** das Repo `Dashboard`, Berechtigung **Actions: Read and write**. Ohne das Secret passiert nichts (dann bleiben nur die GitHub-Zeitpläne). Läuft der Token ab, kommt eine
Meldung aufs Handy und das Status-Fenster zeigt "Pünktliche Abläufe: FEHLER".

**Einrichtung (einmalig, alles im Browser):** Schritte stehen im Kopf von `worker/push-worker.js` und im Fenster "Benachrichtigungen": KV-Speicher `dashboard-push` anlegen, Worker anlegen und den Code einfügen,
KV unter dem Namen `KV` verbinden, Secrets `APP_SECRET` und `BRICKLINK_CONSUMER_KEY`, `BRICKLINK_CONSUMER_SECRET`, `BRICKLINK_TOKEN_VALUE`, `BRICKLINK_TOKEN_SECRET` setzen, Cron alle 10 Minuten, dann im Dashboard Adresse und
Geheimes Wort eintragen (liegen nur im Browser, `localStorage` `dashboard-push-settings`) und "Auf diesem Handy aktivieren" tippen. "Testmeldung senden" prüft alles, "Alle Beispiele senden" schickt die zehn Meldungsarten als Muster ("Beispiel: …", eine Anfrage je Meldung, `POST /test` mit `{kind:"sample", index:0..8}`, damit jede Anfrage unter dem Rechenzeit-Limit des Gratis-Tarifs bleibt). Kosten: keine (gratis Stufe).

**Anlässe** (alle standardmäßig an, jeder einzeln abschaltbar, Einstellungen liegen im Worker): neue Bricklink-Bestellung (sofort, mit Teilen und Betrag); Rabatt seit 2 Wochen (10:00, einmal je Lot
und Rabatt-Zeitraum, siehe Shop-Radar "Rabatt-Wache"); Bestellung unversendet nach 24 Std. (Status PAID/PACKED/READY, danach einmal pro Tag);
neue Käufer-Nachricht (höchstens alle 30 Minuten geprüft, nur offene Nachrichten ohne Antwort des Shops); Upload-Rhythmus überfällig (09:00, wie der Alarm oben); Community-Post fällig (12:00, je Kanal ab dem 3. Tag nach dem letzten eingetragenen Post, täglich bis du GEPOSTET tippst); After-Upload-Checkliste offen (1 Std. nach der Erkennung des Videos,
nur wenn nicht abgehakt oder geschlossen); Habits abends (19:00, nur Habits, bei denen jetzt jeder übrige Tag klappen muss, um das Wochenziel zu schaffen); Trainingstag (11:30, nächster Plan-Tag wie in "Als Nächstes", nicht an Ruhetagen
und nicht, wenn schon trainiert wurde); Timer läuft länger als 3 Std.; Morgen-Zusammenfassung (08:00: To-Dos, Aufgaben, Trainingstag, Bestellungen zu versenden). **Ruhezeit** 22:00 bis 07:00: nichts wird gesendet, danach kommt
eine Sammelmeldung. Beim allerersten Lauf werden vorhandene Bestellungen und Nachrichten nur gemerkt, nicht gemeldet. Nach 3 fehlgeschlagenen Bricklink-Abfragen in Folge gibt es einmal pro Tag eine Fehlermeldung.

**Status-Fenster:** Alter der Daten, letzte Läufe der GitHub-Workflows (mit Hinweis "SPÄT", wenn der Zeitplan hängt), Worker-Lauf und Bricklink-Abfrage, pünktliche Abläufe, angemeldete Geräte, Cloud-Speicher (Token). **Datenschutz:** Die Meldungen sind auf dem Weg
zum Handy verschlüsselt (auch Google/FCM kann sie nicht lesen); der Worker liest nur die Daten-Dateien aus dem privaten Repo (mit einem Lese-Token, der nur dort gilt) und die Bricklink-API. **Prüfung:** Die Verschlüsselung stimmt Byte für Byte mit dem Testbeispiel aus RFC 8291 überein und lässt
sich unabhängig in Python entschlüsseln; der Ablauf (neue Bestellung, Doppelte, Ruhezeit, Habits, Training, Zusammenfassung, Fehler, abgemeldetes Handy) wurde mit einer nachgebauten Umgebung getestet (Prüfseite und Python-Gegenprobe liegen
in den Notizen unter `dashboard-ueberarbeitung/push-tests`).

## Aufräumen (28.10.2026): weniger Text, nichts doppelt, Handy übersichtlicher

Auf Kilians Wunsch ("minimalisieren, unnötige Erklärungen weg, Dopplungen vermeiden, besonders am Handy") nach einer Vorschau mit Vorher/Nachher:

- **Texte:** Erklär-Untertitel unter den Fenster-Überschriften, "BRAIN"/"SPRUCH DES TAGES", der Habit-Hinweis "liegt nur in der Cloud", der Erklärsatz im
  Symbol-Katalog, der Quellentext in der Fußzeile (jetzt nur "Stand: …") und die Legende der Wochenleiste im Training sind weg. Im Raum stehen Verdienst-Zeile,
  Level mit Rang, "So funktioniert's" und die Spiel-Version hinter "ⓘ Info". Leere Outfits zeigen nur noch eine Zeile.
- **Benachrichtigungen oben:** gleiche Kästen wie vorher, aber nur der dicke Text (z.B. "1 Bestellung wartet auf Versand", "Brainwalkers: 15 Tage ohne
  Longform-Video"); die kleine Zeile darunter ist weg. Bei den Bricklink-Nachrichten bleiben die Bestell-Knöpfe und "ALLE GELESEN".
- **Aufgaben + Remote Tasks** waren ein Fenster mit Umschalter (`#taskSeg`); seit 25.11.2026 ist es eine Liste mit Prioritäts-Quadrat und Remote-Knopf je Aufgabe (siehe "Aufgaben").
- **After Upload** ist zugeklappt (Titel, Balken, Knopf "CHECKLISTE ÖFFNEN · n OFFEN"); der Knopf in den Kanal-Karten öffnet sie aufgeklappt (auch nach "SCHLIESSEN").
- **Zeittracker:** Wochenziel, Wochenübersicht, Übersicht und Verlauf liegen hinter einer Zeile "DETAILS".
- **Nur Handy (unter 720 px):** Zähler-Chips neben den Überschriften sind aus (die Menü-Kacheln zeigen sie weiter; bei den Zielen bleibt der Durchschnitt), die
  Brain-Karte ist 290 px hoch (Gruß, Spruch, Dschungel-Bild, Schilder; der Knopf KARTE klappt die Knoten auf), die Umsatz-Diagramme sind hinter "UMSATZ-TREND",
  im Training bleiben "Als Nächstes" und die Wochenleiste, der Rest (Reiter Verlauf/Plan, Statistik, Kacheln) liegt hinter "PLAN · VERLAUF · STATISTIK",
  der Kalender ohne Verbindung ist eine Zeile und die zwei Stoppuhren stehen nebeneinander.
- **Bleibt wie vorher:** Ziele (Wischen), Tages-To-Do (Wischen, Pixel-Streifen), alle Deko-Streifen, Gäste, Einkauf inkl. Symbol-Katalog.

## Aufräumen 2 (29.10.2026): weniger Knöpfe, vieles erst nach einem Tipp

Wieder auf Kilians Wunsch ("wo kann man noch Buttons und Erklärungen sparen oder mit Ausklappfunktion ersetzen"), nach einer Vorher/Nachher-Vorschau. **Bewusst nicht
angefasst** ("Bild 1 nicht ändern"): Kopfleiste (Suche, Hell/Dunkel bleiben sichtbar), Benachrichtigungen, Kalender-Inhalt, Tages-To-Do und Aufgaben (↩ und × bleiben
sichtbar); nur das Pfeilzeichen gilt auf Kilians Wunsch ("1") auch dort.

- **Pfeil statt Kasten (fold.js, styles.css "Aufraeumen 2"):** alle Fenster (auch Kalender, To-Do, Aufgaben und die Brain-Karte, dort in der Ecke des Grussfelds) haben statt des Kastens vorn nur ein
  kleines Pfeilzeichen am rechten Ende der Titelzeile (`.fold-btn.fold-glyph`, Fenster bekommen die Klasse `fold-g`); die ganze Titelzeile klappt zu, ein Tipp auf die Karte klappt auf
  (ein Ereignis schaltet nur einmal, Merker `foldDone`). Knöpfe, Links und Eingaben in der Zeile behalten ihre eigene Aufgabe.
- **Business:** pro Karte ein kleines **i**: Untertitel, die erklärenden Zusatzzeilen ("88 Verkäufer / 3 Käufer, nur Praise", "live via Bricklink-API", "ohne Antwort, noch nicht
  geöffnet"), die Fußnote (Sortiment, Rhythmus, Fokus) und die Klammer "(Ziel: alle 7 Tage, Shorts zählen nicht)" erscheinen erst nach dem Tipp (`.show-info` an der Karte; der Zuwachs
  "+397 letzte 28 Tage" bleibt sichtbar, erkennbar am Vorzeichen). Das Idee-Feld klappt über **+ IDEE** auf (und nach dem Hinzufügen oder Esc wieder zu); der lange Hinweis im Feld ist weg.
- **Habits (nur Handy, unter 720 px):** im Kopf **+** (Eingabefeld auf/zu) und **✎** (zeigt die Löschkreuze; gelöscht wird weiter erst nach Rückfrage); Woche/Monat/Jahr sind kleine
  Umschalter in einer eigenen Zeile. Am PC bleibt alles wie vorher (Eingabefeld sichtbar, Kreuz beim Darüberfahren).
- **Einkauf:** der Preis ist eine schlichte Zahl (ein Tipp darauf ändert ihn wie vorher; "? €" bleibt gestrichelt); **Gang-Symbol und Kreuz** erscheinen, wenn du den Namen der Zeile antippst
  (eine Zeile gleichzeitig, ein Tipp daneben schließt sie; am PC auch beim Darüberfahren). Rechts-Wischen = abhaken bleibt. Der Hinweis im Eingabefeld heißt jetzt "Neues Item (2x Milch 1,15)"
  und zeigt weiter, wie Menge und Preis eingegeben werden.
- **Statuszeilen nur bei Problemen:** "GESICHERT" im Training und "n TEILE · GESICHERT" bei den Outfits (`data-s="ok"`) und die Notion-Zeile im Zeittracker (`.tt-quiet`: sichtbar nur bei offenen
  Einträgen, beim Laden oder ohne Notion-Daten). Der Neu-laden-Knopf ↻ und der Notion-Stand stehen dauerhaft ganz oben in "DETAILS" (`#ttSync2`, `#ttRefresh2`).
- **Raum:** "Verteidigung · Steinzeit · Held Lv 12" steht hinter "ⓘ Info".
- Eingabefelder: die Beispiel-Hinweise sind gekürzt ("Neue Gewohnheit…", "Neue Idee…").

## Pixel-Look und Handy-Ansicht

Das ganze Dashboard ist im Retro-Spielstil gehalten: 2-Pixel-Rahmen mit hartem Schatten, Press-Start-Schrift für
Beschriftungen, Pixel-Symbole und Animationen in Stufen. Die Anordnung der Kästchen ist dabei unverändert geblieben,
geändert hat sich nur der Look. Alles ist rein visuell (Code: Block "Pixel-Look" am Ende von `styles.css`, Symbole und
Wisch-Helfer in `shopping.js`) und speichert nichts. Es gilt weiterhin: alle Nutzdaten liegen nur in der Cloud.

- **Sektionstitel** haben je ein Pixel-Symbol (Kalender, Rolle, Schwert, Globus, Flamme, Pokal, Truhe, Sanduhr,
  Einkaufswagen, Buch). Die Business-Karten haben bewusst keine Symbole, nur einen Farbbalken oben.
- **Brain-Karte:** Die Bereiche sind Pixel-Kacheln mit Symbol, verbunden durch gestrichelte, wandernde Wege (kein 3D-Kippen mehr).
- **Ziele:** Die Ringe der Ziele bestehen aus 24 Pixel-Blöcken, die beim
  Laden nacheinander aufleuchten. Balkendiagramme sind aus gestapelten Pixel-Blöcken aufgebaut. Erfüllte Habit-Wochen in Folge
  zeigen das Flammen-Badge.
- **Level oben in der Leiste:** "LVL 5" mit zehn Kästchen bis zum nächsten Level, daneben die XP ("37 / 120 XP"). Der Level kommt aus dem
  Punktesystem, siehe "Level-System" weiter unten.
- **Handy (bis 720px Breite):**
  - Menü als zweite, seitlich wischbare Zeile, der aktive Eintrag bleibt mittig.
  - Ziele, Business und Tages-To-Do sind wischbare Karten-Reihen mit Einrasten und Positions-Punkten.
  - Habit-Woche: Name oben, die sieben Tage groß darunter.
  - Wischen auf Habits und Zeittracker wechselt Woche/Monat/Jahr, auf der Einkaufsliste die vier Reiter.
  - Eine Zeile in Aufgaben und der Einkaufsliste nach rechts wischen = abhaken (ab ca. 90px Zug; in der
    Einkaufsliste lässt sich das durch nochmaliges Wischen zurücknehmen). Diagramme scrollen seitlich.
  - Größere Tippflächen, Eingaben ohne Zoom-Sprung (16px), Rücksicht auf Notch und Home-Leiste.

### Einheitliche Bausteine (Variablen in `styles.css`)

Schriftgrößen, Ecken, Ränder, Schatten und feste Farben kommen aus Variablen ganz oben in `styles.css` (Block "Bausteine: gemeinsame Werte").
Neue Regeln nehmen immer diese Variablen und nie einen eigenen Pixelwert:

- **Schriftstufen** `--fs-8 / 10 / 12 / 14 / 16 / 18 / 20 / 24 / 30`. Pixelschrift (Press Start 2P) nur 8 / 10 / 12 / 16 / 24 und nie kleiner
  als 8 px, Lesetext nie kleiner als 12 px, Eingaben 16 px. Fließende Überschriften dürfen `clamp()` benutzen.
- **Ecken und Rand:** `--r` (3 px, eckig), `--r-round` (Kreise), Rand immer 2 px (`--bw`).
- **Schatten** in drei Stufen: `--sh-s` (2 px, Chips), `--sh-m` (3 px, Knöpfe, Menüs, Hinweise), `--sh-l` (5 px, am Handy 4 px, Karten und Fenster),
  zusammen mit der Farbe, z.B. `box-shadow: var(--sh-m) var(--pxs)`. Gedrückt = `none` plus `transform: translate(3px, 3px)`.
- **Farben:** alles aus der Farbtabelle (`--surface`, `--accent`, `--ok`, `--warn`, `--bad`, `--gold`, Pixel-Symbole `--spr-*` usw.). Für Text gibt es
  die kontraststarken `--ok / --warn / --bad` (hell und dunkel), `--status-*` sind für Flächen.
- **Bedienbarkeit:** `button, input, select, textarea` erben die Schrift der Seite; Fokus-Rahmen überall `var(--focus)` (Gold, 3 px); auf Touch-Geräten sind
  Knöpfe mindestens `--tap` (44 px) hoch.
- Das Skript `normalize_css.py` (Ordner `ui-bausteine` im Arbeitsordner) stellt alte Einzelwerte automatisch auf diese Stufen um.

## Reality-Check bei den Zielen und Achtung-Banner

**Reality-Check:** Jede Zielkarte zeigt unter dem Ring das nötige Tempo bis zur Frist (z.B. "244/Tag"), dein aktuelles Tempo, die
Prognose zur Frist und einen Status: AUF KURS (ab 97 % des Ziels), KNAPP DAHINTER (ab 90 %), DAHINTER (ab 70 %) oder ZU WEIT WEG.
Das Tempo kommt bei Abos und Followern aus `metricsHistory` (letzte 28 Tage, mindestens 7 Tage Verlauf), bei den Longform-Videos
aus dem Upload-Rhythmus des Kanals und bei den **Bricklink-Teilen** aus den Teilen je Woche im Lager: Ø der letzten 4 vollen Wochen, in denen Teile neu
eingestellt wurden (Verkäufe nicht eingerechnet), dieselbe Rechnung wie das Wochenziel im Shop-Radar (`ShopRadarCalc.partsPlan` in `shopradar.js`).
Bei diesem Ziel zeigt die Karte alles pro Woche und "nötig" ist das Wochenziel des Radars, Karte und Radar nennen also dieselben Zahlen; das Tempo erscheint, sobald zwei
volle Wochen Lager-Daten da sind. Ohne Messwerte (z.B. Umsatz/Monat) steht nur die Zeile "nötig".

**Achtung-Banner:** Ganz oben, wie der Versand-Alarm, erscheinen weitere wegklickbare Hinweise: überfälliger Longform-Upload je Kanal
(rot ab 1,5-fachem Rhythmus, sonst gelb; Shorts zählen nicht) und ungelesene Bricklink-Nachrichten (live aus `data.bricklinkMessages` abzüglich deines Abhakens, siehe "Ungelesene Nachrichten"; bei 0 erscheint kein Hinweis).
"Wegklicken" gilt nur für die aktuelle Sitzung.

## Kennzahlen, Bereichsfarben und Pixel-Effekte

- **Kennzahl in der Titelzeile:** Jedes Fenster zeigt neben dem Titel das Wichtigste, auch wenn es eingeklappt ist (z.B. "2 OFFEN" bei Aufgaben,
  "2 / 10 HEUTE" bei Habits, "WOCHE 8,2 / 27 H" beim Zeittracker, "≈ 48 €" bei der Einkaufsliste, "1 VOM HANDY" bei Notizen). Die Werte
  werden aus den bestehenden Daten berechnet und aktualisieren sich von selbst; ohne Daten (z.B. Kalender nicht verbunden) bleibt das Feld weg.
- **Farbe pro Bereich:** Der harte Schatten der Karten trägt die Farbe des Bereichs: blau Kalender, orange To-Do und
  Business, violett Aufgaben und Notizen, grün Habits, gold Ziele, korall Zeittracker (die Einkaufsliste behält ihre eigene Farbe).
- **Pixel-Funken:** Beim Abhaken gibt es kurze Funken mit den gewonnenen Punkten ("+10 XP", nur Optik, bei reduzierter Bewegung abgeschaltet).
- **Level-up:** Steigt das Level durch einen Abhaken-Punkt, blinkt die Level-Anzeige oben mit "LEVEL UP!", bei einem neuen Rang mit "NEUER RANG: …".

## Spruch des Tages

Unter der Begrüßung oben steht jeden Tag ein anderer Satz ("SPRUCH DES TAGES"), statt der früheren Erklärungstexte, im Ton hart und direkt (Richtung David Goggins) oder philosophisch (stoisch). Die Liste (170 Sätze)
steckt in `quotes.js`, braucht also kein Netz; der Satz ergibt sich aus dem Datum, ist auf allen Geräten gleich und wechselt um Mitternacht.
Erst nach allen 170 Tagen wiederholt sich einer. Neue Sätze einfach in die Liste in `quotes.js` eintragen. Der Stand der Daten steht weiter
unten im Fuß der Seite ("zuletzt synchronisiert").

## Schutz gegen überschreibende Geräte

Ein Gerät mit altem Dashboard-Code kann `sync-data.json` komplett neu schreiben und dabei Bereiche löschen, die es noch nicht kennt (so ging
am 07.10. die Einkaufsliste verloren). Dagegen gibt es zwei Schutzschichten:

- **Workflow `Protect private data`** (`.github/workflows/protect-private.yml`, Skript `scripts/protect-sync-data.py`): läuft stündlich (vom Push-Worker gestartet, dazu der GitHub-Zeitplan;
  ein Workflow in einem anderen Repo kann nicht auf Pushes ins private Repo lauschen) und prüft alle Stände der letzten 3 Tage von
  `sync-data.json` und `habits-data.json` im privaten Repo. Fehlt ein Bereich im neuen Stand, oder steht ein Bereich mit eigenem Zeitstempel plötzlich auf
  "nie gespeichert" (updatedAt 0), holt er ihn aus dem Stand davor zurück und committet das als `dashboard-bot`. Bewusst geleerte Bereiche
  (neuer Zeitstempel) bleiben leer. Probelauf lokal: `DRY_RUN=1 python scripts/protect-sync-data.py <Ordner des privaten Repos> [Minuten]`.
- **Im Dashboard selbst:** Beim Speichern behält der Code Bereiche der Cloud-Datei, die er nicht kennt (Felder neuerer Versionen), statt sie zu
  löschen. Das schützt künftig vor Geräten, die auf dieser Version hängen bleiben.

Zusätzlich liegt jeder Stand in der Git-Historie: mit `git show <commit>:sync-data.json` lässt sich ein früherer Stand jederzeit nachlesen.

## Timer in der Leiste, Kurzbefehle, Update-Hinweis, Ladebalken

- **Laufender Timer:** Solange ein Timer läuft, steht er als Chip oben in der Kopfleiste (Uhrzeit und Bereich, Klick springt zum Zeittracker) und im
  Tab-Titel ("▶ 00:42 YouTube · Dashboard"). Der Stand kommt aus der Cloud: ein am Handy gestarteter Timer erscheint auch am PC.
- **Kurzbefehle am Handy-Icon (Android):** Langes Drücken auf das App-Icon bietet "Schnelle Notiz", "YouTube-Timer starten", "Einkaufsliste" und "Training"
  (`shortcuts` im Manifest, Aufruf als `?action=note`, `?action=timer-youtube`, `?action=shopping`, `?action=training`). Ausgeführt wird erst, wenn die Cloud geladen ist,
  damit der Timer-Start nicht vom noch leeren Stand überschrieben wird. Unter iOS zeigt das Betriebssystem solche Menüs bei Web-Apps nicht an.
- **Neue Version verfügbar:** Das Dashboard vergleicht beim Start, beim Zurückkehren zum Tab und alle 10 Minuten die Versionsnummer in `index.html`
  mit der geladenen. Ist der Server neuer, erscheint oben ein gelber Hinweis im Stil der anderen Banner mit "NEU LADEN".
- **Ladebalken:** Solange die Cloud lädt (und bei Nichterreichbarkeit), zeigt ein Pixel-Balken mit Platzhaltern den Zustand an.

## Handy-Menü zum Springen

Auf dem Handy (bis 720 px Breite) entfällt die kleine wischbare Menüzeile oben. Stattdessen sitzt unten rechts über dem "+"-Knopf ein Menü-Knopf
(Raster-Symbol, mit dem Daumen erreichbar). Er öffnet ein Raster mit großen Kacheln für alle neun Bereiche, jede mit Pixel-Symbol, Farbe des
Bereichs (seit 29.10.2026 nur Symbol und Name, keine Kennzahl darunter). Der Bereich, in dem du gerade bist, ist markiert. Ein Tipp springt zum Bereich (klappt ihn
auf, falls eingeklappt) und schließt das Menü; auch Tippen daneben, das ×-Symbol und die Esc-Taste schließen es. Auf PC und Tablet bleibt die
Menüleiste oben. Das Menü speichert nichts.

## Schnellsuche (Strg+K)

Mit **Strg+K** (Mac: Cmd+K), mit **/** (wenn gerade kein Feld aktiv ist) oder mit der Lupe in der Kopfleiste öffnet sich ein Fenster zum Suchen und für
Befehle. Am Handy füllt es den ganzen Bildschirm (ab 350 px Breite gibt es die Lupe oben).

- **Suchen:** findet Bereiche und Einträge aus dem sichtbaren Text des Dashboards: Tages-To-Dos, Aufgaben (Remote-markierte tragen den Zusatz "Remote"), Einkauf (Liste, Vorrat, Rezepte),
  Habits, Ziele, Notizen, Video-Ideen und Training. Ein Treffer klappt den Bereich auf, scrollt hin und hebt den Eintrag kurz hervor.
- **Befehle:** Timer YouTube/Bricklink starten oder stoppen, Training starten (oder das laufende Workout fortsetzen), neue Notiz, Design wechseln, synchronisieren,
  Pixel-Gäste und Skilltree öffnen, Shop-Radar öffnen.
- **Anlegen:** zu jedem Text gibt es "Zum Einkauf hinzufügen" (erkennt Menge und Preis, z.B. `2x Milch 1,15`), "Aufgabe anlegen", "To-Do für heute anlegen"
  (die Kategorie wählst du im zweiten Schritt) und "Notiz speichern". Damit nichts aus Versehen angelegt wird, stehen diese Aktionen unter den Treffern und sind erst
  vorgewählt, wenn du das Wort davor schreibst: `einkauf milch`, `aufgabe Steuer sortieren`, `todo Wäsche`, `notiz Idee`.
- **Bedienung:** ↑ ↓ wählen, Enter führt aus, Esc geht einen Schritt zurück oder schließt. Der Tabulator bleibt im Fenster, danach springt der Fokus zurück.
- **Technik:** Gespeichert wird über die vorhandenen Eingaben und Boards (Einkaufsfeld, Aufgabenfeld, Notiz-Eingang, Tages-To-Do), deshalb gelten Cloud-Sync, XP und
  Pixel-Gäste wie bei einer Eingabe von Hand. Solange die Cloud-Daten laden (oder nicht erreichbar sind), sind Anlegen und Timer gesperrt, wie die ganze Seite.
  Die Suche selbst speichert nichts.

## Mein Raum (Minigame)

Bereich "Mein Raum" (Menü "Raum"): Ein eigenständiges isometrisches Pixelspiel, in dem du mit deinen gesammelten **Stunden** einen Raum (und später ganze Wohnungen) einrichtest. Alle Teile sind selbst gezeichnet (kein fremdes Material).
Im Dashboard steht nur eine Kachel (Vorschaubild deines Raums, Stunden zum Ausgeben, Level, nächste Freischaltung); ein Tipp auf das Vorschaubild (seit 29.10.2026 ohne extra Knopf) startet das Spiel als Vollbild-Overlay, der Haus-Knopf im Spiel (oder die Zurück-Taste) bringt dich zurück.

- **Stunden = Geld, aber nur seit dem 1. Oktober 2026:** Es zählt die Zeit aus dem **Zeittracker** (Notion-Verlauf und im Dashboard erfasste Zeiten, ohne laufende Timer) und die Dauer beendeter **Trainingseinheiten** (eine Einheit höchstens 3 Stunden), jeweils ab dem 1. Oktober 2026. Guthaben = so verdient minus alles, was du im Raum ausgegeben hast. Verkaufen gibt den vollen Preis zurück.
- **Level schalten frei:** Das Level kommt aus dem Level-System (XP, siehe unten). Mit jedem Level werden mehr Möbel, Böden, Wände, Haustiere und Kleidung freigeschaltet (im Spiel "ab Lv N"); die Teile selbst kaufst du dann mit Stunden.
- **Im Spiel:** Möbel kaufen, ziehen, drehen, ins Lager legen; Räume anbauen; Boden und Wände teilweise ändern; eine Figur, die selbstständig durch die Räume läuft, liest, schläft, trainiert, und die du mit Stunden anziehst; Haustiere, die von allein herumlaufen; Figur und Tiere laufen um Möbel herum statt hindurch. Schränke lassen sich öffnen (Klick) und öffnen sich von selbst, wenn du ein Kleinteil darüber hältst: so stellst du Kleinkram (Kategorie "Fürs Regal") direkt in Regale und Schränke. Die Bedienung steht im Spiel (Hinweise unten im Bild).
- **Verteidigung (Kampagne):** Der Schwert-Knopf ("Verteidigen") im Raum öffnet ein zweites Spiel im Querformat: Dein Haus steht links, du verteidigst es mit deiner Figur gegen Monster von rechts. Zuerst wählst du auf der Level-Karte eins von 25 Steinzeit-Leveln und die Schwierigkeit (Leicht, Normal, Schwer): fünf Inseln (Lagerfeuer-Tal, Nebelwald, Aschefeld, Echsensumpf, Säbelzahn-Höhle) mit je vier Leveln und einem Boss, verbunden durch Pfade und Brücken; Knoten antippen wählt das Level, die Karte lässt sich wischen, die Sterne stehen unter den Knoten, das nächste Level öffnet sich mit mindestens einem Stern, noch unbekannte Inseln liegen im Nebel. Elite-Gegner (Krone, goldener Schimmer) haben mehr als das Doppelte an Leben, mehr Schaden und lassen mehr Beute fallen. Keule und Schleuder greifen von allein an, der Steinhagel hat einen Knopf mit Abklingzeit, Antippen schickt die Figur dorthin (am PC A/D und Leertaste). Es kommen Raptorlinge, Wollnashörner, Dilophosaurier (Säure im Bogen, ein Treffer lähmt kurz) und Flugsaurier; viele Level bringen neue Gegner mit besonderer Fähigkeit (Giftraptor vergiftet, Feuerraptor zündet Zaun und Wehren an, Panzernashorn ist gegen Steine und Pfeile gepanzert, Jäger-Raptor springt über den Zaun, Schamane heilt und beschleunigt, Mammut stampft und lähmt), angekündigt mit „NEU: …“ in der ersten Welle; sehr große Wellen heißen „Große Welle“. Alles wird von Level zu Level stärker (Wellen und Gegner wachsen, der Bot-Test hält die Kurve gleichmäßig): ab etwa Level 7 brauchst du bessere Waffen und Upgrades, ab Level 12 Fallen und Rüstung, ab Level 17 Wehren, ab Level 22 die höchsten Stufen; im Reiter „Gegner“ der Ausrüstung stehen alle bekannten Arten mit ihrer Fähigkeit. Jedes fünfte Level ist ein Boss mit drei Phasen. Beute (Fell, Knochen, Feuerstein) und Erfahrung machen deinen Helden stärker (Held-Level, Obergrenze das Doppelte deines Dashboard-Levels); Sterne gibt es nach dem Zustand des Hauses. Der Stand liegt im Spielstand des Raums (Feld `def`) und wandert mit in die Cloud; die Kachel zeigt die Zeile „Verteidigung · Steinzeit (oder Bronzezeit) · Held Lv N“. Jede Insel hat ihre eigene Welt (Lagerfeuer-Tal, Nebelwald, Aschefeld, Echsensumpf, Säbelzahn-Höhle), jedes Level eine andere Tageszeit; das Bild ist breiter als früher und das Haus steht halb am linken Rand, damit mehr Platz zum Spielen bleibt. Dein Held ist kleinköpfiger und dem Raum-Charakter ähnlicher und hat neue Bewegungen (Gehen, Rennen, Sprung nach dem Sieg). Außerhalb des Kampfes steckt der Held seine Waffen sofort weg (am Rücken bzw. Gürtel, die Hände sind frei) und zieht sie, sobald Gegner in der Nähe sind. Die Menüs (Auswahl, Ausrüstung, Pause, Ergebnis) richten ihre Größe nach der Bildhöhe und sind auf dem Handy quer gut lesbar; die Ausrüstung zeigt rechts den Helden mit seinen Plätzen. Mit dem Knopf „Ausrüstung“ kaufst du mit Stunden (gemeinsamer Topf mit dem Raum, Kauf mit Rückfrage) Waffen (Keule, Steinaxt, Speer; Schleuder, Steinbogen, Feuertopf), Rüstung (Fellweste, Knochenpanzer), Kopfschutz (Lederkappe, Knochenhelm) und Fähigkeiten (Steinhagel, Kriegsschrei, Heilfeuer; bis zu drei Plätze je nach Held-Level). Verbessern geht bis +10 mit Material (+8 % Wirkung je Stufe), alles ist am Helden sichtbar. Der Modus „Endlos“ (Schalter oben in der Auswahl) schickt unbegrenzt stärkere Wellen mit einem Boss alle 10 Wellen; dein Rekord (erreichte Welle) wird je Welt gespeichert, Beute und Erfahrung behältst du auch beim Fall des Hauses. Dazu gibt es eine selbst erzeugte Steinzeit-Musik im Kampf (Trommeln, Bordun, Flöte; folgt der Musik-Einstellung des Raums). Haustiere aus deinem Raum (Hund, Katze, Hase, Schildkröte, Ente) nimmst du unter „Ausrüstung → Begleiter“ mit in den Kampf, bis zu drei: Hund und Katze beißen und kratzen, der Hase lässt Monster taumeln, die Ente spuckt aus der Ferne, die Schildkröte flickt den Zaun; sie werden mit dem Held-Level stärker. Besiegte Monster lassen zufällig Beute fallen (Fell, Knochen, Feuerstein), die du durch Drüberlaufen einsammeln musst; sie geht sofort in deinen Vorrat. Im Kampf öffnet der Beutel-Knopf (oben, Taste I) die Ausrüstung bei angehaltenem Kampf: Kaufen mit Stunden, Verbessern mit dem Material, Anlegen wirken sofort. Unter „Haus & Zaun“ machst du Zaun und Haus mit Material stärker (+12 % Leben je Stufe, bis +10). Unter „Fallen“ legst du vor dem Zaun bis zu vier Fallen aus (Grube, Spieße, Feuerfalle; Plätze ab Held-Level 1, 3, 5 und 7), sie laden sich zwischen den Wellen von selbst wieder auf und lassen sich ebenfalls verbessern; alles gilt sofort, auch mitten im Kampf, und bleibt gespeichert. Mit „Bauen“ (Hammer-Knopf im Kampf vor der Welle und in den Pausen, Taste B, oder „Bauen“ im Hauptmenü) verschiebst du den Zaun frei per Ziehen (die Fallen wandern mit) und stellst Wehren auf, vor oder hinter dem Zaun: Steinewerfer, Bogenturm, Schleuderbaum, Speerwerfer und Feuerschale (Reiter „Wehren“, Kauf mit Stunden, Verbessern mit Material). Katapult, Kanone und Laser gehören in spätere Zeitalter und stehen in der Steinzeit nicht zur Wahl (frühere Käufe werden mit Stunden und Material zurückgegeben). Die Plätze für Wehren wachsen mit dem Held-Level (1, dann alle zwei Level bis 6). Gegner greifen Wehren an wie den Zaun, zerstörte Wehren werden nach der Welle kostenlos repariert; Zaunplatz und Aufstellung bleiben im Spielstand. Das Haus passt zum Zeitalter: in der Steinzeit ist es eine Fellhütte aus Stangen und unregelmäßigen Fellflicken mit Seilreifen, Knochentür, Schädel mit Zahnkette, Höhlenmalerei (Mammut, Handabdruck), Trockengestell mit Fell und Steinring (bei Schaden zerreißen die Felle und Pfeile stecken in der Wand). Auch der Zaun ist zeitalterabhängig: in der Steinzeit eine Palisade aus Stämmen mit Seilwicklungen, Schädel, Fellstreifen, Knochen und Steinen am Fuß. Neu in der Steinzeit: Schnapper (Schwarm), Rammbock-Nashorn (nimmt Anlauf), Wühler (gräbt sich unter dem Zaun durch), Steinbomber (lässt Steine fallen) und Frost-Raptor (sein Biss verlangsamt dich); das Mammut hat jetzt Rüssel und Stoßzähne. Die Karte hat Orte an den Knoten (Fluss, Steinkreis, Lager, Knochenthron, Säbelzahn-Schädel) und Meerestiere. Alte Spielstände werden übernommen: die fünf früheren Stufen sind jetzt die fünf Inseln, ihre Level gelten als geschafft. **Bronzezeit (Zeitalter 2, „Lehm und Sonne“, öffnet bei Dashboard-Level 4; die Pfeile ◀ ▶ neben „Zeitalter“ im Hauptmenü wechseln zwischen den Zeitaltern):** 25 Level in fünf Regionen (Nildelta, Lehmziegel-Dorf, Dünenmeer, Oase der Palmen, Pyramiden-Tal) mit eigener Karte (Nil, Palmeninseln, Krokodil, Nilpferd, Segelboot, Pyramiden), eigener Welt je Region, Lehmziegelhaus mit Leiter und Dachterrasse, Lehmmauer mit Pfählen und einer Feuerschale statt Lagerfeuer. Neue Gegner mit Fähigkeiten: Skarabäus (Schwarm), Stier-Golem (zäh, bricht Zäune), Schakal (springt über den Zaun), Skorpion-Schütze (Gift aus der Ferne), Sandwurm (gräbt unter dem Zaun durch), Mumie (ihr Fluch schwächt deinen Helden), Geier (Sturzflug), Staubteufel (wirbelt Geschosse weg), Tonkrieger (Schild), Wüstenpriester (heilt Gegner, ruft Käfer: zuerst ausschalten) und Riesenskorpion; Bosse: Skarabäus-König, Apis-Golem, Skorpion-Königin, Geier-Pharao und Sphinx. Neue Ausrüstung (Material: Leinen, Kupfer, Zinn): Bronzeschwert, Sichelschwert, Streitkolben; Kompositbogen, Wurfspeer, Ölkrug; Leinen- und Schuppenpanzer; Kopftuch, Bronzehelm; die Fähigkeiten Sandsturm und Sonnenschild; die Falle Pechgrube; die Wehren Lehmturm-Bogner, Pechkessel und Sonnenspiegel. Haus, Zaun und Wehren halten in der Bronzezeit 2,8-mal so viel aus, weil die Gegner dort entsprechend mehr Schaden machen; der Bot-Test hält die Kurve gleichmäßig, und auch hier gibt es „Endlos“ mit einem Boss alle 10 Wellen. Weitere Zeitalter folgen (Plan: `PLAN_VERTEIDIGUNG.md` im Spiele-Projekt). Der Kampf selbst ändert deinen Raum nicht; Stunden kosten nur die Käufe.
- **Querformat auf dem Handy:** Das Dashboard selbst ist als installierte Verknüpfung auf Hochformat festgelegt (`orientation` in `manifest.webmanifest`). „Raum öffnen“ stellt das Spiel dagegen sofort quer (Standard), damit du auch den Raum quer einrichten kannst: `room.js` sperrt beim Öffnen die Ausrichtung (`screen.orientation.lock('landscape')`, im Browser-Tab zusammen mit Vollbild) und gibt sie beim Verlassen wieder frei. Der Knopf mit dem Handy-Symbol oben rechts im Spiel wechselt zwischen quer und hochkant und merkt sich die Wahl (Browser-Speicher `dashboard-room-orient`). Klappt die Sperre nicht (z. B. iPhone), erscheint die Auswahl „Oben links / Oben rechts / Hochkant bleiben“: Dann dreht `room.js` das Bild des Spiels selbst (CSS auf dem iframe), du hältst das Handy quer und die Seite wird gemerkt (`dashboard-room-rot`). Der Kampf nutzt dieselbe Ausrichtung; steht der Raum hochkant, fordert er sie für sich an.
- **Speicherung:** In der Cloud (Feld `room` in `sync-data.json`: der ganze Spielstand plus ausgegebene Stunden). Der neuere Stand gewinnt (ganzer Raum); solange noch nichts gespeichert wurde, fehlt das Feld. Gespeichert wird beim Ändern (gebündelt) und beim Verlassen des Spiels. Das Vorschaubild der Kachel liegt nur im Browser. Nur das Dashboard schreibt in die Cloud, das Spiel selbst kennt keinen Token.
- **Technik:** `raumspiel/index.html` ist eine einzelne Datei (Voxel-Modelle als Pixel-Sprites, Licht und Tageszeit, Wegfindung). Sie läuft im iframe und spricht per `postMessage` (nur gleiche Herkunft) mit `room.js`: `hello`, `init` (Stunden, Level, Spielstand), `save`, `economy`, `flush`, `close`. Ohne Dashboard (direkt geöffnet) läuft das Spiel mit Demo-Stunden und Speicherstand im Browser.

## Level-System (XP)

Der Level startete am 09.10.2026 bei 0. Jedes Abhaken gibt Punkte (XP), die automatisch gezählt werden; Level 1 kostet 50 XP, jedes weitere Level
20 % mehr (60, 72, 86, ...). Keine Tageshöchstwerte.

| Was | XP |
|---|---|
| Ziel erreicht (einmal pro Ziel) | so viel wie ein ganzer Levelaufstieg (Meilenstein die Hälfte) |
| Aufgabe erledigt | 12 |
| Tages-To-Do abgehakt | 10 |
| Habit abgehakt (für heute und gestern; ältere Tage geben nichts) | 6 |
| Alle Habits eines Tages erledigt | +10 Bonus |
| Habit erreicht sein Wochenziel (Mo bis So) | +15 Bonus, pro Habit und Woche einmal |
| Erfasste Zeit | 4 pro volle halbe Stunde |
| Notiz vom Handy | 3 |
| After-Upload-Punkt abgehakt (einmal je Video und Punkt) | 3 |
| After-Upload-Liste komplett abgehakt | +15 Bonus |
| Einkaufsartikel abgehakt | 2 |
| Training: neuer Rekord bei einer Übung, also neues All-Time-High (einmal je Übung und Einheit) | 10 |

Beim Training gibt es höchstens 8 solcher Buchungen je Einheit, Ausdauer zählt nicht, beim ersten Mal einer Übung gibt es nichts; dazu wird das Habit "Gym" abgehakt (das gibt die normalen Habit-Punkte).

**Ränge** alle fünf Level: Anfänger (0), Lehrling (5), Geselle (10), Experte (15), Meister (20), Großmeister (25), Veteran (30), Champion (35),
Legende (40), Mythos (50). Der Rang steht im Tooltip der Level-Anzeige (auf sehr breiten Bildschirmen auch daneben) und beim Rangwechsel im Level-up.

**Speicherung und Sync:** In der Cloud (Feld `xp` in `sync-data.json`, Code in `xp.js`). Jede Buchung hat einen festen Schlüssel (z.B. `habit:gym@2026-10-10`) und
zählt genau einmal, egal auf welchem Gerät; die Geräte vereinigen ihre Buchungen. Tage älter als 60 Tage werden zu einer Summe verdichtet. Haken
zurücknehmen und erneut setzen bringt keine neuen Punkte. Ziele, die beim Start des Systems schon erreicht waren, geben keine Punkte (`xp.goals`).
Neustart auf 0: das Feld `xp` in `sync-data.json` löschen; beim nächsten Laden werden die dann erreichten Ziele wieder still als erledigt markiert.

## Pixel-Dschungel (Bild und Easter Eggs)

Die Brain-Karte liegt auf einem großen, animierten Pixelbild (ein Wasserfall-Tal im Dschungel); Begrüßung und Brain-Graph stehen davor, auf kleinen
Platten, damit sie lesbar bleiben. Dazu kommt über To-Do, Habits, Zeittracker und Notizen je ein schmaler Streifen mit einem anderen Ausschnitt. Das Bild
ist komplett per Code gezeichnet (`scenery.js`), es gibt keine Bilddatei. Ein Klick auf das Schild "EASTER EGGS" in der Brain-Karte oder auf einen Streifen
öffnet das ganze Bild mit der Liste der Easter Eggs (ein Tippen auf das Bild selbst tut in der Karte nichts, damit der Brain-Graph bedienbar bleibt).

- **Tageszeit nach Uhr:** Morgen (5 bis 10 Uhr), Tag (10 bis 17), Abend (17 bis 20), Nacht (20 bis 5). Licht und Farben ändern sich; nachts leuchten
  Laterne, Lagerfeuer, Lotus, Tempelzeichen und die Augen von Eule, Fuchs und Katzenstatue.
- **Easter Eggs hängen am Level** (siehe Level-System): Level 0 ist schon ein fertiges Bild, mit jedem Meilenstein kommt eine Kleinigkeit dazu. Die Liste
  zeigt gefundene Eggs mit Fundort; ein Klick darauf (oder auf das Egg im großen Bild) markiert die Stelle. Noch gesperrte stehen als "???" mit ihrem Level da.
- **Neues Egg:** Steigt der Level über ein Egg-Level, erscheint unten ein Hinweis "Neues Easter Egg" (ein Klick öffnet die Liste) und die Fundstelle blinkt
  kurz. Auf einem Gerät, das das Dashboard zum ersten Mal öffnet, kommt kein Hinweis, nur das Bild.

| Level | Easter Egg | Fundort |
|---|---|---|
| 1 | Blauer Morpho-Schmetterling | flattert über dem Blumenbeet und landet ab und zu |
| 2 | Fliegenpilze | neben dem Wegweiser am Brückenanfang |
| 3 | Rotaugenlaubfrosch | auf dem Trittstein im Bach, quakt manchmal |
| 4 | Kolibri | schwebt von Blüte zu Blüte |
| 5 | Schatztruhe | zwischen den Wurzeln des großen Stamms, glitzert |
| 6 | Tukan | auf dem Ast, klappert mit dem Schnabel |
| 7 | Regenbogen | im Nebel über dem Becken am Fuß der Kaskade |
| 8 | Laterne | am Brückenpfosten, leuchtet abends |
| 9 | Fuchs | sitzt im Farn zwischen den Stämmen, blinzelt, die Ohren zucken |
| 10 | Eule | im Baumloch; nachts leuchten ihre Augen |
| 11 | Bricklink-Stein | roter 2x4-Stein auf einem Trittstein |
| 12 | Wegweiser mit Play-Knopf | am Beginn der Brücke |
| 13 | Libelle | patrouilliert über dem Becken und spiegelt sich im Wasser |
| 14 | Zeltlager mit Lagerfeuer | auf der Lichtung; abends brennt das Feuer |
| 15 | Kleiner Drache | fliegt ab und zu durchs Himmelsband und taucht in die Schlucht ein |
| 16 | Leuchtlotus | blüht im Becken und leuchtet nachts |
| 18 | Verborgenes Tempeltor | am Fuß der Felswand, die Zeichen leuchten |
| 22 | Polarlicht | über der Kaskade, am hellsten nachts |
| 26 | Leuchtbaum | rosa Geisterbaum auf der Felsinsel im Becken |
| 30 | Goldener Wächter | Katzenstatue auf dem Stein vor der Kaskade; nachts glühen ihre Augen |

Zum Einordnen, was ein Level an XP kostet (Summe aller Level davor): Level 5 ≈ 370, 10 ≈ 1.300, 16 ≈ 4.400, 18 ≈ 6.400, 22 ≈ 13.600, 26 ≈ 28.400,
30 ≈ 59.100. Die Level der Eggs stehen in `scenery.js` in der Liste `EGGS` (Feld `lv`) und lassen sich dort einzeln ändern.

**Speicherung und Sync:** Das Bild speichert nichts in der Cloud. Es liest nur den Level aus dem XP-Stand (`xp.js` meldet jede Änderung über `onChange`
an `scenery.js`), und der ist auf allen Geräten gleich. Im Browser liegt nur der Merker `dashboard-scn-seen` (bis zu welchem Level die Eggs auf diesem
Gerät schon angezeigt wurden, damit der Hinweis nur einmal erscheint).

**Technik:** `scenery.js` ist in Abschnitte gegliedert (Zeichenwerkzeuge, Szene, Sprites, Easter Eggs, Laufzeit, Oberfläche). Der Aufbau dauert ca. 0,3 Sekunden
und passiert erst nach dem ersten Anzeigen der Seite; danach läuft das Bild mit ca. 6 Bildern pro Sekunde, nur solange es im sichtbaren Bereich ist und der
Tab offen ist. Bei "Bewegung reduzieren" im System zeigt es ein ruhiges Standbild. Auf dem Handy schwenkt das Bild sehr langsam hinter der Karte. Zugeklappt bleibt von der Brain-Karte ein schmales Band mit dem Bild dahinter.

## Pixel-Gäste (Easter Eggs im Dashboard und Skilltree)

255 Figuren und Dinge aus Filmen, Serien und Spielen (Mario, Star Wars, Marvel, Harry Potter, ...) stehen als kleine Pixel-Gäste im Dashboard. Sie kommen mit dem
Level (siehe Level-System): **jedes Level schaltet ein Thema frei**, immer erst die Figuren einer Welt, danach ihre Symbole und Dinge.

- **Skilltree:** Ein Klick (oder Enter) auf die Level-Anzeige oben öffnet ihn. Er zeigt alle 30 Level mit ihrem Thema, die freigeschalteten und die noch gesperrten Gäste
  (gesperrte als Silhouette mit Nummer) und die Easter Eggs des Bildes. Ein Tipp auf einen Gast zeigt Name, Level und Platz; dort gibt es auch "Ins Dashboard setzen",
  "Zeig mir, wo" und "Aus dem Dashboard nehmen". Filter (freigeschaltet, gesperrt, im Dashboard) und Suche nach Nummer, Name oder Thema.
- **Plätze:** Das Layout wird gemessen (Text, Knöpfe, Bilder, Eingaben zählen als belegt), alles andere ist frei. Auf den freien Stellen entstehen so viele Plätze wie möglich
  (am Desktop gut 300): stehend auf den Oberkanten der Karten, in ihren unteren Ecken, in Lücken zwischen Karten und am Seitenrand, dazu bis zu vier Plätze in der Kopfzeile.
  Kein Platz verdeckt Text oder Bedienelemente; die Gäste liegen in einer eigenen Ebene (`#guestLayer`, z-index 4, unter Menüs und Hinweisen) und ändern kein Layout.
  Karten in scrollbaren Behältern (Karussells auf dem Handy) bekommen keine Plätze. Zugeklappte Ausklappfelder zählen nicht als belegt (nur ihre Titelzeile), scrollende Behälter
  (z.B. die Einkaufsliste) ganz, ihre Oberkante ist selbst ein Platz. Innerhalb der Karten stehen Gäste außerdem auf Textzeilen, Knöpfen, Balken und Kacheln, wo darüber Platz frei ist
  (am Desktop gut 500 Plätze). Die Automatik verteilt die Gäste gleichmäßig über die Bereiche. Der Hinweis beim Darüberfahren erscheint nur mit der Maus und verschwindet immer wieder.
- **Automatik:** Neue Gäste ziehen mit dem Levelaufstieg von selbst ein, ein Hinweis nennt das neue Thema. Insgesamt stehen nur so viele, dass das Dashboard ruhig bleibt
  (Seitenhöhe / 200 px, am Desktop ca. 36); ältere, nicht von dir gesetzte Gäste weichen (höchstens 16 pro Aufstieg). Die Automatik setzt nur Gäste, die voll sichtbar sind.
- **Tauschen, setzen, leer lassen:** Klick auf einen Gast öffnet die Auswahl aller freigeschalteten Gäste (Suche, Welt, "nicht im Bild", "neu"); "Leer lassen" lässt den Platz leer.
  **Plätze bearbeiten** (im Skilltree oder in der Auswahl unter "Alle Plätze") zeigt alle Plätze, freie mit einem Plus; ein Klick darauf öffnet die Auswahl. Was du gesetzt oder
  leer gelassen hast, fasst die Automatik nie an. In der Leiste des Bearbeiten-Modus: "Automatik: Aus" lässt nur stehen, was du gesetzt hast, "Zurücksetzen" fängt neu an,
  "Alle leeren" räumt auf (beide fragen zweimal), "Neu mischen" im Skilltree würfelt die Plätze neu.
- **Speicherung:** nichts in der Cloud. Im Browser (pro Gerät) liegen `dashboard-guests-seen`, `dashboard-guests-off` und `dashboard-guests-v2` (Zufallszahl, Besetzung der Plätze,
  was du selbst gesetzt hast). Beim Drucken sind die Gäste ausgeblendet; bei "Bewegung reduzieren" stehen sie still.

| Level | Thema | Gäste |
|---|---|---|
| 1 | DC · Helden | 4 |
| 2 | DC · Symbole | 5 |
| 3 | Breaking Bad · Figuren | 5 |
| 4 | Breaking Bad · Dinge | 6 |
| 5 | Harry Potter · Figuren | 6 |
| 6 | Harry Potter · Zauberzubehör | 6 |
| 7 | Drachenzähmen leicht gemacht | 7 |
| 8 | The Last of Us | 9 |
| 9 | Arcane · Figuren | 5 |
| 10 | Arcane · Waffen & Technik | 7 |
| 11 | The Witcher · Figuren | 6 |
| 12 | The Witcher · Zeichen & Waffen | 10 |
| 13 | Toy Story & Shrek | 11 |
| 14 | Avatar · Figuren | 8 |
| 15 | Avatar · Elemente & Symbole | 7 |
| 16 | Gravity Falls | 12 |
| 17 | Spiele-Klassiker · Figuren | 10 |
| 18 | Spiele-Klassiker · Power-Ups & Items | 11 |
| 19 | Stranger Things | 15 |
| 20 | LEGO & Magic · Figuren | 11 |
| 21 | LEGO & Magic · Steine & Mana | 7 |
| 22 | Jurassic Park | 16 |
| 23 | Sci-Fi-Cartoons · Rick & Morty, Futurama | 10 |
| 24 | Sitcom-Cartoons · Simpsons, Family Guy, South Park | 8 |
| 25 | Star Wars · Rebellen & Droiden | 8 |
| 26 | Star Wars · Imperium & Kopfgeldjäger | 8 |
| 27 | Star Wars · Schiffe & Symbole | 10 |
| 28 | Marvel · Avengers | 11 |
| 29 | Marvel · Guardians, Gegner & Mutanten | 9 |
| 30 | Marvel · Waffen & Steine | 7 |

Jeder Gast hat eine feste Nummer (1 bis 255, im Skilltree unter der Figur). Die Themen sind in `guests-data.js` fest eingebaut (`themes` und das Feld `lv` je Gast); sie lassen sich im
Arbeitsordner (`THEMES` in `build_guests.py`) ändern und neu erzeugen.

**Technik:** `guests.js` (Laufzeit) liest den Level wie `scenery.js` über den `onChange`-Hook von `xp.js` und wartet auf `cloud-ready`. Die Messung (ein 4-px-Raster aller belegten Stellen,
Plätze nach dem Zufallsprinzip ohne Überlappung gepackt) dauert ca. 30 ms und läuft nach Größenänderungen, nach dem Laden der Daten und beim Ein- und Ausklappen; Bewegung nur im sichtbaren
Bereich (ca. 12 Bilder pro Sekunde). Die Gäste sind Pixelbilder aus `guests-data.js` (ca. 320 KB), Zeichenwerkzeuge und Quellen liegen nicht im Repo.

## Einklappbare Fenster

Jedes Fenster (Brain-Karte oben und alle Sektionen von Kalender bis Notizen) hat einen Pfeil-Knopf (seit 29.10.2026 bei allen als kleines Pfeilzeichen am rechten Ende der Titelzeile, siehe "Aufräumen 2"; früher ein Kasten vorn in der Überschrift). Ein Klick
klappt den Inhalt zu und lässt nur die Titelzeile stehen, ein zweiter klappt ihn wieder auf. Standard ist immer ausgeklappt; gemerkt
wird nur, was du eingeklappt hast. Die Liste liegt wie alles andere in der Cloud (Feld `fold` in `sync-data.json`, Code in `fold.js`),
gilt also auf allen Geräten gleich und nicht nur im Browser.

Seit 29.10.2026 ist ein zugeklapptes Fenster eine Karte (Pixelrahmen mit der Farbkante des Bereichs): zu sehen sind nur Pfeil, Symbol und Name.
Umschalter (Habit: Woche/Monat/Jahr), Statuszeilen (Zeittracker, Training, Outfits), Shop-Knopf mit Betrag und die Kennzahl (Ziele: Durchschnitt)
stehen erst im aufgeklappten Fenster. Ein Tipp irgendwo auf die Karte klappt sie auf (nicht bei der Brain-Karte oben); der Pfeil klappt wie vorher
auf und zu. Der Aufbau steht im Block "Einklappbare Fenster" in `styles.css`, der Karten-Klick in `fold.js`.

## Zeittracker

Ersetzt die frühere Zeit-Balance. Der Arbeitszeit-Tracker ist direkt im Dashboard (Code in `timetracker.js`, Pixel-Stil wie
der Rest):

- **Timer** für YouTube und Bricklink mit Start/Stop. Ein laufender Timer liegt in der Cloud, ein Timer vom Handy läuft
  also auch am PC weiter. Ein Timer stoppt automatisch nach 5 Stunden und wird mit genau dieser Dauer gespeichert (auch wenn das Dashboard
  inzwischen zu war: beim nächsten Öffnen wird es nachgeholt). Unter "Läuft" steht die Uhrzeit des Auto-Stopps.
- **Kacheln** Heute / Diese Woche / Dieser Monat mit Anteil YouTube vs. Bricklink.
- **Ausklappfenster:** "Übersicht" (Diagramm) und "Verlauf" sind standardmäßig zugeklappt und sparen Platz. In der Titelzeile steht
  eine Kurzinfo (z.B. "WOCHE 5.10. – 11.10. · 8h 11m", "224 EINTRÄGE · ZULETZT 06.10.").
- **Diagramm** Woche, Monat und Jahr (Heatmap) mit Vor-/Zurück-Pfeilen; Tipp auf einen Tag öffnet das Tages-Detail. In der Jahresansicht steht kurz hinter
  jedem Monatsnamen die Gesamtarbeitszeit des Monats (z. B. "NOV 90,4 H", Stunden mit einer Nachkommastelle; beim Darüberfahren Stunden und Minuten;
  Monate ohne Einträge zeigen nur den Namen).
  Auf dem Handy wechselt Wischen zwischen Woche, Monat und Jahr.
- **Wochenziel** (Ausklappfenster): Stunden-Soll pro Bereich (Standard YouTube 20 h, Bricklink 8 h, mit − und + einstellbar und
  in der Cloud gespeichert), Fortschrittsleiste mit Marke "heute" ("1,7 h unter Plan") und der Verlauf der letzten 9 Wochen mit
  gestrichelter Soll-Linie.
- **Wochenübersicht** (Ausklappfenster in DETAILS, zwischen Wochenziel und Übersicht): die Stunden je Kalenderwoche als Linie mit Fläche, im Stil der
  Abonnenten-Kurve in den Kanal-Karten (Klassen `kc-*` in `styles.css`, Code in `timetracker.js`). Alle Wochen seit dem ersten Eintrag (höchstens 52), die
  laufende Woche gestrichelt mit hohlem Endpunkt, gestrichelte Soll-Linie (Gesamt = YouTube + Bricklink, je Bereich dessen Soll), Monatsmarken; darunter Schnitt,
  beste Woche und wie oft das Soll erreicht wurde. Umschalter Gesamt / YouTube / Bricklink (am Handy GESAMT / YT / BL); beim Darüberfahren oder Antippen steht die
  Woche mit Stunden und Aufteilung ("KW 34 · 17.8.–23.8. · 42,1 h · YT 38,6 · BL 3,4"), mit den Pfeiltasten geht es durch die Wochen. In der Titelzeile steht
  "Ø 25,5 H · 18 WOCHEN". Das Fenster erscheint erst, wenn es mindestens zwei Wochen mit Einträgen gibt.
- **Verlauf** der letzten 100 Einträge, "+ Eintrag" für manuelle Zeiten, × zum Löschen.
- **Gleiche Minute, kein Verlust:** Handeinträge bekommen als Start 12:00. Ein zweiter Eintrag derselben Art am selben Tag (oder ein Timer, der in der
  Minute eines kurzen Fehlstarts läuft) ging früher still verloren, weil Einträge über Art plus Start-Minute erkannt werden. Jetzt rückt der neue weiter
  (ein Handeintrag hinter das Ende des belegenden Eintrags, ein Timer um ganze Minuten); die Dauer bleibt immer gleich. Stoppen zwei Geräte denselben Timer,
  zählt er weiter nur einmal (gleicher Start auf die Millisekunde).

**Daten:** Im Dashboard erfasste Einträge, gelöschte Einträge und laufende Timer liegen nur in der Cloud (Feld `timetracker`
in `sync-data.json`, wie alles andere). Die Historie kommt aus Notion (`data.timeTracker.entries`, vom täglichen Sync).
Das Dashboard zeigt beides zusammen; Einträge, die in beiden vorkommen, zählen nur einmal (Erkennung über Kategorie plus
Start-Minute). Einträge und Löschungen werden bei gleichzeitigen Änderungen auf zwei Geräten immer vereinigt.

**Abgleich mit Notion:** Der Workflow `sync-all.yml` schreibt in seinem ersten Schritt (`scripts/push-timetracker.mjs`) neue
Dashboard-Einträge als Seiten in die Notion-Datenbank "Zeittracker" und verschiebt gelöschte in den Notion-Papierkorb;
danach liest der normale Sync alles wieder ein. Das passiert täglich um 08:00 Uhr oder sofort über den Sync-Knopf oben.
Der Workflow läuft nie zweimal gleichzeitig (`concurrency: sync-all`): zwei gleichzeitige Läufe sahen einen neuen Eintrag in Notion noch nicht und legten ihn beide an (so
entstand eine Dublette). In der Cloud-Datei bleiben nur Einträge, die noch nicht länger als 14 Tage in Notion stehen (sonst wuchs die Liste ewig).
Bis dahin steht oben rechts im Tracker "N OFFEN" (Einträge, die noch auf Notion warten). Voraussetzung: Die
Notion-Integration hat Schreibrechte (siehe "Einrichtung", Notion). Der alte Notion-Tracker (Artifact) funktioniert
weiter; seine Einträge erscheinen nach dem nächsten Sync im Dashboard.

## Handy-Notiz (Cloud-Inbox)

Am Handy (und überall mit Touch) schwebt unten rechts ein **+**-Knopf. Er öffnet ein Eingabefenster mit Kategorien (die Themen-Ordner deines
Vaults, Standard "Ideen"). Die Notiz geht nur in die Cloud (Feld `inbox` in `sync-data.json`) und erscheint in der Sektion "Notizen" unter
"VOM HANDY". Am PC übernimmt `scripts/sync-brainmap.ps1` (täglicher Task "Dashboard Brain-Map Sync") neue Inbox-Notizen vor dem Vault-Scan
in die jeweilige `Notizen.md` im richtigen Ordner (gleiches Format wie die Schnelle Notiz). Bereits übernommene Notizen merkt sich
`scripts/inbox-imported.json` (nur lokal, nicht im Repo). Sobald eine Notiz in `data.notes` auftaucht, zeigt die Liste "✓ IN OBSIDIAN" und
räumt sie nach 3 Tagen von selbst auf; mit × lässt sich jede Notiz auch sofort entfernen. Am PC mit Chrome/Edge funktioniert weiter die
direkte "Schnelle Notiz" über den Brain-Kern.

## Einkaufsliste

Eigene Sektion zwischen "Zeittracker" und "Notizen" im Retro-Pixel-Stil (Code in `shopping.js`,
eingebunden von `script.js`). Alles in einer kompakten Karte, vier Reiter klappen je ein Feld auf:

- **Liste:** Artikel eintippen (Enter oder +). Mengen wie "2x Milch" werden erkannt, und die Liste
  sortiert automatisch nach Supermarkt-Gängen (Obst & Gemüse, Milch & Kühlregal, Vorrat und so weiter,
  jeder Gang einklappbar). Die Gang-Zuordnung läuft über Stichwörter. Ein Tipp auf das Schriftrollen-Symbol
  einer Zeile ändert den Gang, und die Wahl wird für diesen Artikel gemerkt. Abhaken streicht kurz durch und
  schiebt den Artikel ins Inventar.
- **Inventar:** alles, was du schon gekauft hast (nach Häufigkeit sortiert, mit Anzahl und letztem Preis).
  Antippen legt den Artikel zurück auf die Liste, das × vergisst ihn.
- **Vorrat:** pro Artikel eine Leiste, berechnet aus den Abständen deiner bisherigen Käufe. Ist sie leer
  (blinkt "LEER!"), ist der Artikel vermutlich fällig. Dafür muss ein Artikel mindestens zweimal gekauft worden sein.
- **Rezepte:** Gerichte mit Zutaten. CRAFT legt alle Zutaten auf die Liste, Vorhandenes wird nicht doppelt
  eingetragen. Neue Rezepte entstehen über Name + Zutaten (mit Komma getrennt) oder aus der aktuellen Liste.

**Symbole:** Jeder Gang hat ein Symbol, dazu gibt es 100 eigene Artikel-Symbole (Banane, Nudeln, Cola, Proteinpulver, Skyr,
Süßkartoffel, Thunfisch, Zahnbürste und so weiter), die über Stichwörter hunderte Artikelnamen abdecken. Das erste passende Wort im Namen bestimmt das Symbol, sonst zeigt der Artikel das Symbol seines Gangs.
Der aufklappbare "Symbol-Katalog" unter der Karte zeigt alle.

**Preise:** Beim Eintippen kann ein Preis mitgegeben werden ("Butter 2,39"), oder der Preis-Button in der
Zeile wird angetippt. Der zuletzt bekannte Preis pro Artikel wird gemerkt und bleibt **dauerhaft** gespeichert: Es gibt keine Funktion, die
einen Preis löscht, und beim Abgleich mit der Cloud werden Preise (und gemerkte Gänge) immer vereinigt, auch wenn
ein anderes Gerät einen neueren Stand ohne sie schreibt. Die Münze oben rechts zeigt den
geschätzten Preis der offenen Liste ("+2?" heißt: zwei Artikel ohne Preis). Alle Beträge werden auf volle
Euro aufgerundet angezeigt. Der **Shop-Modus** blendet Eingabe und Reiter aus und macht die Zeilen groß.

**Speicherung:** wie alles andere nur in der Cloud, als Feld `shopping` in `sync-data.json` (Liste, Verlauf mit
den letzten 12 Kaufzeitpunkten je Artikel, Preise, gemerkte Gänge, Rezepte), also auf allen Geräten gleich.
Es gelten dieselben Regeln wie bei den Aufgaben (siehe "Cloud-only" unten): neuester Zeitstempel gewinnt, ein
leerer Stand überschreibt nie einen gefüllten. Die Einkaufsliste wird als Ganzes synchronisiert, parallele
Änderungen auf zwei Geräten innerhalb weniger Sekunden können sich also gegenseitig überschreiben.

## Training

Eigener Bereich ganz unten, direkt über den Notizen (Code in `training.js`, Menüpunkt "Training"). Oben steht immer die Karte **Als nächstes**: der nächste Trainingstag
deines Plans mit den Symbolen seiner Übungen und den Knöpfen START und FREIES TRAINING (läuft schon eins, steht dort "Training läuft" und WEITER). Darunter zwei Reiter:

- **Verlauf** (beim Öffnen sichtbar): Wochenleiste (grün = trainiert, rot = verpasster Trainingstag, grau = Ruhetag), Übersicht mit Einheiten, Stunden und Serie für
  Woche, Monat, Jahr oder gesamt, dazu kleine Kacheln: Muskelverteilung, Rekorde, Kraft pro Übung (mit geschätztem Maximum nach Epley), Kalender, Jahresübersicht,
  Sätze je Woche und die letzten Einheiten. Ein Tipp auf eine Kachel öffnet die Einzelheiten in einem Fenster, Einheiten lassen sich dort ansehen und löschen. Export als JSON.
- **Plan:** mehrere Pläne mit Wechsler, je Plan beliebig viele Trainingstage (Name, Fokus, Farbe, Übungen mit Sätzen, Wiederholungen und Gewicht, gleich für alle Sätze oder je
  Satz, Notiz). Der Katalog hat 244 Übungen in 8 Muskelgruppen (Suche, Filter nach Gruppe und Gerät, eigene Übungen), dazu vier Vorlagen, Ruhetage (Standard Samstag und
  Sonntag) und Einstellungen (Pausenzeit, Ton, Vibration, Schrittweite, Plan automatisch nachziehen). Am Anfang sind Pläne und Verlauf leer, nur der Katalog ist da.

**Workout-Modus** (Vollbild): die Übungen als Liste mit Haken je Satz, oder die Ansicht **Live** mit einem Satz groß. Daneben steht "Zuletzt" (die Sätze der letzten Einheit)
und das Ziel. Nach jedem Haken läuft ein Pause-Timer (mit Ton und Vibration, abschaltbar); dazu Notiz je Übung, Satz oder Übung dazu, umsortieren, ersetzen und minimieren
(die Leiste unten bringt zurück). Das Display bleibt an (Wake Lock, wo der Browser es erlaubt). Ein laufendes Training überlebt Neuladen und die Zurück-Taste.

**Regeln:**
- Ziel = gleiches Gewicht wie der beste Satz der letzten Einheit, eine Wiederholung mehr. Ein Satz ist besser, wenn er mehr Gewicht hat, bei gleichem Gewicht mehr Wiederholungen.
- **Rekord** = neues All-Time-High über alle bisherigen Einheiten: mehr Gewicht als je, oder beim Höchstgewicht mehr Wiederholungen als je. Der Vergleich nur mit dem letzten Mal zählt nicht
  (die frühere "Steigerung" gibt es seit 16.12. nicht mehr). Haltübungen zählen Sekunden, Ausdauer (km und Minuten) zählt nicht.
- Eine Einheit zählt am Tag des Starts. Rot wird erst ab dem Tag der ersten Einheit angezeigt; Ruhetage sind neutral. Serie = Trainingstage in Folge, Ruhetage überspringt sie.
- Nach dem Training werden die Werte des Plans auf die geschafften Sätze gesetzt (abschaltbar; die Zahl der Sätze schrumpft dabei nie). Startwerte im Workout: die des Plans,
  wenn er nach der letzten Einheit geändert wurde, sonst die der letzten Einheit.

**XP und Habit:** Beim Beenden gibt ein neuer Rekord 10 XP (siehe Level-System), und das Habit "Gym" (`gym`) wird für den Tag der Einheit abgehakt.
Die Abschlussansicht zeigt die Level-Leiste und bei einem Aufstieg "Level up". Jede Buchung hat einen festen Schlüssel (`train:pr:<Einheit>:<Übung>`) und zählt nur einmal.
Ist die Cloud noch nicht geladen (z.B. im Studio ohne Netz), werden XP und Habit im Browser vorgemerkt (`dashboard-training-pend`) und beim nächsten Laden eingelöst.

**Speicherung (bewusste Ausnahme von "Cloud-only", siehe unten):** Die Daten liegen in `training-data.json` im Repo (`plans`, `rest`, `settings`, `custom`, `sessions`, `del`).
Am Gerät bleibt zusätzlich eine lokale Kopie (`dashboard-training-cache`), das laufende Workout als Entwurf (`dashboard-training-draft`) und die vorgemerkten Belohnungen
(`dashboard-training-pend`), damit das Handy im Studio auch ohne Netz weiter bedienbar bleibt; die Sperre der Seite beim Laden (`body[data-cloud]`) gilt für diesen Bereich nicht.
Änderungen werden nach ca. 0,7 Sekunden gepusht; es wird nie geschrieben, bevor der Cloud-Stand gelesen wurde. Ohne Netz steht "Lokal gesichert · warte auf Netz", beim
nächsten Netz und alle 60 Sekunden gibt es einen neuen Versuch. Bei einem Konflikt (zweites Gerät) wird neu gelesen, vereinigt und wiederholt: Pläne nach Zeitstempel (ein leerer
Plan ersetzt nie einen gefüllten), Einheiten und eigene Übungen als Liste mit Lösch-Markern. Der **Sync**-Button liest und sichert das Training mit. Wie alle Daten im Repo sind auch
diese öffentlich lesbar.

**Technik:** `training.js` (ca. 165 KB) wird aus den Quellen im Arbeitsordner (`training/`) gebaut. Die 16 × 16 Pixel großen Symbole (20 für Übungen und Geräte, 8 für Muskelgruppen)
sind per Code gezeichnet (Umriss, drei Töne je Material) und ordnen jede der 244 Übungen automatisch zu. Pixel-Gäste stehen auch hier auf freien Stellen (Oberkanten der Karten, Lücken,
Seitenränder); Fenster und Vollbild liegen über ihnen.

## Outfits (Kleiderschrank)

Eigener Bereich ganz unten, direkt über den Notizen (Code in `outfit-core.js`, `outfit-photo.js`, `outfit-collage.js`, `outfit-inspo.js`, `outfit-gen.js`, `outfit-genui.js`, `outfit-ui.js`, Stil in `outfit.css`, Menüpunkt "Outfits"). Das Vorbild ist die App Fits; gebaut
wird in Etappen. **Etappe 1 ist der Schrank:**

- **Teil hinzufügen** (Knopf **+ TEIL**): Kamera (ein Foto) oder Galerie (mehrere Fotos auf einmal). Die Fotos laufen nacheinander durch eine Warteschlange (sie bleibt auch nach einem
  Neuladen erhalten): verkleinern, **Hintergrund entfernen** (läuft im Browser, Standard seit 06.11.2026 mit **RMBG-1.4**, siehe „Freistell-Modell“ unten; beim allerersten Mal lädt der Browser einmalig das Modell, danach liegt es im Browser-Zwischenspeicher), **aufräumen** (siehe unten), auf das Teil zuschneiden, Hauptfarben bestimmen, optional **KI-Vorausfüllen**. Jedes neue Teil erscheint gelb als **PRÜFEN**,
  bis du es mit **PASST SO** bestätigst. *Seit 29.10.2026:* das Freistellen läuft in einem eigenen Hintergrund-Thread (Web Worker aus einem Blob, lädt die Bibliothek per `import()`), die Seite
  bleibt dabei bedienbar (am PC gemessen: längste Blockade 0,07 s statt 22 s im Hauptthread; ein Foto braucht dort etwa eine halbe Minute, weil GitHub Pages kein Mehrfach-Threading erlaubt). Geht der Worker
  nicht (alter Browser), nimmt `outfit-photo.js` automatisch den Hauptthread wie früher (`Outfit.photo.cutThread` zeigt `worker` oder `main`). Die Fortschrittsanzeige zeichnet höchstens etwa 8 mal pro Sekunde.
- **Freisteller aufräumen (seit 06.11.2026, `Outfit.photo.cleanup` in `outfit-photo.js`):** Die Modelle nehmen oft mehr mit als das Teil: blasse Reste anderer Gegenstände, ein Schwert an der Wand, die eigenen Knie, dazu
  Farbe vom alten Hintergrund am Rand. Nach dem Freistellen bleibt darum nur das **Hauptteil**: Die deckende Maske (ab 50 %) wird so weit abgetragen (Schritte nach Bildgröße, bei dünnen Teilen weniger), dass Gegenstände,
  die sich nur berühren, getrennt sind; jeder Kern zählt nach Größe und Nähe zur Bildmitte (Größe mal 0,6 bis 1,0). Der beste Kern gewinnt, weitere bleiben nur, wenn sie wie ein Paar aussehen (ähnliche Farbe, Lab-Abstand unter 22,
  und Größe zwischen einem Viertel und dem Vierfachen, z. B. zwei Schuhe). Alles andere fällt weg, auch dünne Dinge und Punkte; jeder Maskenpixel gehört zum nächsten Kern, so bleiben Fransen und Träger am Hauptteil. Dann werden
  kleine eingeschlossene Löcher (bis 0,4 % der Fläche) gefüllt, das Innere wird ganz deckend (mit den eigenen Farben), der weiche Rand (3 Pixel) bleibt und bekommt seine Farben aus dem Inneren (kein heller Saum). Ist das Ergebnis
  offensichtlich falsch (kaum sicher deckende Fläche, wie beim weißen Hoodie mit ISNet, oder mehr als 60 % der Deckkraft würden wegfallen), bleibt das Foto **unverändert** und die FERTIG-Meldung sagt „unsicher freigestellt“.
  Rechenzeit etwa 0,1 bis 0,3 s je Foto. Unter Einstellungen → FREISTELLEN wendet **ALLE TEILE AUFRÄUMEN** das auf vorhandene Teile an, aber nur wenn mindestens 0,5 % der sichtbaren Pixel wegfallen (sonst bleibt die Datei
  unverändert, kein erneutes Komprimieren), und passt dabei auch die lokale Freistellung für Nachbessern an. Im Teil schneidet **NEU FREISTELLEN** das Teil aus dem Originalfoto, das auf diesem Gerät liegt, mit dem aktuellen
  Modell neu aus (ohne Original kommt ein Hinweis).
- **Freistell-Modell (seit 06.11.2026):** Standard ist **RMBG-1.4** (BRIA; ONNX quantisiert, ca. 44 MB von Hugging Face, `onnxruntime-web` 1.20.1 von der jsDelivr-CDN, im eigenen Web Worker; einmal geladen und im Browser-Speicher
  `outfit-rmbg-1` abgelegt, beim ersten Mal also ca. 55 MB). Am Eingang wird die Farbsättigung auf das 1,8-fache angehoben (hilft bei wenig Farbunterschied, z. B. olivgrün auf grauem Tisch; stärkere Werte holen Fremdes mit),
  das Ergebnis liegt auf dem unveränderten Foto. Auf echten Fotos (Steintisch, Schwert an der Wand, Beine im Bild) fand das bisherige ISNet (imgly, `isnet_quint8` und `isnet_fp16`) bei 3 von 4 Teilen fast nichts, RMBG alle vier.
  Einstellungen → FREISTELLEN → **MODELL**: „RMBG, am besten“, „ISNet besser“ (`isnet_fp16`, ca. 80 MB) oder „ISNet schnell“ (`isnet_quint8`, ca. 40 MB). Geht RMBG nicht (kein Worker, kein Netz, zu wenig Speicher), nimmt die App
  automatisch ISNet besser und meldet es. Am PC dauert ein Foto etwa 20 bis 40 s (WebAssembly, ein Faden; Arbeitsspeicher etwa 0,3 bis 0,6 GB zusätzlich). Die Einstellung heißt `cutEngine` (rmbg, better, fast); die frühere `cutModel` wird nicht mehr gelesen, weil sie aus der Zeit ohne RMBG im Speicher stehen konnte (das Fenster speicherte beim Ändern von Modus oder Grafikchip alle drei Werte mit) und ISNet festgehalten hätte. Die FERTIG-Meldung nennt das benutzte Modell, beim Ersatz auch den Grund („RMBG ging nicht: …“). **Lizenz:** RMBG-1.4 ist nur für nicht-kommerzielle Nutzung freigegeben
  (https://bria.ai/bria-huggingface-model-license-agreement/); das Modell liegt nicht in diesem Repo, der Browser lädt es.
- **Angaben je Teil:** Bezeichnung, Kategorie, bis zu drei Farben, Marke, Größe, Material, Preis, Kaufdatum, Wärme (1 bis 5), Formalität (1 bis 5), Anlässe, Notiz, Lieblingsteil und
  Wäschestatus (sauber oder schmutzig; schmutzige Teile nimmt der spätere Generator nie). Von der KI vorausgefüllte Felder tragen ein kleines **KI**.
- **Nachbessern:** Radieren und Zurückholen mit Finger oder Maus (Pinselgröße, Vergrößerung 1× bis 3×, Rückgängig, andere Hintergründe zur Kontrolle). Das Original bleibt dafür **auf dem Gerät**,
  auf dem du das Foto aufgenommen hast; auf einem anderen Gerät kann man nur radieren. **Neues Foto** ersetzt das Bild eines Teils und behält alle Angaben.
- **Schrank:** Raster mit Vorschaubildern (laden erst beim Hinscrollen), Suche (Marke, Farbe, Notiz …), Filter nach Kategorie, Favoriten, Schmutzig und Prüfen, Sortierung (neueste, Kategorie,
  Farbe, meist oder wenigst getragen, Preis). **Kategorien** und **Anlässe** legst du in den Einstellungen selbst an, benennst sie um oder löschst nicht benötigte (nur leere Kategorien).
  Jede Kategorie hat einen Platz (Oberteil, Pullover/Layer, Jacke/Mantel, Hose/Rock, Schuhe, Accessoire, Kleid/Overall), den der Generator braucht.
  *Seit 04.11.2026 ist der Schrank kein Reiter mehr:* er klappt im Fenster auf und zu (Knopf **SCHRANK n** in der Leiste, `aria-expanded`; **ZUKLAPPEN** unten im Feld), zu ist der Standard, der Zustand wird nicht gemerkt.
  **+ TEIL** steht im aufgeklappten Feld; die Foto-Warteschlange und ihre Hinweise stehen weiter oben im Fenster.
- **Einstellungen (Zahnrad, seit 29.10.2026 aufgeräumt):** oben zwei Statuszeilen **SPEICHER** (Besitzer/Repo, Stand, **JETZT ABGLEICHEN**) und **KI-ERKENNUNG** (Status, **TESTEN**); die Eingabefelder
  (Besitzer, Repo, Abgleich ein/aus, Worker-Adresse, Geheimes Wort) stecken hinter **ÄNDERN**. Darunter zum Aufklappen **FREISTELLEN** (Modus, Modell RMBG oder ISNet, Grafikchip für ISNet, ALLE TEILE AUFRÄUMEN; speichert sofort beim Ändern),
  **KATEGORIEN · n**, **ANLÄSSE · n** (merken sich beim Hinzufügen/Löschen, ob sie offen sind) und **LISTE ALS DATEI SICHERN**. Die früheren Erklärtexte und die zwei Einrichtungs-Anleitungen
  stehen jetzt nur noch hier im README und im Kopf von `worker/outfit-worker.js`.
- **Reiter OUTFITS / GENERATOR und Collage (Etappe 2, seit 29.10.2026, `outfit-collage.js`):** Im Reiter OUTFITS liegen die gespeicherten Outfits als kleine Collagen (Name, Anlass, Zahl der Teile,
  Herz bei Lieblingsoutfits); der Knopf **+ OUTFIT** öffnet den Collage-Editor (Vollbild, Fläche im Format 4:5). Unten die Teile-Leiste (Knopf **SCHRANK n**, *seit 04.11.2026 zu als Standard*, bei einem neuen leeren Outfit
  offen; Filter nach Platz am Körper): ein Teil antippen legt es auf die Fläche, ein bereits benutztes antippen wählt es aus. Ein gewähltes Teil bekommt einen gestrichelten Rahmen: mit dem Finger ziehen, **Ecke** unten rechts = Größe, **Punkt** oben = drehen (rastet bei 0°/90° ein),
  mit zwei Fingern Größe und Drehung zugleich; die Leiste darunter hat nach vorn, nach hinten, drehen, spiegeln, kleiner, größer und entfernen. Ohne Auswahl zeigt dieselbe Leiste die sechs Hintergrundfarben und
  **ORDNEN** (legt Oberteile oben nebeneinander in der Reihenfolge Base, Mid, Outer, die Hose in die Mitte, Schuhe unten und Kleinteile in die Ecken). Hinter **⋯** stecken Anlässe, Lieblingsoutfit,
  **ALS BILD** (1080 × 1350 PNG, am Handy über das Teilen-Menü, sonst Download) und Löschen (zweimal tippen). Am PC gehen auch Pfeiltasten (Umschalt = 5 %), Entf, Esc und das Mausrad (Umschalt = drehen).
  Die Zurück-Taste des Handys schließt den Editor; sind Änderungen nicht gespeichert, fragt er durch zweimaliges Zurück. Teile, die es im Schrank nicht mehr gibt, fallen aus dem Outfit heraus.
- **Nach Foto nachbauen (`outfit-inspo.js`, Worker-Endpunkt `/inspo`):** **+ OUTFIT → NACH FOTO**, ein Foto eines Outfits wählen (getragen oder flach ausgelegt; es geht nur kurz an die KI und wird nicht gespeichert). Die KI zerlegt es
  in einzelne Teile (Kategorie, Beschreibung, Hauptfarben, Schicht). Die App sucht für jedes Teil das passendste aus deinem Schrank: gleiche Kategorie zählt am meisten, dann Farbabstand (Lab), Wörter der Beschreibung
  (z. B. kariert, Denim), Schicht und Formalität; schmutzige Teile werden leicht abgewertet, ein Teil kommt nur einmal vor. **GENAU** (ab 0,78) und **ÄHNLICH** (ab 0,5); darunter gilt das Teil als fehlend und bleibt als
  gestrichelter Platzhalter. **TAUSCHEN** und **WÄHLEN** zeigen alle Teile derselben Gruppe (Oberteile und Pullover, Jacken, Hosen, Schuhe, Accessoires), nach Passung sortiert. **ALS COLLAGE ÖFFNEN** legt das Ergebnis
  ungespeichert im Editor ab (einen Platzhalter ersetzt du, indem du ihn antippst und dann ein Teil im Streifen), **SPEICHERN** legt es direkt ab (Name „Nach Foto TT.MM.“, im Outfit steht `inspo` mit den erkannten Teilen).
  Voraussetzung: KI-Erkennung eingerichtet **und der Worker auf dem neuen Stand** (`worker/outfit-worker.js` neu in Cloudflare einfügen); die Einstellungen melden beim Testen „Nach Foto geht erst nach einem Worker-Update“.
- **Generator (seit 04.11.2026; `outfit-gen.js` rechnet, `outfit-genui.js` zeigt):** Reiter **GENERATOR**: **Anlass** wählen (die Anlässe aus den Einstellungen), **Wetter** (**AUTO** oder von Hand KALT bis HEISS) und optional ein
  **Startteil**; sofort kommen bis zu 4 Vorschläge aus dem Schrank. Unter jedem steht das stärkste Farbpaar, ob es Ton in Ton oder Kontrast ist und in wie vielen der drei Farbvorlagen es steht. Antippen öffnet den Vorschlag im
  Collage-Editor, **SPEICHERN** legt ihn direkt unter OUTFITS ab (Name „Anlass · Wetter“, bei Doppelten mit Nummer), **NEU MISCHEN** zeigt andere (nichts doppelt; wird es knapp, kommt ein Hinweis und es geht von vorn los). Ist ein Teil
  sehr hell, bekommt die Karte den grauen statt des Papier-Hintergrunds. Bei strengen Anlässen mit wenig Auswahl zeigt er weniger Vorschläge und sagt es („Mehr passende Kombinationen gibt es für Formell mit deinem Schrank nicht“).
  **Die Rechnung** (kein Zufall; nur bei Gleichstand wird ein wenig gewürfelt): Stapel aus **Base, Mid, Outer mit höchstens einem Teil je Schicht** (ein einzeln getragenes Hemd zählt als Mid; Hemd + Pullover, beide Mid, gibt es nicht;
  nie zwei dicke Strickteile), dazu Hose (oder Kleid), Schuhe und ein Kleinteil (nicht immer). Bewertet wird die **Farbe** (Farbfamilien aus den drei Vorlagen: „84 Kombinationen, komplementär und tonal“, „A Pair & A Spare, tonal und Kontrast“
  und „Männer-Kombis“; ein Paar in n von 3 Vorlagen zählt 0,55 + 0,15 · n; dieselbe Familie zählt 0,72 bei Neutralen und 0,5 bei Farben; zwei Neutrale ohne Eintrag 0,5, alles andere ohne Eintrag 0,15; mehr als ein Farbtupfer oder mehr als ein Muster gibt Abzug), der **Stil** (Abstand der Formalität der sichtbaren Teile; ein verdecktes
  Basisteil zählt nicht), der **Anlass** (Markierung 25 %, Nähe zur Ziel-Formalität 75 %; bei Formell, Arbeit und Date strenger, zu legere Teile werden stark abgewertet, ein Vorschlag unter der Mindestpassung kommt nicht), das **Wetter** (Wärmewert der
  Schichten und der Hose gegen die Stufe) und die **Abwechslung** (Lieblinge etwas bevorzugt, gerade gezeigte Teile abgewertet). Teile ohne Sinn bei dem Wetter scheiden aus: Shorts und Sandalen nur warm/heiß, Schal und Handschuhe nur kalt/kühl,
  kein Mantel bei Wärme, keine Jacke bei Hitze (außer Regenjacke), keine Stiefel bei Hitze. Ein selbst gewähltes Startteil ist immer erlaubt (ein Kleinteil als Startteil trägt jeder Vorschlag). Schmutzige Teile nimmt er nie. Geprüft mit
  1651 Zufallsläufen (alle Anlässe und Stufen, jedes Teil als Startteil): 0 Verstöße gegen diese Regeln (vor der Schicht-Regel 302 von 1672 mit zwei Teilen in einer Schicht).
- **Wetter im Generator:** Open-Meteo (frei, ohne Schlüssel, `api.open-meteo.com`), Ort **fest Berlin** (`CITY` oben in `outfit-genui.js`, dort ändern). Gerechnet wird mit der **gefühlten Temperatur** tagsüber (8 bis 20 Uhr, ab 20 Uhr für
  morgen): bis 5° KALT, 6 bis 12° KÜHL, 13 bis 19° MILD, 20 bis 26° WARM, ab 27° HEISS. Regen (Wahrscheinlichkeit ab 50 % oder mindestens 1 mm) steht dabei und bevorzugt eine Jacke, eine Regenjacke am meisten. Der Stand wird 30 Minuten im Browser
  gemerkt (`localStorage` `dashboard-outfit-weather`); geht das Netz nicht, springt ein Stand bis 12 Stunden alt ein („Stand HH:MM“), sonst gilt die zuletzt von Hand gewählte Stufe. Ein Tipp auf **AUTO** holt das Wetter neu; ein Tipp auf KALT bis HEISS
  schaltet auf Handwahl. Gemerkt werden Anlass, Handstufe und Modus in `dashboard-outfit-settings` (`genOcc`, `genTemp`, `genWMode`). Das Wetter geht nur als Koordinaten von Berlin an Open-Meteo, nichts aus deinen Daten.

**Wo die Daten liegen:** Dieses Dashboard-Repo ist öffentlich, deshalb liegen Fotos und Liste in einem **privaten** Repo (Standard `<Besitzer>/outfit-daten`, in den Einstellungen änderbar). Verwendet wird der
gleiche Token wie im Rest des Dashboards (`dashboard-gh-token`); er braucht dort **Contents: Read and write**. Im Daten-Repo: `items.json` (alle Teile, Kategorien, Anlässe), `outfits.json` (Collagen, eigene Datei mit eigenem Abgleich), `photos/<id>.webp`
(freigestelltes Foto, höchstens 720 px) und `thumbs/<id>.webp` (Vorschau, 256 px). Pro Teil gewinnt der neuere Zeitstempel, gelöschte Teile bleiben 120 Tage als Löschmarke stehen, mehrere Geräte
werden vereinigt. Schreibzugriffe laufen durch die gemeinsame Warteschlange des Dashboards (ein Zugriff nach dem anderen, mit Abstand). Die Statusanzeige in der Titelzeile zeigt **NUR AUF DIESEM GERÄT**,
**GLEICHE AB**, **n TEILE · GESICHERT**, **NOCH n ZU SICHERN** oder **NICHT GESICHERT**. Die Einstellungen prüfen auf Wunsch, dass das Repo existiert, privat ist und der Token schreiben darf; ein
öffentliches Repo wird abgelehnt.

*Bewusste Ausnahme von "Cloud-only":* Fotos brauchen eine lokale Kopie. Im Browser liegen die IndexedDB `dashboard-outfit` (Teile, Fotos, Vorschauen, Warteschlange, Originale zum Nachbessern) und
`localStorage` `dashboard-outfit-settings` (Repo-Name, KI-Adresse und -Wort, Freistell-Einstellungen; gilt nur für dieses Gerät). Ohne Token oder Repo arbeitet der Bereich rein lokal und sagt das oben an.

**Einrichtung (einmalig):** 1) auf github.com ein neues Repository `outfit-daten` anlegen, **Private**, mit README. 2) Das bestehende Token unter *Settings → Developer settings → Fine-grained tokens* bearbeiten und
das neue Repo zusätzlich auswählen. 3) Ist auf dem Gerät noch kein Token gespeichert, einmal oben auf **Sync** tippen (das Dashboard fragt danach). 4) In den Einstellungen des Bereichs **VERBINDUNG PRÜFEN** tippen.

**KI-Erkennung (optional, seit 29.10.2026 auch kostenlos):** `worker/outfit-worker.js` kommt in einen Cloudflare-Worker (Anleitung im Kopf der Datei). Standard ist die **Cloudflare-KI (Workers AI)** im eigenen
Konto: Bindung `AI`, kein Schlüssel, Gratis-Kontingent 10.000 Neurons pro Tag (geschätzt gut 200 Fotos); Modell Mistral Small 3.1 (Standard), bei einem Fehler Llama 4 Scout, mit einem echten Foto getestet (Pullover: Kategorie,
Material Strick, Schicht Mid, Wärme 4 richtig). Wer lieber Claude will: Secret `ANTHROPIC_API_KEY` (Schlüssel von console.anthropic.com, getrennt vom Claude-Abo, mit Guthaben), dann nimmt der Worker Claude. Dazu immer `APP_SECRET` als Secret; das Dashboard bekommt Adresse und "Geheimes Wort" in den Einstellungen. Gesendet wird nur das freigestellte Teil (höchstens 640 px, JPEG, auf hellem Grund), nie das ganze
Foto. Der Worker (Endpunkte `/ping`, `/analyze` und `/inspo`) fragt Claude per Werkzeugaufruf nach Kategorie, Farben, Marke (nur wenn lesbar), Material (nur wenn erkennbar), Wärme, Formalität und Anlässen; Kosten grob
unter 1 Cent pro Foto (Schätzung). Ohne Eintrag wird nichts gesendet, dann gelten deine Eingaben. Die **Farben** kommen immer aus der Messung am Foto (genauer als die KI); die KI füllt Kategorie, Schicht, Bezeichnung,
Marke, Material, Wärme, Formalität und Anlässe vor. Antwortet die KI nicht (zum Beispiel "Worker nicht fertig eingerichtet", wenn im Cloudflare-Worker das Secret `APP_SECRET` noch fehlt, oder "Geheimes Wort stimmt nicht"),
steht der Grund dauerhaft im grünen FERTIG-Balken (nicht nur als kurzer Hinweis), und die Teile bleiben zum Ausfüllen von Hand.

*Outfit-Daten:* `outfits.json` = `{ v: 1, outfits: [{ id, upd, name, bg, items: [{ id | ghost, x, y, w, r, z, fx }], occ, fav, note, added, inspo? }] }`; `x`/`y` = Mitte, `w` = Breite, alles in Prozent der Fläche, `r` = Grad,
`z` = Reihenfolge, `fx` = -1 gespiegelt; ein Eintrag mit `ghost` statt `id` ist ein Platzhalter für ein fehlendes Teil. Pro Outfit gewinnt der neuere Zeitstempel, gelöschte bleiben 120 Tage als Löschmarke stehen.
Karten und Editor zeichnen aus denselben Prozentwerten (Container-Einheiten `cqw`), deshalb gibt es keine Vorschaudateien. Zum Testen in der Konsole: `Outfit.board.collage.edit(null)`.

*Kommende Etappen (so besprochen):* Dressing Room mit Pixel-Figur, Generator (Wetter, Anlass, Farbharmonie, Rotation) mit KI-Stylist, Kalender mit Outfit-Log, Statistiken; die fotorealistische Anprobe mit Selfie später.

## LEGO-Sammlung

Ein Bereich direkt unter Training (Nav "LEGO"): Sets mit Einkaufspreis eintragen, der aktuelle Wert kommt automatisch von Bricklink, dazu Gewinn, Rendite pro Jahr und ein Verlauf. Aufbau wie die anderen Bereiche:
drei Kacheln (**Wert** mit "investiert", **Gewinn** mit Prozent, **Pro Jahr**), der Verlauf (6M, 1J, ALLES; das **i** erklärt die Zahlen) und darunter die Faltzeile **SETS** (zu), die Karten oder eine Liste aufklappt
(Sortierung nach Rendite, Gewinn, Wert, Name oder Kaufdatum). Ein Tipp auf ein Set öffnet die Einzelansicht mit Käufen, Verkäufen und den Knöpfen **+ KAUF**, **VERKAUFT** und **LÖSCHEN** (jeweils zweimal tippen).

**Wert eines Sets:** Durchschnitt der Bricklink-Verkäufe der letzten 6 Monate, neu, Europa, mit MwSt. (`guide_type=sold`, `region=europe`, `currency_code=EUR`, `vat=Y`). Bei weniger als 3 Verkäufen zählen die Angebote (Mittel der
günstigsten 5), dann steht ein ⚠ dabei. Gebaute und gebrauchte Sets nehmen dieselbe Auswertung für "gebraucht". Die offizielle Anleitung der Bricklink-API kennt den Parameter `vat` nicht (dort enthalten die Preise keine MwSt.). Das Skript schickt ihn trotzdem mit und prüft einmal je Lauf an einem Set mit Verkäufen, ob er etwas ändert (dieselbe Abfrage mit und ohne); lehnt Bricklink ihn ab oder ändert er nichts, rechnet es ohne MwSt. und vermerkt das (`vat: false`, im **i** steht dann "ohne MwSt."; mit `LEGO_VAT=N` wird er gar nicht erst gesendet).

**Rechnen:** Pro Set ist der Einkauf der Mischpreis aller Käufe; Gewinn = Wertzuwachs der Stücke, die du noch hast, plus schon verkaufte Gewinne; Rendite = Gewinn durch alles, was je eingekauft wurde; pro Jahr nach der mit dem Einsatz gewichteten
Haltedauer. Im Verlauf wird vor dem ersten Bricklink-Wert geradlinig vom Einkaufspreis zum ersten Wert verbunden; die letzten 6 Monate vor dem ersten Abruf werden aus den Einzelverkäufen nachgerechnet (30-Tage-Raster, Fenster ±45 Tage,
mindestens 2 Verkäufe). Ein Set ohne Wert zählt mit seinem Einkaufspreis (steht als "Wert folgt" da).

**Neues Set:** **+ SET** (oder der Knopf im leeren Bereich) → Set-Nummer eintragen (75331 reicht, die Variante -1 wird ergänzt). Das Dashboard holt das Bricklink-Bild (`img.bricklink.com/ItemImage/SN/0/<Nr>.png`), prüft damit, ob es das Set
gibt, und verkleinert es im Browser auf 256×192 (WebP, etwa 6 bis 10 KB; Safari ohne WebP-Schreiben nimmt JPEG). Nach dem Speichern startet es den Workflow `lego-prices.yml`; nach etwa einer Minute stehen Name, Jahr, Thema und Wert
da (das Dashboard fragt alle 15 Sekunden nach, höchstens 5 Minuten). Klappt der Start nicht (Token ohne Actions-Recht), kommt der Wert mit dem nächsten täglichen Sync oder dem Sync-Knopf.

**Dateien im privaten Repo** (`dashboard-privat`): `lego-data.json` (Sets, Käufe, Verkäufe; schreibt das Dashboard; pro Set gewinnt der neuere Zeitstempel `upd`, gelöschte Sets bleiben 120 Tage als Marke `del`), `lego-prices.json`
(Wert, Verkäufe, Angebote und Verlauf je Set; schreibt `scripts/lego-prices.mjs`; ein Eintrag je Tag, ab 150 Tagen Alter nur noch ein Punkt je Woche) und `lego-img.json` (Bilder als Daten-URL; schreibt das Dashboard beim Hinzufügen).
Das Skript und das Dashboard schreiben nie in dieselbe Datei, darum gibt es keine Konflikte. Zwei Geräte gleichzeitig werden beim Speichern vereinigt (Konflikt 409: neu lesen, vereinigen, nochmal schreiben).

**Abruf:** Der tägliche 08:00-Sync (`sync-all.yml`, Schritt "LEGO-Werte", Fehler stoppen den Sync nicht) und der Workflow `lego-prices.yml` (nur manuell oder vom Dashboard gestartet) rufen `node scripts/lego-prices.mjs` auf (`DATA_DIR=private`).
Pro Set 2 bis 4 Abfragen (Verkäufe, Angebote, einmalig Name und Thema); das Tageslimit der Bricklink-API liegt bei 5.000. Fehlen die `BRICKLINK_*`-Secrets, wird übersprungen; scheitern drei Abfragen in Folge (nicht "Set unbekannt"),
bricht der Lauf ab. Ein unbekanntes Set (404) stoppt nur dieses Set. Die Rechenregeln stehen in `scripts/lib/lego.mjs` (ohne Node-Abhängigkeiten, deshalb auch im Browser prüfbar).

**Voraussetzungen:** Token mit **Contents: Read and write** für `dashboard-privat` (sonst startet das Dashboard gar nicht, siehe "Privater Daten-Speicher") und **Actions: Read and write** für dieses Repo (für den Sofort-Abruf); das Secret
`PRIVATE_DATA_TOKEN` für die Workflows. **Datenschutz:** Einkaufspreise, Bestand, Werte und Bilder liegen nur im privaten Repo, nicht in diesem.

## Cloud-Sync: Video-Ideen / Studium-Termin / Tages-To-Do / Aufgaben / Einkaufsliste

Diese vier kleinen, unabhängigen Felder teilen sich eine gemeinsame Cloud-Datei
(`sync-data.json`) und funktionieren nach demselben Prinzip wie der
Habit-Tracker oben:

1. **Nur in der Cloud** (`sync-data.json` im privaten Repo `dashboard-privat`), nichts im Browser — siehe
   Abschnitt "Cloud-only". Jede Änderung wird nach ca. 0,7 Sekunden automatisch
   gepusht. Voraussetzung: der GitHub-Token braucht "Contents: Read and
   write" (siehe Abschnitt "Sync-Button" oben).
2. Beim Laden der Seite wird `sync-data.json` frisch über die GitHub-API gelesen.
   Jedes Feld trägt einen eigenen Zeitstempel (`updatedAt`); beim Tages-To-Do
   zählt zusätzlich das Datum — ein Cloud-Stand von einem früheren Tag wird nicht
   übernommen, stattdessen wandern dessen offene Punkte einmalig nach "Aufgaben".

**Einschränkung:** wie beim Habit-Tracker gilt "neuester Zeitstempel gewinnt
komplett" pro Feld — änderst du z.B. dieselbe Video-Idee auf zwei Geräten
annähernd gleichzeitig, ohne dazwischen zu syncen, geht eine der beiden
Fassungen verloren. Bei normaler Nutzung (ein Gerät nach dem anderen) fällt
das nicht ins Gewicht.

## Cloud-only

Alle Nutzdaten — Habits, Aufgaben, Tages-To-Dos, Video-Ideen und Studium-Termin —
liegen **ausschließlich in der Cloud** (`habits-data.json` und `sync-data.json` im
privaten Repo `dashboard-privat`). Der Browser hält davon keine Kopie: kein `localStorage`, und der Service
Worker fasst diese Dateien nicht an.

**Was bewusst im Browser bleibt** (gehört nicht in ein öffentliches Repo bzw. ist
pro Gerät): GitHub-Token, Kalender-Zugang (inkl. Refresh-Token), Theme und der Merker, bis zu
welchem Level die Easter Eggs schon angezeigt wurden (`dashboard-scn-seen`, nur Optik; das Level
selbst liegt nicht hier, sondern in der Cloud) sowie bei den Pixel-Gästen der Merker für "schon angezeigt" (`dashboard-guests-seen`), "ausgeblendet"
(`dashboard-guests-off`) und die Besetzung der Easter-Egg-Plätze (`dashboard-guests-v2`, pro Gerät, weil das Layout je Gerät anders ist; reine Optik).

**Bewusste Ausnahme: das Training.** Es soll im Studio ohne Netz bedienbar bleiben. Deshalb liegen dort eine lokale Kopie der Trainingsdaten (`dashboard-training-cache`), das laufende
Workout (`dashboard-training-draft`) und noch nicht eingelöste XP samt Habit "Gym" (`dashboard-training-pend`) im Browser; die Cloud-Datei `training-data.json` bleibt maßgeblich und wird
bei jedem Laden gelesen und vereinigt, die Kopie wird erst nach erfolgreichem Push als gesichert markiert (Details im Abschnitt "Training").

**Verhalten:**
- Beim Laden wird der Cloud-Stand frisch über die GitHub-API gelesen. Bis er da ist,
  ist die Seite kurz gesperrt (leicht ausgegraut). Schlägt das Laden fehl, bleibt sie
  gesperrt, zeigt "Cloud nicht erreichbar" und versucht es alle 10 Sekunden erneut —
  ein Ladefehler wird nie als leerer Stand behandelt und kann daher nichts überschreiben.
- Jede Änderung wird nach ca. 0,7 Sekunden automatisch in genau die betroffene Datei
  gepusht (Status oben rechts neben dem Sync-Button). Bei einem Konflikt (z.B. paralleler
  Workflow-Commit) wird bis zu zweimal automatisch neu versucht.
- **Schreibzugriffe nacheinander.** Alle Speicherungen aufs Repo (Gewohnheiten, Aufgaben/Ideen, Training und der Workflow-Start des Sync-Knopfs) laufen durch eine gemeinsame
  Warteschlange mit mindestens einer Sekunde Abstand (`serialWrite` in `script.js`). GitHub quittiert gleichzeitige Schreibzugriffe mit einem Konflikt oder seiner Schreibbremse; der
  Sync-Knopf hat früher alles auf einmal geschickt und zeigte dann "Auto-Sync fehlgeschlagen". Er wiederholt Konflikte jetzt selbst und schreibt im Fehlerfall den Grund
  ins Statusfeld.
- **Schreibbremse ist kein ungültiger Token.** Antwortet GitHub mit 403 und "rate limit"/"retry-after", bleibt der Token gespeichert und es heißt "GitHub-Schreibbremse … bitte kurz
  warten". Nur ein echtes 401/403 ohne diese Zeichen löscht den Token.
- **Keine leeren Commits.** Ist der Inhalt von `habits-data.json` / `sync-data.json` schon identisch mit dem Stand in der Cloud, wird nicht geschrieben (kein "Habit-Tracker Update"
  ohne Änderung, keine überflüssige Pages-Veröffentlichung). Klickst du Sync ohne neue Änderungen, startet nur der Workflow.
- **Kein Offline-Bearbeiten.** Ohne Token ist das Dashboard praktisch nur lesbar: bei der
  ersten Änderung fragt es einmal pro Sitzung nach dem Token; lehnst du ab, steht
  "Nicht gespeichert — GitHub-Token fehlt". Beim Schließen mit ungespeicherten
  Änderungen warnt der Browser.
- **Zurückkehren in den Tab und Tageswechsel:** Kommst du in einen schon länger offenen Tab oder die App zurück (und alle 5 Minuten, solange er sichtbar ist), wird der Cloud-Stand
  aufgefrischt (nur mit Token, höchstens alle 2 Minuten, nicht während du tippst oder ein Fenster offen ist), damit Änderungen vom anderen Gerät ankommen. Hat inzwischen ein neuer Tag
  begonnen, lädt die Seite von selbst neu (sonst stehen Datum, Tages-To-Do und Habits auf dem alten Tag); ist gerade etwas offen oder nicht gespeichert, erscheint stattdessen der Hinweis
  "Ein neuer Tag hat begonnen".
- **Hinweise statt Dialogfenstern:** Meldungen (Sync gestartet, Fehler) erscheinen als kurze Hinweise unten (Klick schließt sie); Studium-Termin und Wochenziel eines Habits werden in einem
  kleinen Fenster eingegeben. Nur die einmalige Eingabe von Token, Repo und Kalender-Zugang nutzt noch das Eingabefenster des Browsers.
- **Einmalige Übernahme alter Daten:** liegen auf einem Gerät noch alte lokale Daten aus
  früheren Versionen, werden sie beim Laden mit der Cloud abgeglichen (neuerer
  Zeitstempel gewinnt, ein leerer Stand überschreibt nie einen gefüllten), hochgeladen
  und erst nach erfolgreichem Push aus dem Browser gelöscht.
- **GitHub-API-Limit:** 5.000 Anfragen/Stunde pro Token — bei persönlicher Nutzung
  praktisch nicht erreichbar. Mehr Commits in der Historie von `habits-data.json` /
  `sync-data.json` sind die Folge davon, dass jede Änderung sofort gepusht wird.
- Der **"Sync"-Button** stößt zusätzlich den GitHub-Actions-Workflow für die Business-Daten
  an (Bricklink/YouTube/TikTok/Notion) und bleibt bewusst manuell/täglich.

## PWA ("Zum Homescreen hinzufügen")

Sobald das Dashboard über GitHub Pages (oder einen anderen https-Server) läuft,
bietet Chrome/Edge auf Android automatisch "App installieren" an; auf dem iPhone
geht es über Safari → Teilen → "Zum Home-Bildschirm". Technisch dahinter:
`manifest.webmanifest` (App-Name, Farben, Icon) + `sw.js` (Service Worker).

Der Service Worker ist bewusst simpel gehalten: **network-first** für alle
Dateien inklusive `data.js` — das Netzwerk hat immer Vorrang, der Cache dient
nur als Fallback für die App-Dateien ohne Internetverbindung. Bei jedem Laden wird beim Server nachgefragt (`no-cache`), damit GitHub Pages' 10-Minuten-Zwischenspeicher keine alte Version festhält. Die Daten-Dateien
(`habits-data.json`, `sync-data.json`, `training-data.json`) und alle fremden Hosts (GitHub-API, Google)
ignoriert er komplett, damit nie ein veralteter Cloud-Stand ausgeliefert wird.

**Versionsnummer gegen veraltete Dateien:** `styles.css`, `shopping.js`, `timetracker.js` und `script.js` hängen in `index.html`
mit einem `?v=…`-Parameter, damit der Browser sie nach einem Deploy immer zusammen in der neuen Version lädt (sonst kann eine
alte `script.js` mit einer neuen `index.html` kombiniert werden, und ganze Sektionen bleiben leer). Bei jedem Deploy mit
Code-Änderungen die Version in `index.html` hochzählen und den Cache-Namen in `sw.js` erhöhen. `data.js` hat bewusst keinen
Parameter, ändert sich täglich und wird vom Service Worker immer beim Server nachgefragt; der Zeittracker lädt seine
Notion-Historie zusätzlich frisch nach.

Die App-Kennung im Manifest (`id` = `/Dashboard/brain`, `start_url` = `/Dashboard?src=app` ohne Schrägstrich, `scope` = `/Dashboard`) ist seit 29.10.2026 neu, weil
Chrome nach einer hängenden Deinstallation die alte App weiter als "bereits installiert" führte (Chrome fragt Android per Adresse der Startseite, ob eine
Web-App dafür da ist; Startadresse ohne Schrägstrich passt nicht mehr auf den Pfad `/Dashboard/` einer alten, unsichtbaren Installation; GitHub Pages leitet
auf `/Dashboard/?src=app` weiter). Das Manifest hängt mit `?v=` in `index.html`, damit Chrome es sofort neu lädt.

Das App-Icon ist seit 29.10.2026 ein rosa Pixel-Gehirn mit gelbem Funken auf Dunkelblau (vorher ein Pixel-Pokal), als PNG in drei Größen: `icon-64.png`
(Browser-Tab), `icon-200.png` (Startbildschirm, Apple-Touch-Icon, Bild in den Benachrichtigungen) und `icon-640.png` (Installation, mit Rand für maskierte Icons).
`badge-96.png` ist das weiße Gehirn-Umrissbild für die Statusleiste bei Benachrichtigungen. Die Bilder entstehen mit den Skripten in den Notizen
(`dashboard-ueberarbeitung/icon-tools`, nicht im Repo). Auf dem Handy ändert sich das Symbol einer schon eingerichteten App nicht von selbst: Symbol entfernen und
die App neu installieren (Chrome-Menü, "Zum Startbildschirm hinzufügen", "Installieren").
