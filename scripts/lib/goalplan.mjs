// Zielplan: die Ziele fuers naechste Jahr stehen schon vorher in data.js unter "goalPlan" ({ from: "JJJJ-MM-TT", goals: [ ... ] }). Das Dashboard
// zeigt bis dahin weiter die aktuellen Ziele ("goals"), vom Plan sieht man nichts. Jeder Lauf von scripts/sync-all.mjs (auch der stuendliche Schnellcheck) ruft
// applyGoalPlan() vor den Abrufen auf: ab dem Stichtag (deutsche Zeit) ersetzen die Ziele des Plans die alten, die alten stehen mit ihrem Endstand in "goalHistory",
// der Plan verschwindet. Die Seite selbst wechselt zur selben Zeit schon im Arbeitsspeicher (private.js), bis der Sync den Wechsel festgeschrieben hat.
// Ziele mit derselben id behalten ihren Stand (Abos, Follower, Teile holt der Sync gleich danach neu), neue Ziele starten mit dem "current" aus dem
// Plan (sonst 0). Ein fehlerhafter Plan wird NICHT uebernommen: die alten Ziele bleiben, der Sync laeuft normal weiter und meldet das im Protokoll.
// Reine Funktionen ohne Node-Abhaengigkeiten, damit sie sich auch im Browser testen lassen (wie lib/uploads.mjs).

const DAY_RX = /^\d{4}-\d{2}-\d{2}$/;

// Heutiges Datum in deutscher Zeit (JJJJ-MM-TT): der Sync laeuft auf einem Server in UTC, kurz nach Mitternacht waere dort noch der Vortag
export function berlinDate(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(now)
      .map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day}`;
}

// Was am Plan nicht stimmt (leere Liste = in Ordnung)
export function planProblems(plan) {
  if (!plan || typeof plan !== "object") return ["kein Plan"];
  const bad = [];
  if (!DAY_RX.test(plan.from || "")) bad.push("from fehlt oder ist kein Datum (JJJJ-MM-TT)");
  if (!Array.isArray(plan.goals) || !plan.goals.length) {
    bad.push("goals fehlt oder ist leer");
    return bad;
  }
  const ids = new Set();
  plan.goals.forEach((g, i) => {
    if (!g || typeof g.id !== "string" || !g.id) {
      bad.push(`Ziel ${i + 1}: id fehlt`);
      return;
    }
    if (ids.has(g.id)) bad.push(`${g.id}: id doppelt`);
    ids.add(g.id);
    if (typeof g.label !== "string" || !g.label) bad.push(`${g.id}: label fehlt`);
    if (!(typeof g.target === "number" && g.target > 0)) bad.push(`${g.id}: target muss eine Zahl groesser 0 sein`);
    if (!DAY_RX.test(g.due || "")) bad.push(`${g.id}: due fehlt oder ist kein Datum (JJJJ-MM-TT)`);
    if (typeof g.unit !== "string") bad.push(`${g.id}: unit fehlt`);
    if (g.current !== undefined && typeof g.current !== "number") bad.push(`${g.id}: current muss eine Zahl sein`);
  });
  return bad;
}

// Setzt den Plan um, sobald today (JJJJ-MM-TT, deutsche Zeit) den Stichtag erreicht hat. Aendert data direkt.
// Rueckgabe: { applied: false } (kein Plan oder noch nicht dran), { applied: false, problems: [...] } (Plan fehlerhaft) oder { applied: true, from, count }.
export function applyGoalPlan(data, today) {
  const plan = data && data.goalPlan;
  if (!plan) return { applied: false };
  const problems = planProblems(plan);
  if (problems.length) return { applied: false, problems };
  if (!DAY_RX.test(today || "") || today < plan.from) return { applied: false };
  const old = Array.isArray(data.goals) ? data.goals : [];
  const byId = new Map(old.map((g) => [g.id, g]));
  data.goalHistory = Array.isArray(data.goalHistory) ? data.goalHistory : [];
  data.goalHistory.push({ until: plan.from, goals: old });
  data.goals = plan.goals.map((g) => {
    const before = byId.get(g.id);
    const current = before && typeof before.current === "number" ? before.current : typeof g.current === "number" ? g.current : 0;
    return { ...g, current };
  });
  delete data.goalPlan;
  return { applied: true, from: plan.from, count: data.goals.length };
}

// ---------- Ziele, deren Stand sich aus anderen Teilen von data.js ergibt ----------
// Ein Abruf legt die Rohzahlen ab (Lager, Umsatz je Jahr, Aufrufe), hier werden sie auf die Ziele verteilt. Eine Quelle gibt eine Zahl zurueck oder null,
// wenn ihre Rohzahl noch fehlt (dann bleibt der bisherige Stand des Ziels). Ziele mit Zaehler im Dashboard selbst (z.B. Gym aus dem Habit-Tracker, "source")
// stehen hier nicht: die rechnet die Seite live.
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const yearOf = (g) => String((g && g.due) || "").slice(0, 4);
const round2 = (n) => Math.round(n * 100) / 100;

export const GOAL_SOURCES = {
  // alle Lots im Shop: die sichtbaren plus die im Stockroom (wie die Teile des Ziels "bricklink-parts")
  "bricklink-lots": (g, d) => {
    const i = d.bricklinkInventory;
    return i && isNum(i.lots) ? i.lots + (isNum(i.stockroomLots) ? i.stockroomLots : 0) : null;
  },
  // Minifiguren als Stueckzahl (nicht Lots), inklusive Stockroom
  "bricklink-minifigs": (g, d) => {
    const i = d.bricklinkInventory;
    return i && isNum(i.minifigs) ? i.minifigs : null;
  },
  // Umsatz aller Bestellungen des Jahres der Frist (bricklinkRevenue.yearTotals, siehe scripts/fetchers/bricklink.mjs); ohne Bestellung im Jahr 0
  "bricklink-umsatz": (g, d) => {
    const t = d.bricklinkRevenue && d.bricklinkRevenue.yearTotals;
    if (!t || typeof t !== "object") return null;
    return round2(isNum(t[yearOf(g)]) ? t[yearOf(g)] : 0);
  },
  // geschaetzte Einnahmen der letzten 28 Tage (aus den Aufrufen des Kanals mal Preis je 1.000); solange es die Schaetzung nicht gibt, bleibt der von Hand eingetragene Wert
  "bricks-umsatz": (g, d) => {
    const inc = d.business && d.business.bricksOnTheFloor && d.business.bricksOnTheFloor.income;
    return inc && isNum(inc.last28) ? inc.last28 : null;
  }
};

// Setzt "current" der Ziele aus GOAL_SOURCES, in den laufenden Zielen und im vorbereiteten Plan (damit der Plan am Stichtag schon stimmt).
// Gibt zurueck, wie viele Ziele einen neuen Stand bekommen haben.
export function refreshGoalValues(data) {
  let n = 0;
  const lists = [data && data.goals, data && data.goalPlan && data.goalPlan.goals];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const g of list) {
      const src = g && GOAL_SOURCES[g.id];
      if (!src) continue;
      const v = src(g, data);
      if (isNum(v) && v !== g.current) {
        g.current = v;
        n++;
      }
    }
  }
  return n;
}
