// Holt Bestelldaten aus der Bricklink API: offene Bestellungen (für den "noch zu
// verschicken"-Alarm), Umsatz-Trends (wöchentlich und monatlich) sowie den aktuellen
// Inventar-Bestand ("Total Items" für das 100.000-Teile-Ziel) und daraus die Lager-Zahlen
// fürs Shop-Radar (Lots, Wert, Alter, neu eingestellt; nur Zahlen, siehe lib/inventory.mjs).
// Benötigt: BRICKLINK_CONSUMER_KEY, BRICKLINK_CONSUMER_SECRET, BRICKLINK_TOKEN_VALUE,
// BRICKLINK_TOKEN_SECRET (siehe README für Einrichtung).
//
// Wichtig: Bricklink bietet über die API keine "Store-Besuche", kein aggregiertes
// "Feedback gesamt" und keine "Drive-Thru-Mail"-Zähler an — diese Werte bleiben
// weiterhin manuell in data.js gepflegt. Automatisiert wird hier gezielt das, was die
// Order- und Inventory-API tatsächlich hergeben: offene Bestellungen, deren
// Versandstatus und Beträge, sowie die Gesamtstückzahl im Store-Inventar.
//
// Nachrichten: Die API kennt nur die Nachrichten zu einzelnen Bestellungen
// (GET /orders/{id}/messages), keinen allgemeinen Posteingang. Ob du eine Nachricht in Bricklink
// schon gelesen hast, verrät sie nicht (die Nachrichten haben nur body, dateSent, from, messageID,
// subject und to, die Bestellungen gar kein Lese-Feld). Deshalb liefert dieser Abruf die OFFENEN
// Käufer-Nachrichten einzeln: alle Nachrichten des Käufers nach der letzten Nachricht des Shops
// (data.bricklinkMessages.items: Bestellnummer, Nachrichten-ID, Zeitpunkt). Welche davon schon
// geöffnet wurden, merkt sich das Dashboard selbst (msgseen.js). Von Käufern werden nur Zahlen,
// Nummern und Zeitpunkte gespeichert, nie Inhalte, Namen oder Adressen (auch nicht im privaten Repo).
// Artikeldaten (keine Kundendaten) stehen nur in drei kurzen Listen fürs Shop-Radar: die zehn Ladenhüter (data.bricklinkInventory.slow), die
// meistverkauften Artikel je Monat (data.bricklinkSales) und die Lots mit starker Preisabweichung (data.bricklinkPrices). Das Protokoll (öffentliches Repo) bleibt frei davon.

import { buildAuthHeader } from "../lib/oauth1.mjs";
import { summarizeInventory } from "../lib/inventory.mjs";
import { trackDiscounts } from "../lib/discounts.mjs";
import { summarizeSales } from "../lib/sales.mjs";
import { DEFAULTS as PRICE_DEFAULTS, advanceCursor, evaluate, indexLots, pickEligible, pickSlice, pickSweep, refreshRows } from "../lib/pricecheck.mjs";
import { parseGuide } from "../lib/lego.mjs";

const BASE_URL = "https://api.bricklink.com/api/store/v1";
const REVENUE_WEEKS = Number(process.env.BRICKLINK_REVENUE_WEEKS || 8);
const REVENUE_MONTHS = Number(process.env.BRICKLINK_REVENUE_MONTHS || 6);

// Welche Bestellungen auf Nachrichten geprüft werden: alle noch nicht abgeschlossenen und alle der letzten
// MESSAGE_DAYS Tage, neueste zuerst, höchstens MAX_MESSAGE_ORDERS Abfragen pro Lauf (das Tageslimit der API liegt bei 5.000 Aufrufen).
// BRICKLINK_MESSAGES=off schaltet die Prüfung ab.
const MESSAGES_ENABLED = String(process.env.BRICKLINK_MESSAGES || "on").toLowerCase() !== "off";
const MESSAGE_DAYS = Number(process.env.BRICKLINK_MESSAGE_DAYS || 120);
const MAX_MESSAGE_ORDERS = Number(process.env.BRICKLINK_MESSAGE_MAX_ORDERS || 150);
// Pro Bestellung höchstens so viele offene Käufer-Nachrichten einzeln aufführen, insgesamt höchstens MAX_OPEN_ITEMS (hält data.js klein)
const MAX_OPEN_PER_ORDER = 10;
const MAX_OPEN_ITEMS = 120;
const CLOSED_STATUSES = ["COMPLETED", "CANCELLED", "NPB", "NPX", "NRS", "NSS"];

// Status-Codes, die für dich "bezahlt, aber noch nicht verschickt" bedeuten.
// Bricklink-Statusfluss (grob): PENDING -> PROCESSING -> PAID -> PACKED -> SHIPPED -> COMPLETED.
// Falls dein Workflow andere Stati nutzt, per Env-Variable BRICKLINK_SHIP_STATUSES anpassen
// (kommagetrennt, z.B. "PAID,PACKED,READY").
const DEFAULT_SHIP_STATUSES = ["PAID", "PACKED", "READY"];

// Storniert/nicht bezahlt — zählt nicht als echter Umsatz.
const NON_REVENUE_STATUSES = ["CANCELLED", "NPB", "NPX", "NRS", "NSS"];

// Bestseller pro Monat (Shop-Radar): je Bestellung seit Beginn der Monatsliste ein Aufruf GET /orders/{id}/items (rund 100 pro Lauf, das Tageslimit liegt bei 5.000).
// BRICKLINK_SALES=off schaltet das ab.
const SALES_ENABLED = String(process.env.BRICKLINK_SALES || "on").toLowerCase() !== "off";

