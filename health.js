/* Gesundheit: Schritte, Schlaf (mit eigenem Sleep Score), Ruhepuls, Gewicht und Aktivitaeten aus der Google Health API (health.googleapis.com).
   Die Werte werden bei jedem Oeffnen frisch geholt und nur im Arbeitsspeicher gehalten: nichts davon wird gespeichert, synchronisiert oder ins Repo geschrieben.
   Anmeldung: derselbe Google-Client und Cloudflare-Worker wie beim Kalender (data.googleCalendar in data.js), aber eigene Token nur fuer die Gesundheits-Rechte.
   Gespeichert werden im Browser nur diese Token. Geladen werden zuerst die letzten 30 Tage, die letzten 365 Tage erst bei "Jahr" oder "Alle Eintraege". */
(function () {
  "use strict";
  const root = document.getElementById("gesundheit");
  if (!root) return;
  const $ = (id) => document.getElementById(id);

  const SCOPE = ["activity_and_fitness", "health_metrics_and_measurements", "sleep"]
    .map((s) => `https://www.googleapis.com/auth/googlehealth.${s}.readonly`).join(" ");
  const API = "https://health.googleapis.com/v4/users/me/dataTypes/";
  const K_TOKEN = "dashboard-health-token", K_REFRESH = "dashboard-health-refresh-token";
  const K_CLIENT = "dashboard-gcal-clientid", K_WORKER = "dashboard-gcal-workerurl";
  const GOAL_STEPS = 10000, GOAL_SLEEP = 480, GOAL_ACTIVE = 150;
  const SHORT = 30, LONG = 365;
  const HABIT_SCORE = 90; /* Naechte ab diesem Score hakt der Habit-Tracker ab, Schritte ab GOAL_STEPS (script.js, checkHealthHabits) */

  const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const MO = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const ls = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* egal */ } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v) => (v === undefined || v === null || v === "" || !isFinite(Number(v)) ? null : Number(v));
  const has = (v) => v !== null && v !== undefined;
  const pad = (n) => String(n).padStart(2, "0");
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const civil = (d) => ({ date: { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() } });
  const civilKey = (c) => (c && c.date ? `${c.date.year}-${pad(c.date.month)}-${pad(c.date.day)}` : "");
  const clock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const today = () => addDays(new Date(), 0);

  const fmt = (n, dec) => (has(n) ? n.toLocaleString("de-DE", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }) : "–");
  const hm = (min) => { if (!has(min)) return "–"; const m = Math.round(min); return `${Math.floor(m / 60)} h ${pad(m % 60)} min`; };
  const shortDay = (d) => `${d.getDate()}.${d.getMonth() + 1}.`;
  const longDay = (d) => `${WD[d.getDay()]}, ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  const mean = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null);
  const values = (list, key) => list.map((x) => x[key]).filter(has);

  let data = {};
  let accessToken = null;
  let days = new Map();
  let acts = [];
  let loadedDays = 0, loadedAt = 0, loading = null, problems = [];
  let range = "week";

  // ---------- Anmeldung ----------
  const clientId = () => (data.googleCalendar && data.googleCalendar.clientId) || ls(K_CLIENT);
  const workerUrl = () => ((data.googleCalendar && data.googleCalendar.workerUrl) || ls(K_WORKER)).replace(/\/$/, "");
  const connected = () => !!(ls(K_REFRESH) || cachedToken());

  function cachedToken() {
    try {
      const t = JSON.parse(ls(K_TOKEN) || "null");
      return t && t.expiresAt > Date.now() + 30000 ? t.access_token : null;
    } catch (e) { return null; }
  }
  function saveToken(token, seconds) {
    accessToken = token;
    lsSet(K_TOKEN, JSON.stringify({ access_token: token, expiresAt: Date.now() + seconds * 1000 }));
  }
  async function refreshToken() {
    const refresh = ls(K_REFRESH), url = workerUrl();
    if (!refresh || !url) return false;
    try {
      const res = await fetch(`${url}/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: refresh }) });
      const payload = await res.json();
      if (!res.ok || !payload.access_token) {
        if (payload.error === "invalid_grant") { lsDel(K_REFRESH); lsDel(K_TOKEN); }
        return false;
      }
      saveToken(payload.access_token, payload.expires_in);
      return true;
    } catch (e) { return false; }
  }

  let gsi = null;
  function loadGsi() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve(true);
    if (!gsi) {
      gsi = new Promise((resolve) => {
        const s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true;
        s.onload = () => resolve(true);
        s.onerror = () => { gsi = null; resolve(false); };
        document.head.appendChild(s);
      });
    }
    return gsi;
  }
  async function connect() {
    if (!clientId() || !workerUrl()) { hint("Die Google-Anmeldung ist noch nicht eingerichtet. Verbinde zuerst den Kalender (README, Abschnitt \"Google Kalender\")."); return; }
    if (!(await loadGsi())) { hint("Der Google-Anmeldedienst ist gerade nicht erreichbar. Bitte später noch einmal versuchen."); return; }
    window.google.accounts.oauth2.initCodeClient({
      client_id: clientId(),
      scope: SCOPE,
      include_granted_scopes: false,
      ux_mode: "popup",
      access_type: "offline",
      prompt: "consent",
      error_callback: (e) => hint(e && e.type === "popup_failed_to_open" ? "Der Browser hat das Google-Fenster blockiert. Bitte Pop-ups erlauben und noch einmal tippen." : "Anmeldung abgebrochen."),
      callback: async (resp) => {
        if (resp.error || !resp.code) { hint(`Anmeldung nicht abgeschlossen: ${resp.error || "kein Code erhalten"}`); return; }
        try {
          const res = await fetch(`${workerUrl()}/exchange`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: resp.code }) });
          const payload = await res.json();
          if (!res.ok || !payload.access_token) throw new Error(payload.error_description || payload.error || `Status ${res.status}`);
          saveToken(payload.access_token, payload.expires_in);
          if (payload.refresh_token) lsSet(K_REFRESH, payload.refresh_token);
          showConnected();
          await load(SHORT, true);
        } catch (e) { hint(`Verbinden fehlgeschlagen: ${e.message}`); }
      }
    }).requestCode();
  }
  function disconnect() {
    lsDel(K_TOKEN); lsDel(K_REFRESH);
    accessToken = null; days = new Map(); acts = []; loadedDays = 0; problems = [];
    showConnected(); renderAll();
  }

  // ---------- Abruf ----------
  async function api(path, init, retried) {
    const res = await fetch(API + path, { ...init, headers: { ...((init && init.headers) || {}), Authorization: `Bearer ${accessToken}` } });
    if (res.status === 401 && !retried && (await refreshToken())) return api(path, init, true);
    if (!res.ok) {
      let message = `Status ${res.status}`;
      try { message = (await res.json()).error.message || message; } catch (e) { /* keine Meldung */ }
      const err = new Error(message); err.status = res.status; throw err;
    }
    return res.json();
  }

  /* Tageswerte (Summe/Schnitt je Kalendertag), in Stuecken von hoechstens maxDays Tagen */
  async function rollup(type, from, to, maxDays) {
    const out = [];
    for (let start = from; start < to; start = addDays(start, maxDays)) {
      const end = addDays(start, maxDays) < to ? addDays(start, maxDays) : to;
      let pageToken = "";
      do {
        const body = { range: { start: civil(start), end: civil(end) }, windowSizeDays: 1, pageSize: maxDays };
        if (pageToken) body.pageToken = pageToken;
        const payload = await api(`${type}/dataPoints:dailyRollUp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        out.push(...(payload.rollupDataPoints || []));
        pageToken = payload.nextPageToken || "";
      } while (pageToken);
    }
    return out;
  }
  /* Einzelne Eintraege (zusammengefuehrt aus allen Quellen wie in der App) */
  async function reconcile(type, pageSize, filter) {
    const out = [];
    let pageToken = "", pages = 0;
    do {
      const q = new URLSearchParams({ pageSize: String(pageSize) });
      if (filter) q.set("filter", filter);
      if (pageToken) q.set("pageToken", pageToken);
      const payload = await api(`${type}/dataPoints:reconcile?${q}`);
      out.push(...(payload.dataPoints || []));
      pageToken = payload.nextPageToken || "";
    } while (pageToken && ++pages < 60);
    return out;
  }

  function jobs(from, to, map, activities) {
    const row = (key) => {
      if (!map.has(key)) {
        if (key < keyOf(from) || key >= keyOf(to)) return null;
        const [y, m, d] = key.split("-").map(Number);
        map.set(key, { date: new Date(y, m - 1, d) });
      }
      return map.get(key);
    };
    const roll = (type, field, maxDays, apply) => async () => {
      (await rollup(type, from, to, maxDays)).forEach((p) => {
        const r = p[field] && row(civilKey(p.civilStartTime));
        if (r) apply(r, p[field]);
      });
    };
    const daily = (type, field, apply) => async () => {
      (await reconcile(type, 1000)).forEach((p) => {
        const v = p[field];
        const r = v && v.date && row(civilKey({ date: v.date }));
        if (r) apply(r, v);
      });
    };
    return [
      ["Schritte", roll("steps", "steps", 90, (r, v) => { r.steps = num(v.countSum); })],
      ["Strecke", roll("distance", "distance", 90, (r, v) => { const mm = num(v.millimetersSum); r.km = has(mm) ? mm / 1e6 : null; })],
      ["Etagen", roll("floors", "floors", 90, (r, v) => { r.floors = num(v.countSum); })],
      ["Kalorien", roll("active-energy-burned", "activeEnergyBurned", 90, (r, v) => { r.kcal = num(v.kcalSum); })],
      ["Aktive Minuten", roll("active-minutes", "activeMinutes", 14, (r, v) => {
        r.actMin = (v.activeMinutesRollupByActivityLevel || []).filter((x) => x.activityLevel === "MODERATE" || x.activityLevel === "VIGOROUS")
          .reduce((s, x) => s + (num(x.activeMinutesSum) || 0), 0);
      })],
      ["Höchstpuls", roll("heart-rate", "heartRate", 14, (r, v) => { r.hrMax = num(v.beatsPerMinuteMax); })],
      ["Gewicht", roll("weight", "weight", 90, (r, v) => { const g = num(v.weightGramsAvg); r.kg = has(g) ? g / 1000 : null; })],
      ["Körperfett", roll("body-fat", "bodyFat", 90, (r, v) => { r.fat = num(v.bodyFatPercentageAvg); })],
      ["Ruhepuls", daily("daily-resting-heart-rate", "dailyRestingHeartRate", (r, v) => { r.hr = num(v.beatsPerMinute); })],
      ["HRV", daily("daily-heart-rate-variability", "dailyHeartRateVariability", (r, v) => { r.hrv = num(v.averageHeartRateVariabilityMilliseconds); })],
      ["Sauerstoff", daily("daily-oxygen-saturation", "dailyOxygenSaturation", (r, v) => { r.spo2 = num(v.averagePercentage); })],
      ["Schlaf", async () => {
        const points = await reconcile("sleep", 25, `sleep.interval.civil_end_time >= "${keyOf(from)}" AND sleep.interval.civil_end_time < "${keyOf(to)}"`);
        points.forEach((p) => addSleep(p.sleep, row));
      }],
      ["Training", async () => {
        const points = await reconcile("exercise", 25, `exercise.interval.civil_start_time >= "${keyOf(from)}" AND exercise.interval.civil_start_time < "${keyOf(to)}"`);
        points.forEach((p) => {
          const x = p.exercise;
          if (!x || !x.interval) return;
          const secs = parseFloat(x.activeDuration);
          const min = isFinite(secs) ? secs / 60 : (new Date(x.interval.endTime) - new Date(x.interval.startTime)) / 60000;
          activities.push({ date: new Date(x.interval.startTime), kind: x.displayName || x.exerciseType || "Aktivität", min: Math.round(min), kcal: num(x.metricsSummary && x.metricsSummary.caloriesKcal) });
        });
      }]
    ];
  }

  /* Eine Nacht zaehlt fuer den Tag, an dem man aufwacht; Nickerchen bleiben aussen vor, bei mehreren zaehlt die laengste */
  function addSleep(s, row) {
    if (!s || !s.interval || (s.metadata && s.metadata.nap)) return;
    const start = new Date(s.interval.startTime), end = new Date(s.interval.endTime);
    const r = row(keyOf(end));
    if (!r) return;
    const sum = s.summary || {};
    const stage = {};
    (sum.stagesSummary || []).forEach((x) => { stage[x.type] = num(x.minutes); });
    const asleep = num(sum.minutesAsleep) ?? Math.round((end - start) / 60000);
    if (has(r.asleep) && r.asleep >= asleep) return;
    const stages = has(stage.DEEP) || has(stage.REM);
    r.asleep = asleep;
    r.bed = clock(start); r.wake = clock(end);
    r.awake = num(sum.minutesAwake);
    /* Unruhe = Summe der kurzen Wachmomente (in der App "Restlessness") */
    r.restless = s.shortAwakenings ? Math.round(s.shortAwakenings.reduce((n, x) => n + (new Date(x.endTime) - new Date(x.startTime)) / 60000, 0)) : null;
    r.deep = stages ? stage.DEEP || 0 : null;
    r.rem = stages ? stage.REM || 0 : null;
    r.light = stages ? stage.LIGHT || 0 : null;
    r.parts = null; r.score = null;
    if (stages) {
      /* Eigener Score (Google liefert keinen), an den App-Werten vom 25. bis 27.12.2026 ausgerichtet: 100 Punkte, abgezogen werden
         fehlende Schlafdauer unter 8 h (0,3 je Minute), Unruhe (0,4 je Minute) und Wachzeit (0,25 je Minute) */
      r.parts = [
        Math.round(Math.max(0, GOAL_SLEEP - asleep) * 0.3),
        Math.round((r.restless || 0) * 0.4),
        Math.round((r.awake || 0) * 0.25)
      ];
      r.score = Math.max(0, 100 - r.parts.reduce((a, b) => a + b, 0));
    }
  }

  function load(span, force) {
    if (!connected()) return Promise.resolve();
    if (loading) return loading.then(() => load(span, false));
    if (!force && loadedDays >= span) return Promise.resolve();
    const want = Math.max(span, loadedDays);
    loading = (async () => {
      status("Lade Gesundheitsdaten …");
      accessToken = cachedToken();
      if (!accessToken && !(await refreshToken())) {
        /* Die gespeicherte Anmeldung bleibt, ausser Google hat sie ausdruecklich beendet (dann hat refreshToken sie entfernt) */
        showConnected();
        if (connected()) status("Google ist gerade nicht erreichbar. Die Verbindung bleibt gespeichert, tippe sp\u00e4ter auf \u21bb.");
        else hint("Google hat die Anmeldung beendet. Bitte einmal neu verbinden.");
        return;
      }
      const to = addDays(today(), 1), from = addDays(to, -want);
      const map = new Map(), activities = [], failed = [];
      const queue = jobs(from, to, map, activities);
      const total = queue.length;
      const runner = async () => {
        while (queue.length) {
          const [name, run] = queue.shift();
          try { await run(); } catch (e) { failed.push({ name, message: e.message, status: e.status }); }
        }
      };
      await Promise.all([runner(), runner(), runner(), runner()]);
      problems = failed;
      if (failed.length < total) {
        days = map; acts = activities.sort((a, b) => a.date - b.date);
        loadedDays = want; loadedAt = Date.now();
        const reached = (test) => [...days].filter(([, x]) => test(x)).map(([key]) => key).sort();
        window.DashboardHealth = { goodNights: reached((x) => x.score >= HABIT_SCORE), goodSteps: reached((x) => x.steps >= GOAL_STEPS) };
        document.dispatchEvent(new CustomEvent("health-habits"));
      }
      showConnected(); renderAll(); report();
    })().finally(() => { loading = null; });
    return loading;
  }

  function report() {
    const time = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    if (problems.length && /has not been used|is disabled/i.test(problems[0].message)) {
      status("Die Google Health API ist im Google-Cloud-Projekt des Kalenders noch nicht aktiviert.");
    } else if (problems.length) {
      status(`Nicht geladen: ${problems.map((p) => p.name).join(", ")} (${problems[0].message})`);
    } else if (!days.size && !acts.length) {
      status("Keine Daten gefunden. Ist die Google-Health-App mit diesem Konto eingerichtet und dein Gerät verbunden?");
    } else status(`Aktualisiert · ${time} · letzte ${loadedDays} Tage`);
  }
  const status = (text) => { $("hlStatus").textContent = text; };
  const hint = (text) => { $("hlConnectHint").textContent = text; };
  function showConnected() {
    const on = connected();
    $("hlConnect").hidden = on;
    $("hlFoot").hidden = !on;
    $("hlSync").dataset.on = on ? "1" : "0";
  }

  // ---------- Reihen fuer Diagramme ----------
  const lastDays = (n) => Array.from({ length: n }, (_, i) => {
    const date = addDays(today(), i - n + 1);
    return days.get(keyOf(date)) || { date };
  });
  function points() {
    if (range === "year") {
      const now = today();
      return Array.from({ length: 12 }, (_, i) => {
        const first = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
        const list = [...days.values()].filter((x) => x.date.getFullYear() === first.getFullYear() && x.date.getMonth() === first.getMonth());
        const out = { label: MO[first.getMonth()], full: `${MO[first.getMonth()]} ${first.getFullYear()} (Schnitt pro Tag)` };
        ["steps", "asleep", "deep", "rem", "light", "score", "hr", "kg"].forEach((k) => { out[k] = mean(values(list, k)); });
        return out;
      });
    }
    return lastDays(range === "week" ? 7 : SHORT).map((x) => ({ ...x, label: range === "week" ? WD[x.date.getDay()] : shortDay(x.date), full: `${WD[x.date.getDay()]}, ${shortDay(x.date)}` }));
  }

  // ---------- Kacheln ----------
  const meter = (share) => Array.from({ length: 20 }, (_, i) => `<i class="${i < Math.round((share || 0) * 20) ? "on" : ""}"></i>`).join("");
  const sign = (v) => (Math.abs(v) < 0.05 ? "± " : v > 0 ? "▲ " : "▼ ");
  function latest(key) {
    const list = [...days.values()].filter((x) => has(x[key])).sort((a, b) => a.date - b.date);
    const last = list[list.length - 1];
    if (!last) return { row: null, delta: null, isToday: false };
    const before = list.filter((x) => x.date < last.date && x.date >= addDays(last.date, -7));
    const avg = mean(values(before, key));
    return { row: last, delta: has(avg) ? last[key] - avg : null, isToday: keyOf(last.date) === keyOf(today()) };
  }
  const badge = (delta, text, cls) => (has(delta) ? `<span class="trend-badge ${cls}">${sign(delta)}${text} ggü. 7 Tage</span>` : "");
  const tile = (key, title, value, sub, extra) =>
    `<div class="card span-3 hl-tile" role="button" tabindex="0" data-open="${key}" aria-label="${title}: Details anzeigen"><p class="hl-title">${title}</p><div class="hl-val">${value}</div><p class="hl-sub">${sub}</p>${extra}<span class="hl-more">▶ DETAILS</span></div>`;

  function renderTiles() {
    const st = latest("steps"), sl = latest("asleep"), sc = latest("score"), hr = latest("hr"), kg = latest("kg");
    const when = (x, todayText) => (!x.row ? "noch keine Daten" : x.isToday ? todayText : `am ${shortDay(x.row.date)}`);
    const score = `<div class="hl-score" data-open="score"><span>Sleep Score</span><b>${sc.row ? sc.row.score : "–"} <small>/ 100</small></b></div><p class="hl-own">eigene Berechnung${has(sc.delta) ? ` · <span class="trend-badge ${sc.delta >= 0 ? "up" : "down"}">${sign(sc.delta)}${fmt(Math.abs(sc.delta))}</span>` : ""}</p>`;
    $("hlTiles").innerHTML =
      tile("steps", st.row && !st.isToday ? "Schritte" : "Schritte heute", fmt(st.row && st.row.steps), st.row && !st.isToday ? when(st) : `von ${fmt(GOAL_STEPS)}`,
        `<div class="hl-meter">${meter(st.row ? st.row.steps / GOAL_STEPS : 0)}</div>${badge(st.delta, fmt(Math.abs(st.delta)), st.delta >= 0 ? "up" : "down")}`) +
      tile("sleep", sl.row && !sl.isToday ? "Letzter Schlaf" : "Schlaf letzte Nacht", hm(sl.row && sl.row.asleep), sl.row && !sl.isToday ? when(sl) : `Ziel ${GOAL_SLEEP / 60} h`,
        `<div class="hl-meter">${meter(sl.row ? sl.row.asleep / GOAL_SLEEP : 0)}</div>${badge(sl.delta, `${fmt(Math.abs(sl.delta))} min`, sl.delta >= 0 ? "up" : "down")}${score}`) +
      tile("hr", "Ruhepuls", `${fmt(hr.row && hr.row.hr)} <small>bpm</small>`, when(hr, "heute · niedriger ist meist besser"),
        badge(hr.delta, `${fmt(Math.abs(hr.delta), 1)} bpm`, hr.delta <= 0 ? "up" : "down")) +
      tile("kg", "Gewicht", `${fmt(kg.row && kg.row.kg, 1)} <small>kg</small>`, when(kg, "zuletzt gemessen heute"),
        badge(kg.delta, `${fmt(Math.abs(kg.delta), 1)} kg`, "flat"));
  }

  // ---------- Diagramme ----------
  const tip = $("hlTip");
  function hover(node, text) {
    const show = (e) => {
      tip.textContent = text; tip.hidden = false;
      tip.style.left = `${Math.max(8, Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8))}px`;
      tip.style.top = `${Math.max(8, e.clientY - tip.offsetHeight - 12)}px`;
    };
    node.addEventListener("pointermove", show);
    node.addEventListener("pointerdown", show);
    node.addEventListener("pointerleave", () => { tip.hidden = true; });
  }
  function el(parent, name, attrs, text) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (text !== undefined) n.textContent = text;
    parent.appendChild(n);
    return n;
  }
  /* Zugeklappte Felder haben keine Breite und werden erst beim Aufklappen gezeichnet */
  function frame(id, H) {
    const host = $(id);
    host.textContent = "";
    const W = host.clientWidth;
    if (!W) return null;
    return { svg: el(host, "svg", { viewBox: `0 0 ${W} ${H}`, height: H }), W, H, L: 40, R: 8, T: 10, B: 22 };
  }
  function yAxis(f, min, max, ticks, label) {
    const y = (v) => f.T + (f.H - f.T - f.B) * (1 - (v - min) / (max - min));
    ticks.forEach((t) => {
      el(f.svg, "line", { class: "hl-grid", x1: f.L, x2: f.W - f.R, y1: y(t), y2: y(t) });
      el(f.svg, "text", { x: f.L - 6, y: y(t) + 4, "text-anchor": "end" }, label(t));
    });
    return y;
  }
  function xLabels(f, list, cx) {
    const every = Math.max(1, Math.ceil(list.length / Math.floor((f.W - f.L) / 54)));
    list.forEach((p, i) => {
      if ((list.length - 1 - i) % every === 0) el(f.svg, "text", { x: cx(i), y: f.H - 6, "text-anchor": "middle" }, p.label);
    });
  }
  function hits(f, list, step, text) {
    list.forEach((p, i) => hover(el(f.svg, "rect", { class: "hl-hit", x: f.L + step * i, y: f.T, width: step, height: f.H - f.T - f.B }), `${p.full}\n${text(p)}`));
  }

  function bars(id, list, sleep) {
    const f = frame(id, 210);
    if (!f) return;
    const top = Math.max(0, ...values(list, sleep ? "asleep" : "steps"));
    const max = sleep ? Math.max(600, Math.ceil(top / 120) * 120) : Math.max(15000, Math.ceil(top / 7500) * 7500);
    const ticks = sleep ? [0, 240, 480] : [0, max / 3, (max * 2) / 3, max];
    const y = yAxis(f, 0, max, ticks, (t) => (sleep ? `${t / 60} h` : t ? `${fmt(t / 1000, t % 1000 ? 1 : 0)}k` : "0"));
    const step = (f.W - f.L - f.R) / list.length, bw = Math.max(3, Math.min(34, step - 2));
    const cx = (i) => f.L + step * i + step / 2;
    list.forEach((p, i) => {
      const x = cx(i) - bw / 2;
      if (!sleep) {
        if (has(p.steps)) el(f.svg, "rect", { x, y: y(p.steps), width: bw, height: y(0) - y(p.steps), fill: "var(--hl)" });
      } else if (has(p.deep)) {
        let base = 0;
        ["deep", "rem", "light"].forEach((k) => {
          el(f.svg, "rect", { x, y: y(base + p[k]), width: bw, height: Math.max(0, y(base) - y(base + p[k]) - 2), fill: `var(--${k})` });
          base += p[k];
        });
      } else if (has(p.asleep)) {
        el(f.svg, "rect", { x, y: y(p.asleep), width: bw, height: y(0) - y(p.asleep), fill: "var(--text-faint)" });
      }
    });
    if (!sleep) el(f.svg, "line", { class: "hl-goal", x1: f.L, x2: f.W - f.R, y1: y(GOAL_STEPS), y2: y(GOAL_STEPS) });
    xLabels(f, list, cx);
    hits(f, list, step, (p) => {
      if (!sleep) return has(p.steps) ? `${fmt(p.steps)} Schritte` : "keine Daten";
      if (!has(p.asleep)) return "keine Daten";
      const head = has(p.score) ? `Score   ${fmt(p.score)}\n` : "";
      return `${head}Gesamt  ${hm(p.asleep)}${has(p.deep) ? `\nTief    ${hm(p.deep)}\nREM     ${hm(p.rem)}\nLeicht  ${hm(p.light)}` : "\nohne Schlafphasen"}`;
    });
  }

  function line(id, list, key, unit, dec) {
    const f = frame(id, 170);
    if (!f) return;
    f.R = 14;
    const vals = values(list, key);
    if (!vals.length) { el(f.svg, "text", { x: f.W / 2, y: f.H / 2, "text-anchor": "middle" }, "noch keine Daten"); return; }
    const min = Math.floor(Math.min(...vals)) - 1, max = Math.ceil(Math.max(...vals)) + 1;
    const y = yAxis(f, min, max, [min, (min + max) / 2, max], (t) => fmt(t, t % 1 ? 1 : 0));
    const step = (f.W - f.L - f.R) / list.length;
    const cx = (i) => f.L + step * i + step / 2;
    const dots = list.map((p, i) => (has(p[key]) ? [cx(i), y(p[key]), p[key]] : null)).filter(Boolean);
    el(f.svg, "polyline", { points: dots.map((d) => `${d[0]},${d[1]}`).join(" "), fill: "none", stroke: "var(--hl)", "stroke-width": 2 });
    const [lx, ly, lv] = dots[dots.length - 1];
    el(f.svg, "rect", { x: lx - 5, y: ly - 5, width: 10, height: 10, fill: "var(--hl)", stroke: "var(--surface)", "stroke-width": 2 });
    el(f.svg, "text", { class: "strong", x: Math.min(f.W, lx + 14), y: ly - 10, "text-anchor": "end" }, fmt(lv, dec));
    xLabels(f, list, cx);
    hits(f, list, step, (p) => (has(p[key]) ? `${fmt(p[key], dec)} ${unit}` : "keine Daten"));
  }

  function renderCharts() {
    const list = points();
    const span = range === "week" ? "Letzte 7 Tage" : range === "month" ? "Letzte 30 Tage" : "Letzte 12 Monate, Tagesschnitt je Monat";
    const avg = (k) => mean(values(list, k));
    const summary = (id, v, text) => { $(id).textContent = has(v) ? `Ø ${text}` : "–"; };
    summary("hlStepsSum", avg("steps"), fmt(avg("steps")));
    summary("hlSleepSum", avg("asleep"), hm(avg("asleep")));
    summary("hlScoreSum", avg("score"), `${fmt(avg("score"))} / 100`);
    summary("hlHrSum", avg("hr"), `${fmt(avg("hr"))} bpm`);
    summary("hlKgSum", avg("kg"), `${fmt(avg("kg"), 1)} kg`);
    $("hlStepsSub").textContent = `${span} · gestrichelt: Ziel ${fmt(GOAL_STEPS)}`;
    $("hlSleepSub").textContent = span;
    $("hlScoreSub").textContent = `${span} · eigene Berechnung aus Dauer, Unruhe und Wachzeit`;
    $("hlHrSub").textContent = span;
    $("hlKgSub").textContent = span;
    bars("hlSteps", list, false);
    bars("hlSleep", list, true);
    line("hlScore", list, "score", "Punkte", 0);
    line("hlHr", list, "hr", "bpm", 0);
    line("hlKg", list, "kg", "kg", 1);
  }

  function renderActivity() {
    const now = today(), monday = addDays(now, -((now.getDay() + 6) % 7));
    const week = [...days.values()].filter((x) => x.date >= monday);
    const vals = values(week, "actMin");
    const sum = vals.length ? vals.reduce((a, b) => a + b, 0) : null;
    $("hlActSum").textContent = has(sum) ? `${fmt(sum)} / ${GOAL_ACTIVE} Min diese Woche` : "–";
    $("hlActMeter").innerHTML = meter(has(sum) ? sum / GOAL_ACTIVE : 0);
    $("hlActList").innerHTML = acts.slice(-3).reverse().map((a) => `<li><span>${esc(a.kind)} · ${WD[a.date.getDay()]} ${shortDay(a.date)}</span><b>${fmt(a.min)} Min</b></li>`).join("") ||
      "<li><span>Keine Aktivitäten aufgezeichnet.</span></li>";
  }

  // ---------- Alle Eintraege je Bereich ----------
  const unit = (v, text, dec) => (has(v) ? `${fmt(v, dec)} ${text}` : "–");
  const ALL = {
    steps: { key: "steps", show: (v) => fmt(v), cols: [["Schritte", (x) => fmt(x.steps)], ["Strecke", (x) => unit(x.km, "km", 1)], ["Verbrannt", (x) => unit(x.kcal, "kcal")], ["Etagen", (x) => fmt(x.floors)]] },
    sleep: { key: "asleep", show: hm, cols: [["Eingeschlafen", (x) => x.bed], ["Aufgewacht", (x) => x.wake], ["Dauer", (x) => hm(x.asleep)], ["Tief", (x) => hm(x.deep)], ["REM", (x) => hm(x.rem)], ["Leicht", (x) => hm(x.light)], ["Wach", (x) => unit(x.awake, "min")], ["Unruhe", (x) => unit(x.restless, "min")]] },
    score: { key: "score", show: (v) => fmt(v), cols: [["Score", (x) => x.score], ["Abzug Dauer", (x) => x.parts[0]], ["Abzug Unruhe", (x) => x.parts[1]], ["Abzug Wach", (x) => x.parts[2]]] },
    hr: { key: "hr", show: (v) => unit(v, "bpm"), cols: [["Ruhepuls", (x) => unit(x.hr, "bpm")], ["Höchstpuls", (x) => unit(x.hrMax, "bpm")], ["HRV", (x) => unit(x.hrv, "ms")], ["Sauerstoff", (x) => unit(x.spo2, "%")]] },
    kg: { key: "kg", show: (v) => unit(v, "kg", 1), cols: [["Gewicht", (x) => unit(x.kg, "kg", 1)], ["Körperfett", (x) => unit(x.fat, "%", 1)]] },
    act: { key: "min", list: () => acts, show: (v) => unit(v, "Min"), cols: [["Aktivität", (x) => esc(x.kind)], ["Dauer", (x) => unit(x.min, "Min")], ["Verbrannt", (x) => unit(x.kcal, "kcal")]] }
  };

  /* Die Liste steht in jedem Feld zum Aufklappen; die Tabelle selbst entsteht erst, wenn sie offen ist, und laedt dann die 365 Tage nach */
  function renderEntries(box) {
    const c = ALL[box.dataset.all];
    const rows = (c.list ? c.list() : [...days.values()].sort((a, b) => a.date - b.date)).filter((x) => has(x[c.key])).reverse();
    const vals = values(rows, c.key);
    const stats = vals.length ? `Schnitt ${c.show(Math.round(mean(vals) * 10) / 10)} · höchster ${c.show(Math.max(...vals))} · niedrigster ${c.show(Math.min(...vals))}` : "noch keine Daten";
    box.querySelector(".hl-n").textContent = `Alle Einträge · ${rows.length}`;
    box.querySelector(".hl-stats").textContent = stats;
    const wrap = box.querySelector(".hl-table-wrap");
    wrap.innerHTML = !box.open ? "" :
      `<table><thead><tr><th>Tag</th>${c.cols.map((k) => `<th>${k[0]}</th>`).join("")}</tr></thead><tbody>` +
      rows.map((x) => `<tr><td>${longDay(x.date)}</td>${c.cols.map((k) => `<td>${k[1](x) ?? "–"}</td>`).join("")}</tr>`).join("") + "</tbody></table>";
  }

  function renderAll() {
    tip.hidden = true;
    renderTiles();
    renderCharts();
    renderActivity();
    root.querySelectorAll(".hl-entries").forEach(renderEntries);
  }

  // ---------- Bedienung ----------
  function openArea(key) {
    const fold = $(`hlFold-${key}`);
    fold.open = true;
    fold.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("hlTiles").addEventListener("click", (e) => { const t = e.target.closest("[data-open]"); if (t) openArea(t.dataset.open); });
  $("hlTiles").addEventListener("keydown", (e) => {
    const t = e.target.closest("[data-open]");
    if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openArea(t.dataset.open); }
  });
  $("hlToggle").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    range = b.dataset.r;
    $("hlToggle").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
    renderAll();
    if (range === "year") load(LONG);
  });
  root.querySelectorAll(".hl-fold").forEach((f) => f.addEventListener("toggle", () => { tip.hidden = true; renderCharts(); }));
  root.querySelectorAll(".hl-entries").forEach((box) => box.addEventListener("toggle", () => {
    renderEntries(box);
    if (box.open) load(LONG);
  }));
  $("hlConnectBtn").addEventListener("click", connect);
  ["pointerenter", "focus", "touchstart"].forEach((ev) => $("hlConnectBtn").addEventListener(ev, loadGsi, { once: true, passive: true }));
  $("hlDisconnect").addEventListener("click", disconnect);
  $("hlReload").addEventListener("click", () => load(Math.max(SHORT, loadedDays), true));
  /* Breite geaendert (Fenster, Handy gedreht, Abschnitt aufgeklappt): Diagramme neu zeichnen */
  let width = 0, timer = null;
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      clearTimeout(timer);
      timer = setTimeout(renderCharts, 150);
    }).observe(root);
  }
  window.addEventListener("scroll", () => { tip.hidden = true; }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && loadedAt && Date.now() - loadedAt > 15 * 60 * 1000) load(Math.max(SHORT, loadedDays), true);
  });

  function start() {
    data = window.DASHBOARD_DATA || {};
    showConnected();
    renderAll();
    load(SHORT, true);
  }
  const P = window.PrivateData;
  if (P && P.ready) P.ready.then(() => { if (P.ok) start(); });
  else start();
})();
