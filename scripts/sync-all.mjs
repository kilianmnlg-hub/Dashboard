// Zieht alle automatisierbaren Daten (Notion-Zeittracker, YouTube-Abos, TikTok-Follower,
// Bricklink-Bestellungen) und schreibt sie in ../data.js. Läuft täglich per GitHub Actions
// (.github/workflows/sync-all.yml)
// und lässt sich manuell auslösen:
//   - über den "Jetzt synchronisieren"-Button im Dashboard (löst denselben Workflow aus)
//   - über den GitHub "Actions"-Tab -> "Run workflow"
//   - lokal: node scripts/sync-all.mjs (Umgebungsvariablen vorher setzen, siehe README)
//   - SYNC_ONLY=uploads: stündlicher Schnellcheck (.github/workflows/check-uploads.yml). Fragt nur YouTube nach neuen
//     Longform-Videos und schreibt data.js nur, wenn eines dazugekommen ist (sonst gäbe es stündlich einen Commit).
//   - SYNC_ONLY=prices: regelmäßige Kontrolle des Preis-Checks (.github/workflows/check-prices.yml, alle 2 Stunden). Holt nur das Bricklink-Inventar (ein Aufruf),
//     erkennt geänderte und verkaufte Lots in der Liste, prüft neu eingestellte Lots gleich mit und schreibt data.js nur bei einer Änderung.
//
// Jeder Fetcher überspringt sich selbst (mit Warnung), wenn seine Zugangsdaten fehlen,
// statt den gesamten Sync abzubrechen — so funktioniert z.B. der Notion-Sync auch,
// solange Bricklink/YouTube noch nicht eingerichtet sind.

import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { fetchTimeTracker } from "./fetchers/time-tracker.mjs";
import { fetchYouTube, UPLOAD_CHANNEL_KEYS } from "./fetchers/youtube.mjs";
import { uploadsKey } from "./lib/uploads.mjs";
import { fetchTikTok } from "./fetchers/tiktok.mjs";
import { fetchBricklink, fetchBricklinkPrices } from "./fetchers/bricklink.mjs";
import { parseDataJs } from "./lib/datafile.mjs";
import { applyGoalPlan, refreshGoalValues, berlinDate } from "./lib/goalplan.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Die Daten liegen im PRIVATEN Repo; der Workflow checkt es nach ./private aus und setzt DATA_DIR. Ohne DATA_DIR (lokaler Lauf) gilt der Ordner dieses Repos.
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, "..");
const DATA_FILE = path.join(DATA_DIR, "data.js");
const ONLY_UPLOADS = process.env.SYNC_ONLY === "uploads";
const ONLY_PRICES = process.env.SYNC_ONLY === "prices";
// Protokoll der Preis- und Rabatt-Aenderungen aus dem Dashboard (Workflow bricklink-price.yml): daraus kennt die Rabatt-Wache den Beginn eines Rabatts
function readPriceHistory() {
  try {
    const j = JSON.parse(readFileSync(path.join(DATA_DIR, "bricklink-price-changes.json"), "utf8"));
    return Array.isArray(j.changes) ? j.changes : [];
  } catch (e) {
    return [];
  }
}

function deepMerge(target, patch) {
  Object.keys(patch).forEach((key) => {
    if (
      patch[key] &&
      typeof patch[key] === "object" &&
      !Array.isArray(patch[key]) &&
      target[key] &&
      typeof target[key] === "object" &&
      !Array.isArray(target[key])
    ) {
      deepMerge(target[key], patch[key]);
    } else {
      target[key] = patch[key];
    }
  });
  return target;
}

// Hängt einen Tages-Snapshot an den Verlauf einer Kennzahl an (für die Wochenvergleich-
// Trendpfeile bei Ziele-Karten). Ersetzt einen evtl. schon vorhandenen Eintrag vom selben
// Tag (z.B. bei mehrfachem manuellem Sync am selben Tag), hält nur die letzten 60 Tage.
function pushMetricHistory(history, key, value, todayKey) {
  if (value === undefined || value === null || Number.isNaN(value)) return;
  const arr = (history[key] || []).filter((h) => h.date !== todayKey);
  arr.push({ date: todayKey, value });
  arr.sort((a, b) => a.date.localeCompare(b.date));
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 60);
  history[key] = arr.filter((h) => new Date(h.date) >= cutoff);
}