// Preis-Check (Shop-Radar, siehe lib/pricecheck.mjs): je Lot eine Abfrage des Price Guide (Verkaeufe der letzten 6 Monate), in Etappen von hoechstens BRICKLINK_PRICE_CAP Abfragen
// am Tag (ein voller Durchlauf dauert so mehrere Tage) und nur einmal am Tag, auch wenn der Sync oefter laeuft. Nur Lots ab BRICKLINK_PRICE_MIN_VALUE Euro Warenwert,
// Abweichung ab BRICKLINK_PRICE_DEV Prozent, Region BRICKLINK_PRICE_REGION; hoechstens BRICKLINK_PRICE_MINUTES Minuten. BRICKLINK_PRICECHECK=off schaltet das ab.
const PRICE_ENABLED = String(process.env.BRICKLINK_PRICECHECK || "on").toLowerCase() !== "off";
const PRICE_REGION = process.env.BRICKLINK_PRICE_REGION || "europe";
const PRICE_CAP = Number(process.env.BRICKLINK_PRICE_CAP || PRICE_DEFAULTS.cap);
const PRICE_MIN_VALUE = Number(process.env.BRICKLINK_PRICE_MIN_VALUE || PRICE_DEFAULTS.minValue);
const PRICE_DEV = Number(process.env.BRICKLINK_PRICE_DEV || PRICE_DEFAULTS.minDev);
const PRICE_MINUTES = Number(process.env.BRICKLINK_PRICE_MINUTES || 10);
// Regelmaessige Kontrolle (fetchBricklinkPrices): neu eingestellte Lots gleich pruefen, hoechstens so viele je Lauf, je Tag und Minuten; der Zeitstempel liveAt wird alle 12 Stunden erneuert
const PRICE_NEW_RUN_CAP = Number(process.env.BRICKLINK_PRICE_NEW_RUN || 150);
const PRICE_NEW_DAY_CAP = Number(process.env.BRICKLINK_PRICE_NEW_DAY || 600);
const PRICE_NEW_MINUTES = Number(process.env.BRICKLINK_PRICE_NEW_MINUTES || 5);
// Durchlauf: die naechsten Lots der Reihe nach pruefen (je Lauf, je Tag, Minuten); im Zeitplan wenige je Lauf, auf Knopfdruck mehr (der Workflow setzt BRICKLINK_PRICE_SWEEP_RUN)
const PRICE_SWEEP_RUN = Number(process.env.BRICKLINK_PRICE_SWEEP_RUN || 60);
const PRICE_SWEEP_DAY = Number(process.env.BRICKLINK_PRICE_SWEEP_DAY || 1200);
const PRICE_SWEEP_MINUTES = Number(process.env.BRICKLINK_PRICE_SWEEP_MINUTES || 4);
const PRICE_FORCE = /^(1|true|yes)$/i.test(String(process.env.BRICKLINK_PRICE_FORCE || "").trim());
const LIVE_REFRESH_MS = 4 * 3600000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Alle Abrufe: Zeitlimit (25 s) und bis zu drei Versuche mit Wartezeit bei 429, 5xx, Zeitüberschreitung, Netzfehler und einer Webseite statt Daten (kurze Störung bei Bricklink).
// Fachliche Fehler (z.B. 404 "gibt es nicht") werden nicht wiederholt, err.status nennt den Code. Nach 5 solchen Fehlschlägen in Folge gibt es keine Wiederholungen mehr:
// Bricklink ist dann wohl länger gestört, und nicht jede weitere Abfrage soll minutenlang warten. Die Wartezeiten lassen sich für Prüfungen mit BRICKLINK_RETRY_WAITS ändern.
const WAITS = (process.env.BRICKLINK_RETRY_WAITS || "4000,15000").split(",").map(Number);
const PRICE_WAITS = [1500, 3000]; // die vielen Abfragen des Preis-Checks warten kürzer
let failedInRow = 0;
async function bricklinkRequest(path, queryParams, creds, waits) {
  const tries = failedInRow >= 5 ? 1 : waits.length + 1;
  let last;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const url = `${BASE_URL}${path}`;
      const qs = new URLSearchParams(queryParams).toString();
      const authHeader = buildAuthHeader({ method: "GET", url, queryParams, ...creds });
      // redirect "manual": Die API leitet sonst nie um. Tut sie es doch (z.B. auf die Startseite), soll das Protokoll zeigen, wohin, statt dass die Antwort stillschweigend als Seite ankommt.
      const res = await fetch(qs ? `${url}?${qs}` : url, { headers: { Authorization: authHeader }, signal: AbortSignal.timeout(25000), redirect: "manual" });
      if (res.status >= 300 && res.status < 400) {
        let where = "";
        try { const u = new URL(res.headers.get("location") || "", BASE_URL); where = u.origin + u.pathname; } catch (e) { /* ohne Ziel */ }
        throw Object.assign(new Error(`Bricklink leitet um (HTTP ${res.status}${where ? ` nach ${where}` : ""})`), { retry: true, status: res.status });
      }
      const body = await res.text();
      if (res.status >= 500 || res.status === 429) throw Object.assign(new Error(`Bricklink API Fehler ${res.status}`), { retry: true, status: res.status });
      let json;
      try {
        json = JSON.parse(body);
      } catch (e) {
        // Damit im Protokoll steht, was für eine Seite das war (Wartung, Sperre, Anmeldung): HTTP-Code und Titel, sonst nichts aus der Antwort
        const title = (/<title[^>]*>([^<]{0,80})/i.exec(body) || [])[1];
        throw Object.assign(new Error(`${res.ok ? "Bricklink antwortet mit einer Webseite statt Daten" : "Bricklink API Fehler"} (HTTP ${res.status}${title ? `, Titel „${title.trim()}“` : ""})`), { retry: true, status: res.status });
      }
      if (!res.ok) throw Object.assign(new Error(`Bricklink API Fehler ${res.status}: ${body.slice(0, 160)}`), { status: res.status });
      if (json.meta?.code >= 300) throw Object.assign(new Error(`Bricklink API Fehler ${json.meta.code}: ${json.meta.message || ""}`), { status: json.meta.code });
      failedInRow = 0;
      return json.data;
    } catch (err) {
      last = err;
      if (!(err.retry || err.name === "TimeoutError" || err.name === "TypeError")) {
        failedInRow = 0; // Bricklink hat sauber geantwortet (nur eben mit einem Fehler): erreichbar
        throw err;
      }
      if (attempt < tries - 1) await sleep(waits[attempt] || 1000);
    }
  }
  failedInRow += 1;
  throw last;
}
const bricklinkGet = (path, queryParams, creds) => bricklinkRequest(path, queryParams, creds, WAITS);
const bricklinkGetRetry = (path, queryParams, creds) => bricklinkRequest(path, queryParams, creds, PRICE_WAITS);

