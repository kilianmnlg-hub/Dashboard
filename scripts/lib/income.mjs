// Einnahmen-Schaetzung fuer einen YouTube-Kanal aus dem oeffentlichen Aufrufzaehler (statistics.viewCount der Data API, ohne Anmeldung).
// Der Sync merkt sich einmal am Tag den Stand des Zaehlers in business.<Kanal>.income.views ({ "JJJJ-MM-TT": Zaehler }). Der Unterschied zwischen zwei Tagen sind die
// Aufrufe in diesem Zeitraum, mal rpm (Euro je 1.000 Aufrufe, Standard 2, in income.rpm von Hand aenderbar) die geschaetzten Einnahmen.
// Das ist eine Schaetzung: der Zaehler zaehlt alle oeffentlichen Aufrufe des Kanals (auch Shorts), nicht die Wiedergaben aus dem Studio, und den echten Umsatz kennt nur das Studio.
// Reine Funktionen ohne Node-Abhaengigkeiten, damit sie sich auch im Browser testen lassen (wie lib/goalplan.mjs).

export const DEFAULT_RPM = 2;
const KEEP_DAYS = 400; // so lange bleiben die Tagesstaende (Monatswerte bis ins Vorjahr)
const DAY_RX = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86400000;

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const round2 = (n) => Math.round(n * 100) / 100;
const dayNum = (key) => Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / DAY_MS;
const dayKey = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const monthStart = (key) => key.slice(0, 7) + "-01";
const nextMonthStart = (key) => {
  const y = +key.slice(0, 4), m = +key.slice(5, 7);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
};

// Stand des Zaehlers an einem Tag: genau, sonst linear zwischen den beiden Nachbarstaenden; null ausserhalb der Aufzeichnung. series: nach Datum sortiert [[Tag, Zaehler], ...]
function counterAt(series, key) {
  let before = null, after = null;
  for (const e of series) {
    if (e[0] <= key) before = e;
    if (e[0] >= key) {
      after = e;
      break;
    }
  }
  if (!before || !after) return null;
  if (before[0] === after[0]) return before[1];
  const t = (dayNum(key) - dayNum(before[0])) / (dayNum(after[0]) - dayNum(before[0]));
  return before[1] + (after[1] - before[1]) * t;
}

// Aus den Tagesstaenden die Zahlen zum Anzeigen: letzte 28 Tage (erst, wenn die Aufzeichnung so weit zurueckreicht) und je Kalendermonat.
// last28 und last28Views sind null, solange weniger als 28 Tage Verlauf da sind; sonst gilt der Zeitraum vom juengsten Stand bis zum juengsten Stand, der mindestens
// 28 Tage zurueckliegt (bei Luecken laenger, dann auf 28 Tage umgerechnet). Monate: Anfang und Ende des Monats werden bei Luecken zwischen den Nachbarstaenden geschaetzt;
// "partial" bei einem Monat, der noch laeuft oder dessen Anfang vor der Aufzeichnung liegt ("from" = erster Tag der Aufzeichnung in diesem Monat).
export function deriveIncome(views, rpm) {
  const series = Object.entries(views || {}).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const out = { asOf: null, last28: null, last28Views: null, months: [] };
  if (!series.length) return out;
  const first = series[0][0], [lastKey, lastVal] = series[series.length - 1];
  out.asOf = lastKey;

  const lastDay = dayNum(lastKey);
  for (let i = series.length - 2; i >= 0; i--) {
    if (dayNum(series[i][0]) <= lastDay - 28) {
      const span = lastDay - dayNum(series[i][0]);
      out.last28Views = Math.round((Math.max(0, lastVal - series[i][1]) * 28) / span);
      out.last28 = round2((out.last28Views * rpm) / 1000);
      break;
    }
  }

  const months = [];
  for (let m = monthStart(first); m <= lastKey; m = nextMonthStart(m)) {
    const next = nextMonthStart(m), a = counterAt(series, m), ended = next <= lastKey;
    const startVal = a !== null ? a : series[0][1];
    const endVal = ended ? counterAt(series, next) : lastVal;
    if (endVal === null) continue;
    const n = Math.max(0, endVal - startVal);
    const row = { month: m.slice(0, 7), views: Math.round(n), eur: round2((n * rpm) / 1000) };
    if (a === null || !ended) {
      row.partial = true;
      if (a === null) row.from = first;
    }
    months.push(row);
  }
  out.months = months.slice(-14);
  return out;
}

// Neuer Stand von business.<Kanal>.income: prev = der bisherige, viewCount = Zaehler jetzt, todayKey = heutiges Datum (deutsche Zeit).
// Ein Wert gilt je Tag nur einmal (der zuletzt abgerufene), ungueltige oder zu alte Eintraege fallen weg; rpm bleibt, was dort steht.
export function updateIncome(prev, viewCount, todayKey, defaultRpm = DEFAULT_RPM) {
  const old = prev && typeof prev === "object" ? prev : {};
  const rpm = isNum(old.rpm) && old.rpm > 0 ? old.rpm : defaultRpm;
  const views = {};
  for (const [d, v] of Object.entries(old.views && typeof old.views === "object" ? old.views : {})) {
    if (DAY_RX.test(d) && isNum(v) && v >= 0) views[d] = v;
  }
  if (DAY_RX.test(todayKey || "") && isNum(viewCount) && viewCount >= 0) views[todayKey] = viewCount;
  const oldest = DAY_RX.test(todayKey || "") ? dayKey(dayNum(todayKey) - KEEP_DAYS) : "";
  const sorted = {};
  Object.keys(views).sort().forEach((d) => {
    if (d >= oldest) sorted[d] = views[d];
  });
  return { rpm, views: sorted, ...deriveIncome(sorted, rpm) };
}