async function main() {
  const DASHBOARD_DATA = parseDataJs(readFileSync(DATA_FILE, "utf8"));
  const uploadsBefore = uploadsKey(DASHBOARD_DATA.business, UPLOAD_CHANNEL_KEYS);
  let changed = false;
  const succeeded = {};

  // Zielplan (data.goalPlan, siehe lib/goalplan.mjs): ab dem Stichtag (deutsche Zeit) ersetzt er die Ziele. Das passiert in jedem Lauf VOR den Abrufen
  // (auch beim stuendlichen Schnellcheck), damit schon die Abrufe die neuen Ziele fuellen und der Wechsel nicht bis zum Tagessync wartet. Ein fehlerhafter
  // Plan wird nicht uebernommen (die alten Ziele bleiben) und hier im Protokoll gemeldet; im Protokoll (oeffentliches Repo) stehen nur Namen, keine Zahlen.
  const plan = applyGoalPlan(DASHBOARD_DATA, berlinDate());
  if (plan.problems) console.error("[zielplan] Plan wird nicht uebernommen: " + plan.problems.join("; "));
  if (plan.applied) {
    console.log(`[zielplan] ${plan.count} Ziele ab ${plan.from} uebernommen.`);
    changed = true;
  }

  // Nacheinander statt parallel, und jeder Patch wird sofort in DASHBOARD_DATA gemergt,
  // bevor der nächste Fetcher startet. Wichtig, weil sowohl youtube.mjs als auch
  // tiktok.mjs das goals-Array lesen und schreiben — liefen sie parallel gegen denselben
  // Ausgangsstand, würde der zuletzt gemergte Patch die Änderungen des anderen überschreiben.
  const fetchers = ONLY_UPLOADS
    ? [["youtube", () => fetchYouTube(DASHBOARD_DATA, { uploadsOnly: true })]]
    : ONLY_PRICES
    ? [["bricklink-prices", () => fetchBricklinkPrices(DASHBOARD_DATA, { history: readPriceHistory() })]]
    : [
        ["time-tracker", () => fetchTimeTracker()],
        ["youtube", () => fetchYouTube(DASHBOARD_DATA)],
        ["tiktok", () => fetchTikTok(DASHBOARD_DATA)],
        ["bricklink", () => fetchBricklink(DASHBOARD_DATA, { history: readPriceHistory() })]
      ];

  for (const [label, run] of fetchers) {
    try {
      const patch = await run();
      if (patch) {
        deepMerge(DASHBOARD_DATA, patch);
        changed = true;
        succeeded[label] = true;
      }
    } catch (err) {
      console.error(`[${label}] fehlgeschlagen:`, err.message || err);
    }
  }

  // Ziele, deren Stand sich aus den frisch abgerufenen Rohzahlen ergibt (Lots, Umsatz im Jahr, Einnahmen-Schätzung), auch im vorbereiteten Plan
  refreshGoalValues(DASHBOARD_DATA);

  if (!changed) {
    if (ONLY_PRICES) console.log("Preis-Check: nichts zu speichern — data.js bleibt unverändert.");
    else console.warn("Keine einzige Datenquelle war erreichbar/konfiguriert — data.js bleibt unverändert.");
    return;
  }

  // Schnellcheck: nur schreiben, wenn ein neues Video dazugekommen ist (die Liste der Video-IDs hat sich geändert) oder der Zielplan gerade gegriffen hat
  if (ONLY_UPLOADS && !plan.applied && uploadsKey(DASHBOARD_DATA.business, UPLOAD_CHANNEL_KEYS) === uploadsBefore) {
    console.log("Keine neuen Videos — data.js bleibt unverändert.");
    return;
  }

  // Verlauf für die Wochenvergleich-Trendpfeile fortschreiben — nur mit Werten aus
  // Fetchern, die heute tatsächlich erfolgreich waren.
  DASHBOARD_DATA.metricsHistory = DASHBOARD_DATA.metricsHistory || {};
  const todayKey = new Date().toISOString().slice(0, 10);
  if (succeeded.youtube && !ONLY_UPLOADS) {
    const bricksAbos = DASHBOARD_DATA.goals.find((g) => g.id === "bricks-abos")?.current;
    const bwAbos = DASHBOARD_DATA.goals.find((g) => g.id === "brainwalkers-abos")?.current;
    pushMetricHistory(DASHBOARD_DATA.metricsHistory, "bricksOnTheFloorAbos", bricksAbos, todayKey);
    pushMetricHistory(DASHBOARD_DATA.metricsHistory, "brainwalkersAbos", bwAbos, todayKey);
  }
  if (succeeded.tiktok) {
    const tiktokFollower = DASHBOARD_DATA.goals.find((g) => g.id === "tiktok-follower")?.current;
    pushMetricHistory(DASHBOARD_DATA.metricsHistory, "tiktokFollower", tiktokFollower, todayKey);
  }

  // Die Schnellchecks sind kein Sync: "Stand" im Fuß der Seite bleibt beim letzten richtigen Lauf
  if (!ONLY_UPLOADS && !ONLY_PRICES) {
    DASHBOARD_DATA.meta.lastUpdated = new Date().toISOString().slice(0, 10);
    DASHBOARD_DATA.meta.lastSyncedAt = new Date().toISOString();
  }

  const output = `// Datenquelle für das Dashboard.
// timeTracker, business.bricksOnTheFloor/brainwalkers (Abos/Videos/lastUploadAt/recentUploads/uploadHistory),
// goals[tiktok-follower].current, bricklinkOrders, bricklinkRevenue, bricklinkMessages, bricklinkInventory (Lager fürs Shop-Radar) und metricsHistory
// (für die Wochenvergleich-Trendpfeile) werden automatisch von scripts/sync-all.mjs
// überschrieben (täglich per GitHub Actions oder manuell über den Sync-Button im
// Dashboard bzw. "node scripts/sync-all.mjs").
// goalPlan (die Ziele des nächsten Jahres, ab "from" gültig) gilt ab dem Stichtag automatisch (lib/goalplan.mjs); die alten Ziele landen dann in goalHistory.
// business.bricksOnTheFloor.income (Tagesstände des Aufrufzählers und die daraus geschätzten Einnahmen, lib/income.mjs) schreibt der YouTube-Abruf; nur "rpm" (€ je 1.000 Aufrufe) pflegst du dort von Hand.
// Alles andere (goals-Zieltexte, restliche business-Felder, uploadRhythmDays) von
// Hand pflegen. Siehe README.md für Details.

const DASHBOARD_DATA = ${JSON.stringify(DASHBOARD_DATA, null, 2)};

if (typeof window !== "undefined") {
  window.DASHBOARD_DATA = DASHBOARD_DATA;
}
if (typeof module !== "undefined") {
  module.exports = DASHBOARD_DATA;
}
`;

  writeFileSync(DATA_FILE, output, "utf8");
  console.log("data.js aktualisiert.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