// Eine Gruppe Lots gegen den 6-Monats-Schnitt pruefen (je Lot eine Abfrage des Price Guide, vier gleichzeitig). Liefert die neuen Zeilen (fresh), die Nummern der geprueften Lots (checkedIds),
// wie viele Preisdaten hatten (withData) und ob die Pruefung vorzeitig endete (aborted: Zeit um, viele Fehler oder mehr als jedes zehnte Lot ohne Antwort). Fehlt ein Preis (404/400),
// zaehlt das Lot als geprueft ohne Ergebnis; bei vielen echten Fehlern (429, 5xx, Zeit) bricht die Pruefung ab, behaelt aber, was bis dahin da ist.
async function checkLots(slice, { creds, currency, today, minutes }) {
  const fresh = [];
  const checkedIds = new Set();
  let withData = 0, failed = 0, aborted = false;
  const deadline = Date.now() + minutes * 60000;
  const BATCH = 4;
  for (let i = 0; i < slice.length; i += BATCH) {
    if (Date.now() > deadline) { aborted = true; break; }
    const results = await Promise.all(
      slice.slice(i, i + BATCH).map(async (c) => {
        const params = { guide_type: "sold", new_or_used: c.cond, region: PRICE_REGION, currency_code: currency };
        if (c.t === "PART") params.color_id = String(c.color);
        try {
          return { c, g: parseGuide(await bricklinkGetRetry(`/items/${c.t}/${encodeURIComponent(c.no)}/price`, params, creds)) };
        } catch (err) {
          if (err.status === 404 || err.status === 400) return { c, g: null };
          failed += 1;
          return { c, bad: true };
        }
      })
    );
    results.forEach(({ c, g, bad }) => {
      if (bad) return;
      checkedIds.add(c.id);
      if (g && g.value) withData += 1;
      const row = evaluate(c, g, { minDev: PRICE_DEV, day: today });
      if (row) fresh.push(row);
    });
    if (failed >= 8 && failed > checkedIds.size * 0.1) { aborted = true; break; }
    await sleep(150);
  }
  // Blieb mehr als jedes zehnte Lot ohne Antwort (Fehler, Zeit), gilt die Pruefung als unvollstaendig
  if (slice.length && checkedIds.size < slice.length * 0.9) aborted = true;
  return { fresh, checkedIds, withData, aborted };
}

// Preis-Check: die heutige Etappe der Lots (Teile und Minifiguren) gegen den 6-Monats-Schnitt pruefen und mit den noch gueltigen Zeilen der letzten Tage zusammenfuehren
// (lib/pricecheck.mjs refreshRows: Zeilen, deren Lot sich geaendert hat oder weg ist, wandern in die Liste "Erledigt", neue Zeilen tragen since). Lief die Etappe heute schon, gibt es
// keine neuen Abfragen, aber die gespeicherten Zeilen werden trotzdem gegen den heutigen Bestand gehalten (so verschwindet ein inzwischen geaenderter Preis auch bei einem zweiten Sync am Tag).
// Eine unvollstaendige Etappe (aborted) darf am selben Tag noch einmal laufen.
async function fetchPriceCheck(lots, previous, currency, creds, now) {
  const today = now.toISOString().slice(0, 10);
  const index = indexLots(lots);
  const eligible = pickEligible(lots, { minValue: PRICE_MIN_VALUE });
  const prevRows = [...(previous?.over || []), ...(previous?.under || [])];
  if (previous && previous.day === today && !previous.aborted) {
    const r = refreshRows({ previous: prevRows, index, today, previousDone: previous.done, minDev: PRICE_DEV });
    return { ...previous, eligible: eligible.length, liveAt: now.toISOString(), over: r.over, under: r.under, done: r.done };
  }
  const { cycleDays, slice } = pickSlice(eligible, { cap: PRICE_CAP, dayNumber: Math.floor(now.getTime() / 86400000) });
  const { fresh, checkedIds, withData, aborted } = await checkLots(slice, { creds, currency, today, minutes: PRICE_MINUTES });
  const merged = refreshRows({ previous: prevRows, fresh, index, checkedIds, today, previousDone: previous?.done, minDev: PRICE_DEV });
  return {
    ...(previous || {}),
    day: today, aborted, checkedAt: now.toISOString(), liveAt: now.toISOString(), region: PRICE_REGION, currency,
    eligible: eligible.length, cycleDays, checked: checkedIds.size, withData, minDev: PRICE_DEV, minSales: PRICE_DEFAULTS.minSales, minValue: PRICE_MIN_VALUE,
    over: merged.over, under: merged.under, done: merged.done
  };
}

// Die regelmaessige Kontrolle (SYNC_ONLY=prices, Workflow check-prices.yml, alle 2 Stunden und auf Knopfdruck im Dashboard): holt das Inventar (EIN Aufruf), haelt die gespeicherten
// Zeilen des Preis-Checks gegen den Bestand (geaenderte Preise, verkaufte Lots, siehe refreshRows) und sucht dabei weiter nach Lots, die geaendert werden muessen:
//  - neu eingestellte Lots werden gleich geprueft (Erstelldatum ab der Marke newFrom: zuerst das Datum der letzten Etappe, danach das des ersten noch nicht geprueften Lots),
//    hoechstens BRICKLINK_PRICE_NEW_RUN je Lauf und BRICKLINK_PRICE_NEW_DAY je Tag;
//  - der Durchlauf prueft zusaetzlich die naechsten Lots der Reihe nach Lot-Nummer (Zeiger sweepAfter, am Ende geht es vorn weiter), hoechstens BRICKLINK_PRICE_SWEEP_RUN je Lauf
//    (der Workflow gibt auf Knopfdruck mehr als im Zeitplan) und BRICKLINK_PRICE_SWEEP_DAY je Tag. So waechst die Liste nach dem Abarbeiten von selbst nach, statt auf den naechsten
//    Tages-Sync zu warten, und das Tageslimit der API (5.000) reicht auch bei vielen Knopfdruecken.
// Liefert null, wenn sich nichts geaendert hat (der Zeitstempel liveAt wird alle 4 Stunden erneuert, damit das Dashboard sieht, dass die Kontrolle laeuft; BRICKLINK_PRICE_FORCE=1, vom
// Knopf im Dashboard, schreibt immer). Vor dem ersten Durchlauf der Etappen gibt es nichts aufzufrischen.
export async function fetchBricklinkPrices(currentData, opts = {}) {
  if (!PRICE_ENABLED) return null;
  const previous = currentData?.bricklinkPrices;
  if (!previous || !Array.isArray(previous.over) || !Array.isArray(previous.under)) {
    console.log("[bricklink] Preis-Check: noch kein erster Durchlauf, nichts aufzufrischen.");
    return null;
  }
  const creds = {
    consumerKey: process.env.BRICKLINK_CONSUMER_KEY,
    consumerSecret: process.env.BRICKLINK_CONSUMER_SECRET,
    tokenValue: process.env.BRICKLINK_TOKEN_VALUE,
    tokenSecret: process.env.BRICKLINK_TOKEN_SECRET
  };
  if (Object.values(creds).some((v) => !v)) {
    console.warn("[bricklink] API-Zugangsdaten unvollständig — übersprungen.");
    return null;
  }
  const lots = await fetchInventory(creds);
  // Eine leere oder auffaellig kleine Antwort ist eher ein Aussetzer der API als Wirklichkeit: sonst gaelten viele Zeilen zu Unrecht als "weg"
  if (!lots.length) throw new Error("Inventar-Antwort war leer");
  const now = new Date(), today = now.toISOString().slice(0, 10);
  const index = indexLots(lots);
  const eligible = pickEligible(lots, { minValue: PRICE_MIN_VALUE });
  if (previous.eligible > 200 && eligible.length < previous.eligible * 0.6) throw new Error("Inventar-Antwort auffällig klein, nichts geändert");
  console.log("[bricklink] Inventar abgerufen.");
  const currency = previous.currency || "EUR";

  // 1. neu eingestellte Lots gleich pruefen
  const mark = Date.parse(previous.newFrom || "") || Date.parse(previous.checkedAt || "") || now.getTime() - 86400000;
  const createdOf = (c) => (index.get(c.id) || {}).created;
  const pending = eligible.filter((c) => Number.isFinite(createdOf(c)) && createdOf(c) >= mark).sort((a, b) => createdOf(a) - createdOf(b));
  const usedToday = previous.newDay === today ? Number(previous.newCount) || 0 : 0;
  const take = Math.max(0, Math.min(PRICE_NEW_RUN_CAP, PRICE_NEW_DAY_CAP - usedToday));
  const batch = pending.slice(0, take);
  const res = batch.length ? await checkLots(batch, { creds, currency, today, minutes: PRICE_NEW_MINUTES }) : { fresh: [], checkedIds: new Set(), withData: 0, aborted: false };
  // Die Marke rueckt bis zum ersten noch nicht geprueften Lot vor; ist alles geprueft, auf das Erstelldatum des neuesten Lots plus eine Millisekunde
  let k = 0;
  while (k < pending.length && res.checkedIds.has(pending[k].id)) k += 1;
  let newest = 0;
  index.forEach((v) => { if (v.created && v.created > newest) newest = v.created; });
  const newFrom = k < pending.length ? createdOf(pending[k]) : Math.max(mark, newest + 1);

  // 2. Durchlauf: die naechsten Lots der Reihe nach Lot-Nummer (ohne die eben als neu geprueften)
  const sweepUsed = previous.sweepDay === today ? Number(previous.sweepCount) || 0 : 0;
  const sweepTake = Math.max(0, Math.min(PRICE_SWEEP_RUN, PRICE_SWEEP_DAY - sweepUsed));
  const after = Number(previous.sweepAfter) || 0;
  const sweep = pickSweep(eligible, { after, take: sweepTake, skip: new Set(batch.map((c) => c.id)) });
  const sres = sweep.length ? await checkLots(sweep, { creds, currency, today, minutes: PRICE_SWEEP_MINUTES }) : { fresh: [], checkedIds: new Set(), withData: 0, aborted: false };
  const sweepAfter = advanceCursor(sweep, sres.checkedIds, after);

  const checkedIds = new Set([...res.checkedIds, ...sres.checkedIds]);
  const merged = refreshRows({ previous: [...previous.over, ...previous.under], fresh: res.fresh.concat(sres.fresh), index, checkedIds, today, previousDone: previous.done, minDev: PRICE_DEV });
  // Der Rabattvorschlag (die zehn Ladenhueter je Teile/Minifiguren) aus demselben Inventar neu: ein gesetzter Rabatt laesst das Lot aus der Liste fallen und das naechste rueckt nach
  const inv = summarizeInventory(lots, { currency, previousWeekly: currentData?.bricklinkInventory?.weekly });
  const slow = inv.slow, slowMini = inv.slowMini;
  // Rabatt-Wache (lib/discounts.mjs): welche Lots haben einen Rabatt und seit wann (opts.history = Protokoll der Aenderungen aus dem privaten Repo)
  const disc = trackDiscounts({ lots, previous: currentData?.bricklinkDiscounts, history: opts.history, today });
  // Farbnamen: zuerst aus den bekannten Listen, nur fuer den Rest ein Aufruf (bei einem Fehler zeigt das Radar die Nummer)
  const known = new Map();
  [previous.over, previous.under, previous.done, currentData?.bricklinkInventory?.slow, currentData?.bricklinkInventory?.slowMini, currentData?.bricklinkDiscounts?.items].forEach((l) => (Array.isArray(l) ? l : []).forEach((s) => { if (s && s.color && s.colorName) known.set(s.color, s.colorName); }));
  [slow, slowMini, disc.items].forEach((l) => (Array.isArray(l) ? l : []).forEach((s) => { if (s && s.color && !s.colorName && known.has(s.color)) s.colorName = known.get(s.color); }));
  const lacking = [...merged.over, ...merged.under, ...merged.done, ...(slow || []), ...(slowMini || []), ...disc.items].filter((s) => s && !s.colorName && s.color);
  if (lacking.length) {
    try {
      const colors = await bricklinkGet("/colors", {}, creds);
      const byId = new Map((Array.isArray(colors) ? colors : []).map((c) => [Number(c.color_id), String(c.color_name || "").slice(0, 40)]));
      lacking.forEach((s) => { s.colorName = byId.get(s.color) || ""; });
    } catch (err) {
      console.error("[bricklink] Farbnamen übersprungen:", err.message);
    }
  }
  const sweepCount = sweepUsed + sres.checkedIds.size;
  const next = {
    ...previous, over: merged.over, under: merged.under, done: merged.done,
    liveAt: now.toISOString(), liveChecked: checkedIds.size, eligible: eligible.length, newFrom: new Date(newFrom).toISOString(), newDay: today, newCount: usedToday + res.checkedIds.size,
    sweepAfter, sweepDay: today, sweepCount, sweepLeft: Math.max(0, PRICE_SWEEP_DAY - sweepCount)
  };
  const core = (p) => JSON.stringify([p.over, p.under, p.done, p.newFrom, Number(p.sweepAfter) || 0]);
  const stale = now.getTime() - (Date.parse(previous.liveAt || "") || 0) > LIVE_REFRESH_MS;
  const norm = (l) => (Array.isArray(l) && l.length ? l : null); // leere Liste und keine Liste gelten als gleich
  const slowSame = JSON.stringify([norm(slow), norm(slowMini)]) === JSON.stringify([norm(currentData?.bricklinkInventory?.slow), norm(currentData?.bricklinkInventory?.slowMini)]);
  const discSame = JSON.stringify(disc.items) === JSON.stringify(currentData?.bricklinkDiscounts?.items || []);
  if (!PRICE_FORCE && !stale && slowSame && discSame && core(next) === core(previous)) {
    console.log("[bricklink] Preis-Check: keine Änderung.");
    return null;
  }
  console.log("[bricklink] Preis-Check aufgefrischt.");
  return { bricklinkPrices: next, bricklinkInventory: { slow, slowMini }, bricklinkDiscounts: { checkedAt: now.toISOString(), ...disc } };
}

// Montag der ISO-Woche, in der `date` liegt, als "YYYY-MM-DD".
function isoWeekStart(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  if (day !== 1) d.setUTCDate(d.getUTCDate() - (day - 1));
  return d.toISOString().slice(0, 10);
}

// Kalendermonate zurückrechnen (nicht nur Tage), damit "6 Monate" wirklich 6 Kalendermonate sind. Beginn ist der 1. des Monats,
// sonst wäre der älteste Monat nur zum Teil gezählt (und sein Ø Warenkorb im Shop-Radar zu klein).
function monthsAgo(n) {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - n, 1));
}

function aggregateBy(orders, keyFn) {
  const totals = {};
  orders.forEach(({ key, amount }) => {
    if (!totals[key]) totals[key] = { total: 0, orderCount: 0 };
    totals[key].total += amount;
    totals[key].orderCount += 1;
  });
  return Object.keys(totals)
    .sort()
    .map((k) => ({
      [keyFn]: k,
      total: Math.round(totals[k].total * 100) / 100,
      orderCount: totals[k].orderCount
    }));
}

// "Total Items" = aktueller Lagerbestand im Store (Summe der Stückzahl über alle Lots in
// deinem Inventar), NICHT die Stückzahl verkaufter Teile — entspricht der "Total Items"-
// Kennzahl, die Bricklink dir selbst in den Store-Statistiken zeigt. Eigener, von den
// Bestellungen unabhängiger API-Aufruf.
async function fetchInventory(creds) {
  const inventory = await bricklinkGet("/inventories", {}, creds);
  return Array.isArray(inventory) ? inventory : [];
}

// Positionen der Bestellungen: orderList = [{ id, month }]. Die API liefert je Bestellung Gruppen von Positionen (Array von Arrays); hier flach.
// Kleine Gruppen nacheinander; wenn mehr als jede zehnte Abfrage (mindestens 3) fehlschlägt, gilt der Lauf als misslungen und der letzte Stand bleibt stehen.
async function fetchOrderItems(orderList, creds) {
  const out = [];
  let failed = 0, lastError = "";
  const BATCH = 4;
  for (let i = 0; i < orderList.length; i += BATCH) {
    const results = await Promise.all(
      orderList.slice(i, i + BATCH).map(async (o) => {
        try {
          const data = await bricklinkGet(`/orders/${o.id}/items`, {}, creds);
          return { month: o.month, items: (Array.isArray(data) ? data : []).flatMap((g) => (Array.isArray(g) ? g : [g])) };
        } catch (err) {
          failed += 1;
          lastError = String(err.message || err).slice(0, 160);
          return null;
        }
      })
    );
    results.forEach((r) => { if (r) out.push(r); });
    if (failed > Math.max(3, Math.floor(orderList.length * 0.1))) break;
  }
  if (failed > Math.max(3, Math.floor(orderList.length * 0.1))) throw new Error(`${failed} von ${orderList.length} Abfragen fehlgeschlagen: ${lastError}`);
  return out;
}

const lower = (v) => String(v ?? "").trim().toLowerCase();
// Feldnamen der Nachrichten sind in der Doku nicht beschrieben: dateSent/from sind die bekannten, die anderen Schreibweisen nur Absicherung.
const messageTime = (m) => Date.parse(m?.dateSent ?? m?.date_sent ?? m?.date ?? "") || 0;
const messageFrom = (m) => lower(m?.from ?? m?.from_user ?? m?.sender);
const messageId = (m) => String(m?.messageID ?? m?.message_id ?? m?.id ?? "").trim();

// Neues Feedback schickt Bricklink selbst als Nachricht an den Shop; sie sieht aus wie eine Käufer-Nachricht (Betreff und Text verraten es nicht, geprüft am
// 17.12.2026). Erkennbar am Zeitpunkt: zur selben Bestellung gibt es ein erhaltenes Feedback aus derselben Minute. Solche Einträge bekommen fb: true (das Dashboard zeigt "neues Feedback" statt "Nachricht").
// Gibt den eigenen Bricklink-Namen zurück (für den Link zur Feedback-Seite). Ohne Feedback-Liste bleibt alles eine Nachricht.
const FEEDBACK_WINDOW_MS = 2 * 60000;
async function markFeedbackNotices(items, creds) {
  let list = [];
  if (items.length) {
    try {
      const res = await bricklinkGet("/feedback", { direction: "in" }, creds);
      if (Array.isArray(res)) list = res;
    } catch (err) { /* Nachrichten bleiben ungekennzeichnet */ }
  }
  items.forEach((it) => {
    const m = it.msg;
    delete it.msg;
    const t = messageTime(m);
    if (t && list.some((f) => String(f.order_id) === it.order && Math.abs(t - (Date.parse(f.date_rated) || 0)) <= FEEDBACK_WINDOW_MS)) it.fb = true;
  });
  return list.length ? String(list[0].to || "") || null : null;
}

// Sammelt die offenen Käufer-Nachrichten: pro Bestellung alle Nachrichten des Käufers nach der letzten Nachricht des Shops (also noch ohne Antwort).
// "unanswered" zählt die Bestellungen, "items" die einzelnen Nachrichten (neueste zuerst).
// Prüft nacheinander in kleinen Gruppen; nach mehreren Fehlern in Folge wird abgebrochen (z.B. fehlende Berechtigung).
async function fetchUnansweredMessages(orders, creds) {
  const cutoff = Date.now() - MESSAGE_DAYS * 86400000;
  const candidates = orders
    .filter((o) => {
      const t = Date.parse(o.date_ordered);
      return !CLOSED_STATUSES.includes(String(o.status).toUpperCase()) || (Number.isFinite(t) && t >= cutoff);
    })
    .sort((a, b) => (Date.parse(b.date_ordered) || 0) - (Date.parse(a.date_ordered) || 0))
    .slice(0, MAX_MESSAGE_ORDERS);

  let unanswered = 0;
  let withMessages = 0;
  let failed = 0;
  let lastError = "";
  let fields = [];
  const items = [];
  const BATCH = 4;
  for (let i = 0; i < candidates.length && failed < 5; i += BATCH) {
    const results = await Promise.all(
      candidates.slice(i, i + BATCH).map(async (o) => {
        try {
          return { o, msgs: await bricklinkGet(`/orders/${o.order_id}/messages`, {}, creds) };
        } catch (err) {
          failed += 1;
          lastError = String(err.message || err).slice(0, 160);
          return null;
        }
      })
    );
    results.forEach((r) => {
      if (!r || !Array.isArray(r.msgs) || !r.msgs.length) return;
      withMessages += 1;
      if (!fields.length && r.msgs[0] && typeof r.msgs[0] === "object") fields = Object.keys(r.msgs[0]).sort();
      const buyer = lower(r.o.buyer_name);
      const sorted = [...r.msgs].sort((a, b) => messageTime(a) - messageTime(b));
      // Rückwärts, solange der Käufer geschrieben hat: das sind die Nachrichten seit der letzten Antwort des Shops
      let start = sorted.length;
      while (start > 0 && buyer && messageFrom(sorted[start - 1]) === buyer) start -= 1;
      if (start === sorted.length) return;
      unanswered += 1;
      sorted.slice(Math.max(start, sorted.length - MAX_OPEN_PER_ORDER)).forEach((m) => {
        const t = messageTime(m);
        items.push({ order: String(r.o.order_id), id: messageId(m) || `${r.o.order_id}-${t}`, at: t ? new Date(t).toISOString() : null, msg: m });
      });
    });
  }
  if (failed >= 5 && !withMessages) throw new Error(lastError || "Nachrichten-Abfrage fehlgeschlagen");
  items.sort((a, b) => ((b.at || "") > (a.at || "") ? 1 : (b.at || "") < (a.at || "") ? -1 : 0));
  const kept = items.slice(0, MAX_OPEN_ITEMS);
  const feedbackUser = await markFeedbackNotices(kept, creds);
  return { unanswered, items: kept, checkedOrders: candidates.length, ordersWithMessages: withMessages, failed, fields, feedbackUser };
}

export async function fetchBricklink(currentData, opts = {}) {
  const creds = {
    consumerKey: process.env.BRICKLINK_CONSUMER_KEY,
    consumerSecret: process.env.BRICKLINK_CONSUMER_SECRET,
    tokenValue: process.env.BRICKLINK_TOKEN_VALUE,
    tokenSecret: process.env.BRICKLINK_TOKEN_SECRET
  };
  if (Object.values(creds).some((v) => !v)) {
    console.warn("[bricklink] API-Zugangsdaten unvollständig — übersprungen.");
    return null;
  }

  const shipStatuses = (process.env.BRICKLINK_SHIP_STATUSES || DEFAULT_SHIP_STATUSES.join(","))
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  // Unfiled = aktive/offene Bestellungen (Bricklink-Standardsicht).
  const unfiledOrders = await bricklinkGet("/orders", { direction: "in", filed: "false" }, creds);
  // Die Ausgabe landet im Protokoll eines OEFFENTLICHEN Repos (Actions): hier und unten bewusst keine Zahlen aus dem Shop, nur "abgerufen".
  console.log("[bricklink] Offene (unfiled) Bestellungen abgerufen.");

  const pendingShipments = unfiledOrders
    .filter((o) => shipStatuses.includes(String(o.status).toUpperCase()))
    // Bewusst KEINE Kundendaten (kein Name, keine Adresse, kein Betrag, hier auch keine Bestellnummer): das Dashboard braucht nur die Anzahl und den Bestelltag.
    .map((o) => ({
      status: o.status,
      orderedDate: String(o.date_ordered || "").slice(0, 10)
    }))
    .sort((a, b) => String(a.orderedDate).localeCompare(String(b.orderedDate)));

  const patch = {
    bricklinkOrders: {
      checkedAt: new Date().toISOString(),
      openOrdersCount: unfiledOrders.length,
      pendingShipments
    }
  };

  // Offene Käufer-Nachrichten (zu Bestellungen). Eigener try/catch: ein Fehler hier darf Versand-Alarm und Umsatzcharts nicht mitreißen.
  // Bei einem Fehler bleibt der letzte gute Stand in data.bricklinkMessages stehen, nur lastError wird gesetzt (deepMerge in sync-all.mjs).
  if (MESSAGES_ENABLED) {
    try {
      const res = await fetchUnansweredMessages(unfiledOrders, creds);
      console.log(`[bricklink] Nachrichten abgerufen${res.failed ? ` (${res.failed} Abfragen fehlgeschlagen)` : ""}.`);
      patch.bricklinkMessages = { checkedAt: new Date().toISOString(), ...res, lastError: null };
    } catch (err) {
      console.error("[bricklink] Nachrichten übersprungen:", err.message);
      patch.bricklinkMessages = { lastError: String(err.message || err).slice(0, 160), lastErrorAt: new Date().toISOString() };
    }
  }

  // Bestellungen, deren Positionen für die Bestseller gebraucht werden (gleiche Auswahl wie die Monatsliste: nicht storniert, seit Beginn der Monatsliste)
  const salesOrders = [];

  // Filed = archivierte/abgeschlossene Bestellungen. Für die Umsatz-Trends brauchen wir
  // auch die, sonst würden abgeschlossene Wochen/Monate als 0€ erscheinen. Eigener
  // try/catch, falls "filed" als Filter in deinem API-Zugang anders/nicht unterstützt wird —
  // dann läuft der Rest (Versand-Alarm) trotzdem weiter, nur die Umsatzcharts bleiben leer.
  try {
    const filedOrders = await bricklinkGet("/orders", { direction: "in", filed: "true" }, creds);
    console.log("[bricklink] Archivierte (filed) Bestellungen abgerufen.");

    const allOrders = [...unfiledOrders, ...filedOrders];
    const seen = new Set();
    // Beginn jeweils am Montag der ältesten Woche (nicht mitten in der Woche), damit auch die älteste Woche vollständig ist
    const weeksCutoff = new Date(`${isoWeekStart(new Date(Date.now() - REVENUE_WEEKS * 7 * 86400000))}T00:00:00Z`);
    const monthsCutoff = monthsAgo(REVENUE_MONTHS);
    const fetchCutoff = weeksCutoff < monthsCutoff ? weeksCutoff : monthsCutoff;

    const weeklyOrders = [];
    const monthlyOrders = [];
    // Umsatz je Kalenderjahr (fuer Jahresziele wie "Bricklink-Umsatz 2027"): alle nicht stornierten Bestellungen seit Anfang des Vorjahres, unabhaengig vom
    // Fenster der Wochen- und Monatsliste. Gleiche Betragsrechnung (grand_total) wie dort, das Jahr nach dem Bestelldatum (UTC, wie die Monatsschluessel).
    const yearTotals = {};
    const yearsFrom = new Date().getUTCFullYear() - 1;

    allOrders.forEach((o) => {
      if (seen.has(o.order_id)) return;
      seen.add(o.order_id);
      if (NON_REVENUE_STATUSES.includes(String(o.status).toUpperCase())) return;
      const orderedAt = new Date(o.date_ordered);
      if (Number.isNaN(orderedAt.getTime())) return;

      const amount = Number(o.cost?.grand_total ?? 0);
      const orderYear = orderedAt.getUTCFullYear();
      if (orderYear >= yearsFrom && Number.isFinite(amount)) yearTotals[orderYear] = (yearTotals[orderYear] || 0) + amount;
      if (orderedAt < fetchCutoff) return;
      if (orderedAt >= weeksCutoff) weeklyOrders.push({ key: isoWeekStart(orderedAt), amount });
      if (orderedAt >= monthsCutoff) {
        monthlyOrders.push({ key: o.date_ordered.slice(0, 7), amount });
        salesOrders.push({ id: o.order_id, month: o.date_ordered.slice(0, 7) });
      }
    });

    const weekly = aggregateBy(weeklyOrders, "weekStart");
    const monthly = aggregateBy(monthlyOrders, "month");
    const currency = allOrders.find((o) => o.cost?.currency_code)?.cost?.currency_code || "EUR";

    // weeklyFrom/monthlyFrom: ab wann die Listen vollständig sind (Wochen und Monate ohne Bestellung fehlen in weekly/monthly, sind aber keine Lücke)
    patch.bricklinkRevenue = {
      checkedAt: new Date().toISOString(), currency, weekly, monthly,
      weeklyFrom: weeksCutoff.toISOString().slice(0, 10), monthlyFrom: monthsCutoff.toISOString().slice(0, 7),
      yearTotals: Object.fromEntries(Object.entries(yearTotals).map(([y, v]) => [y, Math.round(v * 100) / 100]))
    };
  } catch (err) {
    console.error("[bricklink] Umsatz-Trend übersprungen (filed-Abfrage fehlgeschlagen):", err.message);
  }

  // Inventar (EIN Aufruf für beides): die Teile-Summe fürs "100.000 Teile"-Ziel und die Lager-Zahlen fürs Shop-Radar (data.bricklinkInventory: Lots,
  // Wert, Alter, neu eingestellt, siehe lib/inventory.mjs). Unabhängig von den Bestellungen oben und mit eigenem try/catch, damit ein Fehler hier weder
  // den Versand-Alarm noch die Umsatzcharts mitreißt (und umgekehrt) - Ziel und Lager bleiben dann einfach beim letzten bekannten Stand.
  try {
    const lots = await fetchInventory(creds);
    // Eine leere Antwort ist bei einem laufenden Shop eher ein Aussetzer der API als Wirklichkeit: nichts überschreiben
    if (!lots.length) throw new Error("Inventar-Antwort war leer");
    console.log("[bricklink] Inventar abgerufen.");
    if (currentData?.goals?.some((g) => g.id === "bricklink-parts")) {
      const totalItems = lots.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
      patch.goals = (patch.goals || currentData.goals).map((g) =>
        g.id === "bricklink-parts" ? { ...g, current: totalItems } : g
      );
    }
    patch.bricklinkInventory = summarizeInventory(lots, {
      currency: patch.bricklinkRevenue?.currency,
      previousWeekly: currentData?.bricklinkInventory?.weekly
    });
    // Rabatt-Wache (lib/discounts.mjs): welche Lots haben einen Rabatt und seit wann
    patch.bricklinkDiscounts = { checkedAt: new Date().toISOString(), ...trackDiscounts({ lots, previous: currentData?.bricklinkDiscounts, history: opts.history, today: new Date().toISOString().slice(0, 10) }) };
    // Preis-Check (eigener try/catch: ein Fehler hier lässt das Lager stehen)
    if (PRICE_ENABLED) {
      try {
        const res = await fetchPriceCheck(lots, currentData?.bricklinkPrices, patch.bricklinkRevenue?.currency || "EUR", creds, new Date());
        console.log("[bricklink] Preis-Check aktualisiert.");
        if (res) patch.bricklinkPrices = res;
      } catch (err) {
        console.error("[bricklink] Preis-Check übersprungen:", err.message);
      }
    }
  } catch (err) {
    console.error("[bricklink] Inventar übersprungen:", err.message);
  }

  // Farbnamen für die Listen (die Inventar-Antwort kennt nur die Farbnummer): ein Aufruf, bei einem Fehler zeigt das Radar die Nummer
  const needColors = [patch.bricklinkInventory?.slow, patch.bricklinkPrices?.over, patch.bricklinkPrices?.under, patch.bricklinkPrices?.done, patch.bricklinkDiscounts?.items].filter((l) => Array.isArray(l) && l.length);
  if (needColors.length) {
    try {
      const colors = await bricklinkGet("/colors", {}, creds);
      const byId = new Map((Array.isArray(colors) ? colors : []).map((c) => [Number(c.color_id), String(c.color_name || "").slice(0, 40)]));
      needColors.forEach((list) => list.forEach((s) => { s.colorName = byId.get(s.color) || ""; }));
      console.log("[bricklink] Farbnamen abgerufen.");
    } catch (err) {
      console.error("[bricklink] Farbnamen übersprungen:", err.message);
    }
  }

  // Bestseller pro Monat (data.bricklinkSales, siehe lib/sales.mjs): eigener try/catch, bei einem Fehler bleibt der letzte Stand stehen
  if (SALES_ENABLED && salesOrders.length) {
    try {
      const withItems = await fetchOrderItems(salesOrders, creds);
      console.log("[bricklink] Positionen der Bestellungen abgerufen.");
      patch.bricklinkSales = summarizeSales(withItems, { currency: patch.bricklinkRevenue?.currency });
    } catch (err) {
      console.error("[bricklink] Bestseller übersprungen:", err.message);
    }
  }

  return patch;
}
