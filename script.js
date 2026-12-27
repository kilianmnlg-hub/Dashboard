(function () {
  const data = window.DASHBOARD_DATA;
  const fmtDE = new Intl.NumberFormat("de-DE");
  const fmtDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  // Früh deklariert (nicht erst beim Tages-To-Do weiter unten), weil auch die
  // Studium-Countdown-Karte in der Goals-Sektion sie schon braucht.
  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escapeHtml = (str) => String(str ?? "").replace(/[&<>"']/g, (c) => ESC_MAP[c]);
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
  // Pixel-Symbole und Wisch-Helfer kommen aus shopping.js (laedt vor diesem Skript). Fehlt die Datei,
  // laeuft alles ohne Symbole weiter.
  const PX = window.PixelSprites || null;
  const pxSpr = (name, size) => (PX ? PX.spr(name, size) : "");

  // ---------- Kleine Belebungs-Helfer (Mikro-Animationen) ----------
  const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Hinweise und kleine Eingabefenster statt alert() und prompt() ----------
  // Blockierende Browser-Dialoge unterbrechen die Seite, sehen in der installierten App haesslich aus und fehlen in eingebetteten
  // Ansichten ganz. toast() zeigt eine kurze Meldung (Klick schliesst sie), askForm() ein kleines Fenster mit Feldern und gibt
  // die Eingaben zurueck (null = abgebrochen). askText() ist der letzte Notnagel fuer Stellen, die synchron fragen muessen.
  const toastHost = document.createElement("div");
  toastHost.id = "toastHost";
  toastHost.setAttribute("aria-live", "polite");
  document.body.appendChild(toastHost);
  function toast(text, kind = "info", ms = 5200) {
    const el = document.createElement("div");
    el.className = `dash-toast ${kind}`;
    el.textContent = text;
    el.addEventListener("click", () => el.remove());
    toastHost.appendChild(el);
    while (toastHost.children.length > 3) toastHost.firstChild.remove();
    setTimeout(() => el.remove(), ms);
  }
  const askText = (message, preset) => {
    try {
      return prompt(message, preset);
    } catch (e) {
      return null; // Umgebung ohne prompt(): wie "abgebrochen" behandeln
    }
  };
  function askForm({ title, sub, fields, okText = "Speichern" }) {
    return new Promise((resolve) => {
      const opener = document.activeElement;
      const ov = document.createElement("div");
      ov.className = "overlay open";
      ov.innerHTML = `<form class="modal ask-modal" role="dialog" aria-modal="true" aria-labelledby="askTitle">
        <div class="modal-head"><h2 id="askTitle">${escapeHtml(title)}</h2><button type="button" class="modal-close" aria-label="Schließen" data-x>×</button></div>
        ${sub ? `<p class="modal-sub">${escapeHtml(sub)}</p>` : ""}
        ${fields
          .map(
            (f, i) => `<label class="ask-field"><span>${escapeHtml(f.label)}</span><input name="f${i}" type="${f.type || "text"}" value="${escapeHtml(f.value ?? "")}"${f.min != null ? ` min="${f.min}"` : ""}${f.max != null ? ` max="${f.max}"` : ""}${f.placeholder ? ` placeholder="${escapeHtml(f.placeholder)}"` : ""}${f.maxlength ? ` maxlength="${f.maxlength}"` : ""} /></label>`
          )
          .join("")}
        <div class="modal-actions"><button type="button" class="btn btn-ghost" data-x>Abbrechen</button><button type="submit" class="btn btn-primary">${escapeHtml(okText)}</button></div>
      </form>`;
      document.body.appendChild(ov);
      const form = ov.querySelector("form");
      const onKey = (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          done(null);
        }
      };
      function done(values) {
        document.removeEventListener("keydown", onKey, true);
        ov.remove();
        if (opener && opener.focus && opener.isConnected) opener.focus();
        resolve(values);
      }
      document.addEventListener("keydown", onKey, true);
      ov.addEventListener("click", (e) => {
        if (e.target === ov || e.target.closest("[data-x]")) done(null);
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        done(fields.map((f, i) => form.elements[`f${i}`].value));
      });
      setTimeout(() => form.elements.f0 && form.elements.f0.focus(), 30);
    });
  }

  // Level-up: die Level-Anzeige oben blinkt kurz mit "LEVEL UP!" (nur Optik)
  function celebrateLevelUp(level, rank, rankUp) {
    const box = document.getElementById("lvlBox");
    if (!box) return;
    box.classList.remove("lvl-up");
    void box.offsetWidth;
    box.classList.add("lvl-up");
    const txt = document.createElement("span");
    txt.className = "lvl-up-txt";
    txt.textContent = rankUp ? `NEUER RANG: ${String(rank).toUpperCase()}!` : "LEVEL UP!";
    box.appendChild(txt);
    pixelBurst(box, "");
    setTimeout(() => { box.classList.remove("lvl-up"); txt.remove(); }, 3200);
  }

  // Kleine Pixel-Belohnung beim Abhaken: Funken und ein Schriftzug an der Stelle des Elements (nur Optik, nichts wird gespeichert)
  let pixelFx = null;
  function pixelBurst(el, label) {
    if (!el || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    if (!pixelFx) { pixelFx = document.createElement("div"); pixelFx.className = "px-fx"; pixelFx.setAttribute("aria-hidden", "true"); document.body.appendChild(pixelFx); }
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (let i = 0; i < 10; i++) {
      const sp = document.createElement("span"), a = (Math.PI * 2 * i) / 10, d = 22 + (i % 3) * 8;
      sp.className = "px-spark";
      sp.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px`;
      pixelFx.appendChild(sp);
      setTimeout(() => sp.remove(), 650);
    }
    if (label) {
      const g = document.createElement("span");
      g.className = "px-gain";
      g.textContent = label;
      g.style.cssText = `left:${x + 10}px;top:${y - 10}px`;
      pixelFx.appendChild(g);
      setTimeout(() => g.remove(), 900);
    }
  }

  // Zaehlt eine Statistik-Zahl beim ersten Rendern kurz hoch statt sie sofort dazustehen zu
  // lassen. Erkennt automatisch die (ggf. deutsch formatierte, z.B. "8.227,1") Zahl im Text
  // und laesst Praefix/Suffix (Waehrungszeichen, Einheiten, umgebender Text) unangetastet.
  function animateStatValue(el) {
    const finalText = el.getAttribute("data-final") ?? el.textContent;
    // Sicherer Ausgangswert zuerst: falls requestAnimationFrame aus irgendeinem Grund nie
    // feuert (z.B. Tab im Hintergrund geoeffnet/noch nicht sichtbar), steht wenigstens sofort
    // die richtige Zahl da, statt dauerhaft leer zu bleiben - die Animation ist nur "on top".
    el.textContent = finalText;
    if (prefersReducedMotion()) return;
    const match = finalText.match(/\d{1,3}(?:\.\d{3})*(?:,\d+)?|\d+(?:,\d+)?/);
    if (!match) return;
    const numStr = match[0];
    const prefix = finalText.slice(0, match.index);
    const suffix = finalText.slice(match.index + numStr.length);
    const decimals = numStr.includes(",") ? numStr.split(",")[1].length : 0;
    const target = parseFloat(numStr.replace(/\./g, "").replace(",", "."));
    if (!isFinite(target) || target === 0) return;
    const duration = 900;
    let start = null;
    function step(ts) {
      if (start === null) start = ts;
      const p = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent =
        prefix + (eased * target).toLocaleString("de-DE", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = finalText;
    }
    requestAnimationFrame(step);
  }

  // Laesst die Kinder einer frisch gerenderten Liste gestaffelt (leicht versetzt)
  // einfliegen statt alle auf einmal dazustehen.
  function staggerListItems(listEl) {
    if (!listEl || prefersReducedMotion()) return;
    Array.from(listEl.children).forEach((li, i) => {
      li.classList.add("li-enter");
      li.style.animationDelay = `${Math.min(i, 8) * 45}ms`;
      li.addEventListener("animationend", () => { li.classList.remove("li-enter"); li.style.animationDelay = ""; }, { once: true });
    });
  }
  // Wie staggerListItems, aber merkt sich per data-Attribut auf dem Listenelement selbst,
  // dass schon einmal gestaffelt wurde - fuer Listen, deren <ul> ueber mehrere Renders hinweg
  // dieselbe DOM-Node bleibt (nur der Inhalt wird ersetzt). Sonst wuerde JEDE Kleinigkeit
  // (ein Haekchen, ein geloeschter Eintrag) die KOMPLETTE Liste erneut einfliegen lassen -
  // das soll nur beim allerersten Anzeigen passieren.
  function staggerListOnce(listEl) {
    if (!listEl || listEl.dataset.staggered) return;
    listEl.dataset.staggered = "1";
    staggerListItems(listEl);
  }
  // Hebt einen einzelnen, gerade neu hinzugefuegten Eintrag kurz hervor - das Gegenstueck zu
  // staggerList* fuer alles, was NACH dem allerersten Rendern dazukommt.
  function flashNewItem(container, id) {
    if (prefersReducedMotion()) return;
    const el = container?.querySelector(`[data-id="${id}"]`);
    if (!el) return;
    el.classList.add("li-enter");
    el.addEventListener("animationend", () => el.classList.remove("li-enter"), { once: true });
  }

  // Laesst die Balken eines .iso-chart-Containers (Umsatz-Charts, Zeit-Balance-Balken) beim
  // Rendern von 0 auf ihre Zielhoehe hochwachsen, statt sofort auf voller Hoehe zu stehen -
  // siehe .iso-chart.grown-Regeln in styles.css. Ohne Animation (reduced motion) einfach
  // direkt den Endzustand setzen.
  function growBarsIn(containerEl) {
    if (!containerEl) return;
    if (prefersReducedMotion()) {
      containerEl.classList.add("grown");
      return;
    }
    containerEl.classList.remove("grown");
    // Erzwungener Reflow: liest eine Layout-Eigenschaft, damit der Browser den Stand OHNE
    // "grown" (Balken bei Hoehe 0) tatsaechlich rendert, bevor die Klasse gleich wieder
    // hinzugefuegt wird - sonst wuerden beide Aenderungen zu einer einzigen Layout-Berechnung
    // zusammengefasst und die Hoehen-Transition faende nie sichtbar statt. Bewusst OHNE
    // requestAnimationFrame-Verzoegerung: die haengt vom naechsten Frame ab, der in einem
    // (noch) nicht sichtbaren/aktiven Tab u.U. nie kommt - dann bliebe "grown" fuer immer
    // fehlen und die Balken blieben unsichtbar bei Hoehe 0.
    void containerEl.offsetWidth;
    containerEl.classList.add("grown");
  }

  // Ziel-Gauge als Ring aus 24 Pixel-Bloecken (Spiel-Lebensring): die ersten "litCount" leuchten in der
  // Zielfarbe, der Rest bleibt in der Ruhefarbe. Das Aufleuchten nacheinander macht CSS (Verzoegerung je
  // Block) - der Endzustand steht also so oder so sofort korrekt da, auch ohne Animation.
  const GAUGE_SEGMENTS = 24;
  function animateGauge(el, pct, accentVar) {
    if (!el) return;
    el.style.removeProperty("background");
    const span = el.querySelector("span");
    const finalLit = Math.round((pct / 100) * GAUGE_SEGMENTS);
    el.querySelectorAll(":scope > i").forEach((i) => i.remove());
    el.insertAdjacentHTML(
      "afterbegin",
      Array.from({ length: GAUGE_SEGMENTS }, (_, i) => `<i class="${i < finalLit ? "on" : ""}" style="--i:${i}"></i>`).join("")
    );
    el.style.setProperty("--gc", accentVar);
    if (span) span.textContent = `${pct.toFixed(0)}%`;
  }

  // ---------- Ziel-Meilenstein-Toasts ("Level Up") ----------
  // Merkt sich pro Ziel die zuletzt gezeigte 10%-Marke, damit der Toast bei jedem Laden nicht
  // erneut fuer laengst erreichte Marken aufploppt - nur ein NEU ueberschrittener 10er-Schritt
  // (60, 70, 80, ...) loest ihn aus. Bewusst NICHT Teil des Cloud-Sync: rein geraetelokale
  // "hab ich das schon gesehen"-Notiz, kein echter Nutzdaten-Zustand.
  const GOAL_MILESTONE_KEY = "dashboard-goal-milestones-seen";
  const loadGoalMilestonesSeen = () => {
    try {
      return JSON.parse(localStorage.getItem(GOAL_MILESTONE_KEY)) || {};
    } catch (e) {
      return {};
    }
  };
  const saveGoalMilestonesSeen = (state) => {
    try {
      localStorage.setItem(GOAL_MILESTONE_KEY, JSON.stringify(state));
    } catch (e) {
      /* Speicher voll oder gesperrt: nur die Merkhilfe geht verloren */
    }
  };
  // Schluessel eines Ziels fuer Belohnung (XP) und Meilenstein-Toasts. Ziele ab 2027 tragen das Jahr ihrer Frist ("bricks-abos@2027"), damit dasselbe Ziel im
  // neuen Jahr von vorn zaehlt (neues Jahresziel = neue Belohnung, neue Toasts); bis 2026 bleibt es die reine id, damit nichts doppelt belohnt wird oder verloren geht.
  const goalKey = (g) => {
    const y = parseInt(String((g && g.due) || "").slice(0, 4), 10);
    return y > 2026 ? `${g.id}@${y}` : g.id;
  };

  let milestoneToastQueue = [];
  let milestoneToastBusy = false;
  function showMilestoneToast(title, sub) {
    let toastEl = document.getElementById("milestoneToast");
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "milestoneToast";
      toastEl.className = "milestone-toast hidden-state";
      toastEl.innerHTML = `
        <svg class="pixel-icon" width="22" height="22" viewBox="0 0 8 8" aria-hidden="true">
          <g fill="var(--status-good)"><rect x="3" y="0" width="2" height="3"/><rect x="0" y="3" width="8" height="2"/><rect x="3" y="5" width="2" height="3"/></g>
        </svg>
        <span><span class="milestone-toast-title"></span><br><span class="milestone-toast-sub"></span></span>
      `;
      document.body.appendChild(toastEl);
    }
    toastEl.querySelector(".milestone-toast-title").textContent = title;
    toastEl.querySelector(".milestone-toast-sub").textContent = sub;
    toastEl.classList.remove("hidden-state");
  }
  function processMilestoneQueue() {
    const next = milestoneToastQueue.shift();
    if (!next) {
      milestoneToastBusy = false;
      const toastEl = document.getElementById("milestoneToast");
      if (toastEl) toastEl.classList.add("hidden-state");
      return;
    }
    milestoneToastBusy = true;
    showMilestoneToast(next.title, next.sub);
    setTimeout(processMilestoneQueue, 3200);
  }
  function queueMilestoneToast(title, sub) {
    milestoneToastQueue.push({ title, sub });
    if (!milestoneToastBusy) processMilestoneQueue();
  }

  // Sicherheitsnetz fuer alle Cloud-Sync-Felder (Habit-Tracker, Video-Ideen, Studium-Termin,
  // Tages-To-Do, Aufgaben): ein Cloud-Stand darf einen nicht-leeren lokalen Stand NIE durch
  // einen leeren ersetzen, selbst wenn er laut Zeitstempel neuer ist. Sonst kann ein Geraet,
  // das ein Feld einfach nie befuellt hat (z.B. noch nie eine Aufgabe eingetragen), beim
  // blossen Sync-Klick echte Daten auf einem anderen Geraet loeschen — genau das ist einmal
  // passiert (leere Todos/Aufgaben von einem ungenutzten Geraet haben echte Eintraege auf
  // einem anderen Geraet ueberschrieben).
  const remoteWins = (remoteUpdatedAt, localUpdatedAt, remoteHasContent, localHasContent) => {
    if (remoteUpdatedAt <= localUpdatedAt) return false;
    if (localHasContent && !remoteHasContent) return false;
    return true;
  };

  // ---------- Cloud-only-Datenhaltung ----------
  // Habits, Aufgaben, To-Dos, Video-Ideen und Studium-Termin liegen NUR in der Cloud
  // (habits-data.json / sync-data.json im Repo). Im Browser steht davon nichts mehr in
  // localStorage: dataStore ist ein reiner Arbeitsspeicher mit derselben getItem/setItem-
  // Schnittstelle und ist nach dem Neuladen leer, bis die Cloud-Daten geladen sind.
  // Im Browser (localStorage) bleiben nur Dinge, die nicht in ein oeffentliches Repo
  // koennen oder rein geraetebezogen sind: GitHub-Token, Kalender-Zugang, Theme,
  // "Meilenstein schon gesehen".
  const cloudMem = new Map();
  const dataStore = {
    getItem: (k) => (cloudMem.has(k) ? cloudMem.get(k) : null),
    setItem: (k, v) => cloudMem.set(k, String(v)),
    removeItem: (k) => cloudMem.delete(k)
  };

  // Einmalige Uebernahme alter lokaler Staende (aus der Zeit vor Cloud-only): sie werden in
  // den Arbeitsspeicher kopiert und nach dem Laden der Cloud ganz normal per Zeitstempel
  // abgeglichen (neuerer Stand gewinnt) und hochgeladen. Erst NACH einem erfolgreichen Push
  // werden die alten localStorage-Eintraege geloescht - so geht nichts verloren, was bisher
  // nur lokal lag (z.B. Aufgaben, die nie hochgeladen wurden).
  const legacyKeysByKind = { habits: [], syncdata: [] };
  (function importLegacyLocalData() {
    try {
      const re = /^dashboard-(habits-v1|tasks-v1|studium-deadline|idea-.+|todo-\d{4}-\d{2}-\d{2})$/;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !re.test(k)) continue;
        cloudMem.set(k, localStorage.getItem(k));
        (k === "dashboard-habits-v1" ? legacyKeysByKind.habits : legacyKeysByKind.syncdata).push(k);
      }
    } catch (e) {
      /* localStorage nicht verfuegbar - dann gibt es auch nichts zu uebernehmen */
    }
  })();
  function clearLegacyKeys(kind) {
    legacyKeysByKind[kind].forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (e) {
        /* egal */
      }
    });
    legacyKeysByKind[kind] = [];
  }

  // Zustand des Cloud-Ladens: "loading" (Seite gesperrt, damit nicht in einen noch leeren
  // Arbeitsspeicher geschrieben und damit die Cloud ueberschrieben wird), "ready" oder
  // "failed" (Cloud nicht erreichbar - weiter gesperrt und automatischer Neuversuch).
  const cloudLoaded = { habits: false, syncdata: false };
  const setCloudState = (state) => {
    document.body.dataset.cloud = state;
    const clTxt = document.getElementById("cloudLoadTxt");
    if (clTxt) clTxt.textContent = state === "failed" ? "CLOUD NICHT ERREICHBAR, NEUER VERSUCH …" : "LADE DEINE DATEN …";
    if (state === "ready") document.dispatchEvent(new CustomEvent("cloud-ready"));
  };
  setCloudState("loading");

  const decodeGithubBase64 = (b64) => decodeURIComponent(escape(atob(String(b64 || "").replace(/\n/g, ""))));

  // Liest eine Daten-Datei immer frisch ueber die GitHub-API (nicht ueber GitHub Pages: dessen
  // CDN liefert bis zu 10 Minuten alte Stände, und auf einem alten Stand weiterzuarbeiten
  // wuerde neuere Aenderungen ueberschreiben). Ein Token ist Pflicht (privates Daten-Repo, siehe unten).
  // 404 = Datei existiert noch nicht -> json: null. Alles andere Unerwartete wirft, damit ein
  // Ladefehler NIE als "leerer Stand" missverstanden wird.
  // Die Daten-Dateien liegen im PRIVATEN Daten-Repo (data.github.dataOwner/dataRepo, gesetzt von private.js), nicht im oeffentlichen Dashboard-Repo.
  // Ein privates Repo antwortet ohne Token und ohne Zugriff mit 404: das darf NIE als "noch kein Stand" gelten, darum wird ohne Token gar nicht gelesen.
  const dataRepoOf = () => ({
    owner: data.github?.dataOwner || data.github?.owner || localStorage.getItem("dashboard-gh-owner"),
    repo: data.github?.dataRepo || data.github?.repo || localStorage.getItem("dashboard-gh-repo")
  });
  async function readCloudJson(file, ref) {
    const { owner, repo } = dataRepoOf();
    const token = localStorage.getItem("dashboard-gh-token");
    if (!owner || !repo) throw new Error("Repo nicht konfiguriert");
    if (!token) throw new Error("GitHub-Token fehlt");
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${file}${ref ? "?ref=" + encodeURIComponent(ref) : ""}`;
    const res = await fetch(url, { cache: "no-store", headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` } });
    if (res.status === 404) return { json: null, sha: null };
    if (!res.ok) throw new Error(res.status === 403 ? "GitHub-Limit erreicht oder Zugriff verweigert (403)" : `Status ${res.status}`);
    const meta = await res.json();
    let json = null;
    try {
      json = JSON.parse(decodeGithubBase64(meta.content));
    } catch (e) {
      /* Datei leer oder kein valides JSON - als "noch kein Stand" behandeln */
    }
    return { json, sha: meta.sha };
  }

  // ---------- Auto-Sync ----------
  // Statt jedes Mal auf "Sync" klicken zu muessen: jede Aenderung an Habit-Tracker,
  // Video-Ideen, Studium-Termin, Tages-To-Do oder Aufgaben stoesst nach kurzer Pause
  // (debounced, damit z.B. mehrere Habit-Klicks hintereinander nur EINEN Push ausloesen)
  // automatisch einen Push an - aber NUR fuer die eine Datei, die den geaenderten Bereich
  // enthaelt (habits-data.json ODER sync-data.json), nicht beide zusammen. Eigener Timer
  // pro "kind", damit z.B. ein Habit-Klick kurz nach einer Todo-Aenderung deren noch
  // ausstehenden Push nicht versehentlich verwirft (ein gemeinsamer Timer wuerde das tun).
  // Bewusst NUR, wenn schon ein GitHub-Token hinterlegt ist - sonst wuerde die allererste
  // Kleinigkeit (ein Haekchen, ein Todo) einen ueberraschenden Token-Prompt ausloesen,
  // obwohl der Nutzer nur etwas eintragen wollte. Ohne Token bleibt es beim bisherigen
  // Verhalten: alles landet trotzdem sofort in localStorage, die Cloud wird erst beim
  // naechsten manuellen Sync-Klick aktuell. Die "Sync"-Button-Aktion selbst (Business-
  // Daten-Workflow) bleibt bewusst manuell/taeglich - eine Habit-Aenderung soll nicht
  // nebenbei einen 15-30s-GitHub-Actions-Lauf samt YouTube-/Bricklink-API-Aufrufen anstossen.
  const autoSyncStatusEl = document.getElementById("autoSyncStatus");
  function setAutoSyncStatus(state, detail) {
    if (!autoSyncStatusEl) return;
    const time = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const map = {
      saving: "Speichere…",
      saved: `Automatisch gesichert · ${time}`,
      error: `Auto-Sync fehlgeschlagen${detail ? " — " + detail : ""}`,
      "no-token": "Nicht gespeichert — GitHub-Token fehlt (Änderungen gehen beim Schließen verloren)",
      "cloud-failed": "Cloud nicht erreichbar — Änderungen gesperrt, neuer Versuch läuft"
    };
    autoSyncStatusEl.hidden = false;
    autoSyncStatusEl.dataset.s = state; // das Pixel-Quadrat vor dem Text (Farbe je Zustand) kommt aus dem CSS
    // Auf schmaleren Bildschirmen blendet das CSS den Wortlaut aus (nur Wolke und Uhrzeit); lange Meldungen werden gekuerzt, der
    // volle Text steht im Tooltip.
    const text = map[state] || "";
    if (state === "saved") autoSyncStatusEl.innerHTML = `<span class="as-w">Automatisch gesichert · </span>${time}`;
    else autoSyncStatusEl.textContent = text;
    autoSyncStatusEl.title = text;
  }

  // Seit Cloud-only ist der Auto-Sync der EINZIGE Weg, auf dem Aenderungen gespeichert werden
  // (es gibt keine lokale Kopie mehr). Deshalb: kurze Pause (700 ms, nur um schnelle Klicks
  // zu einem Push zu buendeln), pro Datei hoechstens ein Push gleichzeitig (weitere Aenderungen
  // waehrend eines laufenden Pushs loesen direkt danach einen weiteren aus), bei einem
  // Konflikt (409, anderes Geraet hat parallel geschrieben) zwei automatische Neuversuche,
  // und eine Warnung beim Schliessen des Tabs, solange noch etwas nicht gespeichert ist.
  // Fehlt der Token, wird einmal pro Sitzung danach gefragt - ohne ihn kann nichts
  // gespeichert werden.
  const autoSyncTimers = {};
  const autoSyncInFlight = {};
  const autoSyncPending = {};
  const unsavedKinds = new Set();
  // Letzte Push-Fehlerursache pro Datei ({message, conflict}) - wird vom jeweiligen Pusher
  // gesetzt und im Status-Badge angezeigt, damit man nicht in die Konsole schauen muss.
  const lastPushError = { habits: null, syncdata: null };
  let tokenPromptDeclined = false;

  // GitHub verlangt, Schreibzugriffe (PUT/POST) nacheinander und mit etwa einer Sekunde Abstand zu schicken: gleichzeitige PUTs (auch auf verschiedene
  // Dateien) geraten in Konflikt (409) oder loesen die Schreibbremse aus. Alle Pushes laufen deshalb durch diese eine Warteschlange; wer wirklich
  // schreibt, meldet das mit markWrite(), der naechste wartet dann bis zum Mindestabstand. Der Sync-Knopf schickte Gewohnheiten, Aufgaben und Training
  // bisher gleichzeitig - daher kam es dort oft zu "Auto-Sync fehlgeschlagen".
  const WRITE_GAP_MS = 1000;
  let writeChain = Promise.resolve();
  let lastWriteAt = 0;
  const markWrite = () => { lastWriteAt = Date.now(); };
  const serialWrite = (fn) => {
    const run = writeChain.then(async () => {
      const wait = lastWriteAt + WRITE_GAP_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      return fn();
    });
    writeChain = run.then(() => {}, () => {});
    return run;
  };
  // 403 heisst bei GitHub nicht immer "Token ungueltig": auch die Schreibbremse (zu viele oder gleichzeitige Schreibzugriffe) und das Abfrage-Limit
  // antworten so. Dann den Token behalten und warten lassen, statt ihn zu loeschen.
  async function isGithubRateLimit(res) {
    if (res.status === 429) return true;
    if (res.status !== 403) return false;
    if (res.headers.get("retry-after") || res.headers.get("x-ratelimit-remaining") === "0") return true;
    try {
      return /rate limit|abuse|secondary/i.test(String((await res.clone().json()).message || ""));
    } catch (e) {
      return false;
    }
  }
  const RATE_LIMIT_MSG = "GitHub-Schreibbremse: zu viele Zugriffe auf einmal, bitte kurz warten";
  const AUTO_SYNC_PUSHERS = { habits: () => serialWrite(() => pushHabitsToCloud()), syncdata: () => serialWrite(() => pushSyncDataToCloud()) };

  async function runAutoSync(kind, attempt) {
    if (autoSyncInFlight[kind]) {
      autoSyncPending[kind] = true;
      return;
    }
    if (!localStorage.getItem("dashboard-gh-token")) {
      if (!tokenPromptDeclined && !getGithubConfig()) tokenPromptDeclined = true;
      if (!localStorage.getItem("dashboard-gh-token")) {
        setAutoSyncStatus("no-token");
        return;
      }
    }
    autoSyncInFlight[kind] = true;
    setAutoSyncStatus("saving");
    let ok = false;
    try {
      // Die Pusher fangen ihre Fehler selbst ab und werfen nie - ihr Rueckgabewert (true/false)
      // ist die einzige Quelle fuer einen ehrlichen Indikator.
      ok = await AUTO_SYNC_PUSHERS[kind]();
    } catch (err) {
      lastPushError[kind] = { message: err.message };
    }
    autoSyncInFlight[kind] = false;
    if (ok) {
      unsavedKinds.delete(kind);
      if (legacyKeysByKind[kind].length) clearLegacyKeys(kind);
    } else if (lastPushError[kind]?.conflict && attempt < 2) {
      setTimeout(() => runAutoSync(kind, attempt + 1), 600);
      return;
    }
    if (autoSyncPending[kind]) {
      autoSyncPending[kind] = false;
      runAutoSync(kind, 0);
      return;
    }
    setAutoSyncStatus(ok ? "saved" : "error", ok ? undefined : lastPushError[kind]?.message);
  }

  function scheduleAutoSync(kind) {
    unsavedKinds.add(kind);
    clearTimeout(autoSyncTimers[kind]);
    autoSyncTimers[kind] = setTimeout(() => runAutoSync(kind, 0), 700);
  }

  window.addEventListener("beforeunload", (e) => {
    if (unsavedKinds.size) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  // ---------- Theme ----------
  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  // Die Farbe der Browserleiste (Handy, installierte App) folgt dem Theme
  const syncThemeColor = () => {
    const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (themeMeta && bg) themeMeta.setAttribute("content", bg);
  };
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("dashboard-theme");
  } catch (e) {
    /* Speicher gesperrt (z.B. privates Fenster): dann gilt die Einstellung des Systems */
  }
  if (savedTheme) root.setAttribute("data-theme", savedTheme);
  syncThemeColor();
  matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", syncThemeColor);

  themeToggle.addEventListener("click", () => {
    const prefersLight = matchMedia("(prefers-color-scheme: light)").matches;
    const current = root.getAttribute("data-theme") || (prefersLight ? "light" : "dark");
    const next = current === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("dashboard-theme", next);
    } catch (e) {
      /* egal: gilt dann nur bis zum Neuladen */
    }
    syncThemeColor();
  });

  // ---------- Header ----------
  const now = new Date();
  document.getElementById("todayLabel").textContent = now.toLocaleDateString("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "long"
  });
  const syncedLabel = data.meta.lastSyncedAt
    ? new Date(data.meta.lastSyncedAt).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : fmtDate(data.meta.lastUpdated);
  document.getElementById("footerUpdated").textContent = syncedLabel;

  const hour = now.getHours();
  const greetingWord = hour < 5 ? "Noch wach" : hour < 11 ? "Guten Morgen" : hour < 18 ? "Schönen Tag" : "Guten Abend";
  document.getElementById("greeting").textContent = `${greetingWord}, ${data.meta.owner || ""}`.trim();

  // Spruch des Tages (quotes.js): ein neuer Satz pro Datum; bei einem ueber Mitternacht offenen Tab wechselt er mit
  const quoteEl = document.getElementById("dailyQuote");
  const showQuote = () => { if (quoteEl && window.dailyQuote) quoteEl.textContent = window.dailyQuote(new Date()); };
  showQuote();
  setInterval(showQuote, 60000);

  // ---------- Versand-Alarm ----------
  const shipAlert = document.getElementById("shipAlert");
  const pending = data.bricklinkOrders?.pendingShipments || [];
  const dismissKey = `dashboard-ship-alert-dismissed-${data.bricklinkOrders?.checkedAt || ""}`;

  if (pending.length > 0 && !sessionStorage.getItem(dismissKey)) {
    const text = pending.length === 1 ? "1 Bestellung wartet auf Versand" : `${pending.length} Bestellungen warten auf Versand`;
    document.getElementById("shipAlertText").innerHTML = `<b>${text}</b>`;
    const shipIcon = shipAlert.querySelector(".ship-alert-icon");
    if (shipIcon && PX) shipIcon.innerHTML = pxSpr("brick", 22);
    shipAlert.hidden = false;
  }

  document.getElementById("shipAlertDismiss").addEventListener("click", () => {
    sessionStorage.setItem(dismissKey, "1");
    shipAlert.hidden = true;
  });

  // ---------- Bricklink: ungelesene Nachrichten ----------
  // Die Bricklink-API verraet nicht, was du dort schon geoeffnet hast. "Ungelesen" heisst deshalb: Kaeufer-Nachricht ohne Antwort des Shops
  // (data.bricklinkMessages.items, vom Sync geholt), die du von hier aus geoeffnet oder mit "Alle gelesen" abgehakt hast. msgseen.js merkt sich das in
  // der Cloud (Feld msgSeen in sync-data.json). Der Hinweis oben und die Zeile in der Bricklink-Karte zeigen dieselbe Zahl.
  const msgSeenBoard = window.createMsgSeen ? window.createMsgSeen({ dataStore, scheduleAutoSync, items: data.bricklinkMessages?.items }) : null;
  let remoteMsgSeenRaw = null;
  const BL_ORDER_URL = "https://www.bricklink.com/orderDetail.asp?ID=";
  // Zahlen und Wort fuer Hinweis und Karte; bis zum ersten Sync mit Einzelnachrichten gilt noch die bisherige Zahl "unbeantwortet".
  // fb = neues Feedback: Bricklink schickt dafuer selbst eine Nachricht, die der Sync kennzeichnet. Sie zaehlt nicht als Nachricht.
  function messageInfo() {
    const list = msgSeenBoard ? msgSeenBoard.list() : null;
    if (list) {
      const fb = list.filter((m) => m.fb).length;
      return { n: list.length - fb, fb, word: "ungelesen" };
    }
    const old = data.bricklinkMessages?.unanswered;
    return Number.isFinite(old) ? { n: old, fb: 0, word: "unbeantwortet" } : null;
  }
  const feedbackText = (k) => (k === 1 ? "neues Feedback" : `${k} neue Feedbacks`);
  const feedbackUrl = () => {
    const u = data.bricklinkMessages?.feedbackUser;
    return u ? `https://www.bricklink.com/feedback.asp?u=${encodeURIComponent(u)}` : "";
  };
  // Zeile in der Bricklink-Karte; liegt nur Feedback vor, heisst sie "Neues Feedback"
  function messageRow(info) {
    if (!info.n && info.fb) return { label: "Neues Feedback", value: String(info.fb), hint: "noch nicht angesehen" };
    const hint = info.fb ? `dazu ${feedbackText(info.fb)}` : info.word === "ungelesen" ? "ohne Antwort, noch nicht geöffnet" : "via API, nur zu Bestellungen";
    return { label: `Nachrichten ${info.word}`, value: String(info.n), hint };
  }

  // Hinweis ganz oben: Zahl, ein Link je Bestellung (oeffnet sie in Bricklink und hakt ihre Nachrichten ab) und "Alle gelesen"
  function renderMessageAlert() {
    const host = document.getElementById("topAlerts");
    if (!host) return;
    host.querySelector('[data-alert^="bricklink-messages"]')?.remove();
    const info = messageInfo();
    if (!info || !(info.n + info.fb > 0)) return;
    const id = `bricklink-messages-${info.word}-${info.n}-${info.fb}`;
    try { if (sessionStorage.getItem(`dashboard-alert-dismissed-${id}`)) return; } catch (e) { /* egal */ }
    const unread = info.word === "ungelesen";
    const orders = [];
    if (unread) {
      msgSeenBoard.list().forEach((m) => {
        let o = orders.find((x) => x.order === m.order);
        if (!o) orders.push((o = { order: m.order, n: 0, fb: 0 }));
        o.n += 1;
        if (m.fb) o.fb += 1;
      });
    }
    const MAX_CHIPS = 8;
    const chips = orders
      .slice(0, MAX_CHIPS)
      .map((o) => {
        // Nur Feedback: direkt zur eigenen Feedback-Seite, sonst wie bisher zur Bestellung
        const only = o.fb === o.n;
        const url = (only && feedbackUrl()) || BL_ORDER_URL + encodeURIComponent(o.order);
        const title = only ? `Feedback zu Bestellung ${o.order} in Bricklink ansehen` : `Bestellung ${o.order} in Bricklink öffnen`;
        return `<a class="ta-chip" href="${escapeHtml(url)}" target="_blank" rel="noopener" data-order="${escapeHtml(o.order)}" title="${escapeHtml(title)}">#${escapeHtml(o.order)}${only ? " · Feedback" : o.n > 1 ? ` · ${o.n}` : ""}</a>`;
      })
      .join("") + (orders.length > MAX_CHIPS ? `<span class="ta-more">+ ${orders.length - MAX_CHIPS} weitere</span>` : "");
    host.insertAdjacentHTML(
      "beforeend",
      `<div class="ship-alert top-alert info${unread ? " ta-msgs" : ""}" data-alert="${escapeHtml(id)}"><div class="ship-alert-inner">${pxSpr("bell", 22)}<span class="ship-alert-text"><b>Bricklink: ${[info.n ? `${info.n} ${info.n === 1 ? "Nachricht" : "Nachrichten"} ${info.word}` : "", info.fb ? feedbackText(info.fb) : ""].filter(Boolean).join(" · ")}</b>${chips ? `<span class="ta-chips">${chips}</span>` : ""}</span>${unread ? '<button type="button" class="ta-action" data-act="msgs-read">ALLE GELESEN</button>' : ""}<button type="button" class="ship-alert-dismiss" aria-label="Ausblenden">×</button></div></div>`
    );
  }

  // Zeile "Nachrichten ungelesen" in der Bricklink-Karte (die Karte wird einmal gebaut, die Zahl aendert sich mit dem Abhaken und dem Laden der Cloud)
  function updateMessageRow() {
    const row = document.querySelector('.stat-row[data-row="msgs"]');
    const info = messageInfo();
    if (!row || !info) return;
    const r = messageRow(info);
    row.querySelector(".stat-label").textContent = r.label;
    const num = row.querySelector(".stat-value-num");
    num.dataset.final = r.value;
    num.textContent = r.value;
    const hint = row.querySelector(".stat-hint");
    if (hint) hint.textContent = r.hint;
  }

  function refreshMessageViews() {
    renderMessageAlert();
    updateMessageRow();
  }
  if (msgSeenBoard) msgSeenBoard.onChange(refreshMessageViews);
  // Erst nach dem Laden der Cloud zeigen, sonst blitzt kurz alles als ungelesen auf, was laengst abgehakt ist
  if (document.body.dataset.cloud === "ready") refreshMessageViews();
  else document.addEventListener("cloud-ready", refreshMessageViews, { once: true });

  (function wireMessageAlert() {
    const host = document.getElementById("topAlerts");
    if (!host || !msgSeenBoard) return;
    // Der Link oeffnet die Bestellung in Bricklink (neuer Tab, auch per Mittelklick); abgehakt und neu gezeichnet wird erst einen Moment danach,
    // damit der Link nicht mitten im Klick aus der Seite verschwindet
    const opened = (e) => {
      const chip = e.target.closest(".ta-chip");
      if (chip) setTimeout(() => msgSeenBoard.markOrder(chip.dataset.order), 150);
    };
    host.addEventListener("click", opened);
    host.addEventListener("auxclick", opened);
    host.addEventListener("click", (e) => {
      if (!e.target.closest('[data-act="msgs-read"]')) return;
      const n = msgSeenBoard.markAll();
      if (n) toast("Als gelesen abgehakt.", "ok");
    });
  })();

  // ---------- After-Upload-Checkliste ----------
  // Erscheint ganz oben, sobald der Sync (taeglich um 08:00, der stuendliche Schnellcheck oder der Sync-Knopf) ein neues Longform-Video erkennt
  // (business.<Kanal>.recentUploads, siehe scripts/lib/uploads.mjs). Haken und Vorlage liegen in der Cloud (Feld afterUpload in sync-data.json),
  // der Code steht in afterupload.js. Gezeigt wird sie erst, wenn die Cloud geladen ist.
  const afterUploadBoard = window.createAfterUpload
    ? window.createAfterUpload({ dataStore, scheduleAutoSync, business: data.business, escapeHtml, toast, getXp: () => xpBoard, expand: (id) => { if (foldBoard) foldBoard.expand(id); } })
    : null;
  let remoteAfterUploadRaw = null;
  if (afterUploadBoard) {
    if (document.body.dataset.cloud === "ready") afterUploadBoard.start();
    else document.addEventListener("cloud-ready", () => afterUploadBoard.start(), { once: true });
  }

  // ---------- Community-Posts (Bricks On The Floor und The Brainwalkers) ----------
  // YouTube verraet ueber die API nichts ueber Community-Posts: in der Karte des Kanals tippst du auf GEPOSTET (oder GESTERN / anderer Tag),
  // das Dashboard rechnet "vor X Tagen" und die Ampel (Ziel: alle 3 Tage) daraus. Jeder Kanal hat seinen eigenen Stand: Bricks im Cloud-Feld community,
  // Brainwalkers in communityBw (sync-data.json, Code in community.js); der Cloudflare-Worker liest beide Felder und schickt die Handy-Erinnerung.
  // Gezeigt wird alles erst, wenn die Cloud geladen ist.
  const communityBoard = window.createCommunity ? window.createCommunity({ dataStore, scheduleAutoSync }) : null;
  const communityBwBoard = window.createCommunity ? window.createCommunity({ dataStore, scheduleAutoSync, key: "dashboard-community-bw-v1" }) : null;
  let remoteCommunityRaw = null;
  let remoteCommunityBwRaw = null;
  const COMMUNITY = {
    botf: { board: communityBoard, name: "Bricks On The Floor", who: "" },
    bw: { board: communityBwBoard, name: "Brainwalkers", who: " (Brainwalkers)" }
  };
  const CM_LABEL = { green: "im Rhythmus", yellow: "heute fällig", red: "überfällig" };
  const cmDay = (d) => (d === 0 ? "heute" : d === 1 ? "vor 1 Tag" : `vor ${d} Tagen`);
  function communityHtml(ch) {
    const board = COMMUNITY[ch] && COMMUNITY[ch].board;
    if (!board) return "";
    const today = board.today(), days = board.daysSince(today), every = board.days();
    const btns = '<button type="button" class="cm-done" data-cm-act="today">GEPOSTET</button><button type="button" class="cm-done cm-alt" data-cm-act="yesterday">GESTERN</button>';
    if (days === null) {
      return `<div class="cm-row"><p class="rhythm-badge neutral">${pxSpr("speech", 14)} Community-Post: noch keiner eingetragen<span class="rb-goal"> (Ziel: alle ${every} Tage)</span></p>${btns}</div>` +
        `<p class="cm-sub"><span>Tippe GEPOSTET, sobald du einen Post gemacht hast</span><button type="button" class="cm-link" data-cm-act="other">anderer Tag</button></p>`;
    }
    const status = board.status(today), n = board.count(30, today);
    return `<div class="cm-row"><p class="rhythm-badge ${status}">${pxSpr("speech", 14)} Letzter Community-Post ${cmDay(days)} · ${CM_LABEL[status]}<span class="rb-goal"> (Ziel: alle ${every} Tage)</span></p>${btns}</div>` +
      `<p class="cm-sub"><span>Letzte 30 Tage: ${n} ${n === 1 ? "Post" : "Posts"}</span><button type="button" class="cm-link" data-cm-act="other">anderer Tag</button><button type="button" class="cm-link" data-cm-act="undo">zurücknehmen</button></p>`;
  }
  // Achtung-Banner ganz oben, sobald ein Post faellig oder ueberfaellig ist (je Kanal eines, pro Sitzung wegklickbar, wie die anderen Hinweise)
  function renderCommunityAlert() {
    const host = document.getElementById("topAlerts");
    if (!host) return;
    host.querySelectorAll('[data-alert^="community-"]').forEach((el) => el.remove());
    Object.keys(COMMUNITY).forEach((ch) => {
      const { board, name } = COMMUNITY[ch];
      if (!board) return;
      const today = board.today(), status = board.status(today);
      if (!status || status === "green") return;
      const days = board.daysSince(today), id = `community-${ch === "botf" ? "" : ch + "-"}${board.last()}-${status}`;
      try { if (sessionStorage.getItem(`dashboard-alert-dismissed-${id}`)) return; } catch (e) { /* egal */ }
      const title = days === board.days() ? `${name}: Community-Post heute fällig` : `${name}: ${days} Tage ohne Community-Post`;
      host.insertAdjacentHTML("beforeend", `<div class="ship-alert top-alert ${status}" data-alert="${escapeHtml(id)}"><div class="ship-alert-inner">${pxSpr("speech", 22)}<span class="ship-alert-text"><b>${escapeHtml(title)}</b></span><button type="button" class="ship-alert-dismiss" aria-label="Ausblenden">×</button></div></div>`);
    });
  }
  function refreshCommunityViews() {
    document.querySelectorAll("[data-cm]").forEach((el) => { el.innerHTML = communityHtml(el.dataset.cm); });
    renderCommunityAlert();
  }
  // Eintragen: GEPOSTET (heute), GESTERN, anderer Tag (Datumsfeld) oder den letzten Eintrag zuruecknehmen
  function communityMark(ch, day, text) {
    const board = COMMUNITY[ch] && COMMUNITY[ch].board;
    if (!board) return false;
    if (document.body.dataset.cloud !== "ready") { toast("Die Cloud ist noch nicht geladen, gleich nochmal tippen."); return false; }
    if (board.mark(day)) { toast(text, "ok"); return true; }
    toast("Dieser Tag ist schon eingetragen.");
    return false;
  }
  async function onCommunityClick(e) {
    const ch = (e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.cm) || "botf";
    const b = e.target.closest("[data-cm-act]"), board = COMMUNITY[ch] && COMMUNITY[ch].board;
    if (!b || !board) return;
    const act = b.dataset.cmAct, today = board.today(), who = COMMUNITY[ch].who;
    if (act === "today") communityMark(ch, today, `Community-Post${who} eingetragen. Der nächste ist in ${board.days()} Tagen fällig.`);
    else if (act === "yesterday") communityMark(ch, board.addDays(today, -1), `Community-Post${who} von gestern eingetragen.`);
    else if (act === "other") {
      const v = await askForm({ title: "Community-Post nachtragen", sub: ch === "botf" ? "An welchem Tag hast du gepostet?" : "An welchem Tag hast du auf Brainwalkers gepostet?", fields: [{ label: "Tag", type: "date", value: today, max: today }], okText: "Eintragen" });
      if (v && v[0]) communityMark(ch, v[0], `Community-Post${who} nachgetragen.`);
    } else if (act === "undo") {
      const gone = board.undo();
      if (gone) toast(`Eintrag vom ${gone.slice(8)}.${gone.slice(5, 7)}. zurückgenommen.`, "ok");
    }
  }
  [communityBoard, communityBwBoard].forEach((board) => { if (board) board.onChange(refreshCommunityViews); });
  if (communityBoard || communityBwBoard) {
    // Erst nach dem Laden der Cloud zeigen, sonst steht kurz "noch keiner eingetragen" da
    if (document.body.dataset.cloud === "ready") refreshCommunityViews();
    else document.addEventListener("cloud-ready", refreshCommunityViews, { once: true });
  }

  // ---------- Kooperationsanfragen (Gmail) ----------
  // Eine Cloud-Routine (Claude mit reinem Lesezugriff auf Gmail, morgens und abends) legt neue Anfragen von Marken und Agenturen als Kurzfassung in coop-inbox.json
  // (privates Daten-Repo, Branch claude/coop-inbox). Hier erscheint jede als Hinweis ganz oben mit ANTWORTEN (legt direkt eine Aufgabe an) und IGNORIEREN; die Wahl
  // liegt in der Cloud (Feld coop in sync-data.json), der Code steht in coop.js. Der Cloudflare-Worker schickt dazu die Handy-Meldung. Gezeigt wird alles erst,
  // wenn die Cloud geladen ist.
  const COOP_REF = "claude/coop-inbox";
  const coopBoard = window.createCoop
    ? window.createCoop({
        dataStore, scheduleAutoSync, escapeHtml, toast, pxSpr,
        readInbox: () => readCloudJson("coop-inbox.json", COOP_REF),
        addTask: (text, url) => taskBoard.addTask(text, url),
        removeTask: (id) => taskBoard.removeTask(id),
        expand: (id) => { if (foldBoard) foldBoard.expand(id); }
      })
    : null;
  let remoteCoopRaw = null;
  if (coopBoard) {
    if (document.body.dataset.cloud === "ready") coopBoard.start();
    else document.addEventListener("cloud-ready", () => coopBoard.start(), { once: true });
  }

  // ---------- Artlist-Credits ----------
  // Eine Cloud-Routine (Claude mit der Artlist-Verbindung, nur get_balance) legt den Stand an den ersten elf Tagen des Monats in artlist-credits.json ab (privates Daten-Repo, Branch
  // claude/artlist-credits). Kilians Abo erneuert sich "immer am 11.", Artlist nennt den 12.: der Tag vor dem genannten Datum gilt als letzter Tag. Sind dann noch mindestens 1.000 Credits
  // uebrig, steht in den letzten 7 Tagen ein Hinweis ganz oben; der Cloudflare-Worker schickt dazu die Handy-Meldung (gleiche Regeln wie checkArtlist in worker/push-worker.js).
  const ARTLIST_REF = "claude/artlist-credits", ARTLIST_MIN = 1000;
  let artlistData = null, artlistLoadedAt = 0;
  function renderArtlistAlert() {
    const host = document.getElementById("topAlerts");
    if (!host) return;
    host.querySelector('[data-alert^="artlist-"]')?.remove();
    const d = artlistData;
    if (!d || document.body.dataset.cloud !== "ready") return;
    const left = Number(d.creditsLeft), checked = Date.parse(d.checkedAt) || 0, renews = String(d.renewsOn || "");
    if (!Number.isFinite(left) || left < ARTLIST_MIN || !/^\d{4}-\d{2}-\d{2}$/.test(renews) || isNaN(Date.parse(renews + "T00:00:00Z")) || !checked || Date.now() - checked > 48 * 3600000) return;
    const last = new Date(Date.parse(renews + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
    const days = Math.round((Date.parse(last + "T00:00:00Z") - Date.parse(todayKey() + "T00:00:00Z")) / 86400000);
    if (days < 0 || days > 7) return;
    const stage = days <= 1 ? 1 : days <= 3 ? 3 : 7, id = `artlist-${renews}-${stage}`;
    try { if (sessionStorage.getItem(`dashboard-alert-dismissed-${id}`)) return; } catch (e) { /* egal */ }
    const num = String(Math.round(left)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    const when = days === 0 ? "heute letzter Tag" : days === 1 ? "verfallen morgen" : `verfallen in ${days} Tagen`;
    host.insertAdjacentHTML("beforeend", `<div class="ship-alert top-alert yellow" data-alert="${escapeHtml(id)}"><div class="ship-alert-inner">${pxSpr("coin", 22)}<span class="ship-alert-text"><b>${escapeHtml(`Artlist: noch ${num} Credits, ${when}`)}</b>` +
      `<span class="ta-sub">${escapeHtml(`Letzter Tag: ${+last.slice(8)}.${+last.slice(5, 7)}., danach erneuert sich dein Abo und ungenutzte Credits verfallen.`)}</span></span><button type="button" class="ship-alert-dismiss" aria-label="Ausblenden">×</button></div></div>`);
  }
  async function loadArtlist() {
    artlistLoadedAt = Date.now();
    try {
      const { json } = await readCloudJson("artlist-credits.json", ARTLIST_REF);
      artlistData = json && typeof json === "object" ? json : null;
    } catch (e) { /* kein Netz oder Datei noch nicht da: dann bleibt es, wie es ist */ }
    renderArtlistAlert();
  }
  if (document.body.dataset.cloud === "ready") loadArtlist();
  else document.addEventListener("cloud-ready", loadArtlist, { once: true });

  // ---------- Rabatt seit 2 Wochen (Rabatt-Wache) ----------
  // Lots, die seit alertDays Tagen (14) oder laenger einen eigenen Rabatt haben (data.bricklinkDiscounts, von der regelmaessigen Kontrolle des Preis-Checks gepflegt, siehe
  // scripts/lib/discounts.mjs), stehen oben als Hinweis, bis sie gesehen sind: ANSEHEN oeffnet den Shop-Radar im Reiter "Im Rabatt", GESEHEN hakt ab, x blendet nur fuer diese Sitzung aus.
  // Was gesehen ist, liegt in der Cloud (Feld discSeen in sync-data.json, derselbe Baustein wie bei den Bricklink-Nachrichten), damit Handy und PC dasselbe wissen.
  // Die Handy-Meldung dazu schickt der Push-Worker (worker/push-worker.js, "discount"); ein Tipp darauf fuehrt ueber #rabatt hierher.
  function discountDueItems() {
    const D = data.bricklinkDiscounts;
    if (!D || !Array.isArray(D.items)) return [];
    const days = Number(D.alertDays) > 0 ? Number(D.alertDays) : 14;
    // eigenes Datum statt todayKey(): diese Funktion laeuft schon beim Start, todayKey ist erst weiter unten definiert
    const d = new Date(), today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const cut = new Date(today - days * 86400000).toISOString().slice(0, 10);
    return D.items.filter((i) => i && i.id && typeof i.since === "string" && i.since <= cut).map((i) => ({ order: String(i.no || i.id), id: `${i.id}:${i.since}`, at: i.since }));
  }
  const discSeenBoard = window.createMsgSeen ? window.createMsgSeen({ dataStore, scheduleAutoSync, items: discountDueItems(), key: "dashboard-discseen-v1" }) : null;
  let remoteDiscSeenRaw = null;
  function openDiscountsView() {
    if (typeof foldBoard !== "undefined" && foldBoard) foldBoard.expand("business");
    if (typeof shopRadar !== "undefined" && shopRadar && shopRadar.openDiscounts) shopRadar.openDiscounts();
  }
  function renderDiscountAlert() {
    const host = document.getElementById("topAlerts");
    if (!host) return;
    host.querySelector('[data-alert^="disc-"]')?.remove();
    if (!discSeenBoard || document.body.dataset.cloud !== "ready") return;
    const open = discSeenBoard.list() || [];
    if (!open.length) return;
    const D = data.bricklinkDiscounts || {}, days = Number(D.alertDays) > 0 ? Number(D.alertDays) : 14, span = days === 7 ? "1 Woche" : days % 7 === 0 ? `${days / 7} Wochen` : `${days} Tagen`;
    const byKey = new Map((Array.isArray(D.items) ? D.items : []).map((i) => [`${i.id}:${i.since}`, i]));
    const lots = open.map((o) => byKey.get(o.id)).filter(Boolean);
    if (!lots.length) return;
    // Kennung aus den offenen Lots: blendet x einen Hinweis aus, erscheint er erst wieder, wenn ein weiteres Lot dazukommt (oder in der naechsten Sitzung)
    const sig = open.map((o) => o.id).join(",");
    let h = 0;
    for (let k = 0; k < sig.length; k++) h = (h * 31 + sig.charCodeAt(k)) | 0;
    const id = `disc-${(h >>> 0).toString(36)}`;
    try { if (sessionStorage.getItem(`dashboard-alert-dismissed-${id}`)) return; } catch (e) { /* egal */ }
    const line = (i) => `${i.no} −${i.sale} %${i.qty0 > i.qty ? ` (${i.qty0 - i.qty} von ${i.qty0} verkauft)` : " (nichts verkauft)"}`;
    const title = lots.length === 1 ? `Seit ${span} im Rabatt: ${lots[0].no}` : `${lots.length} Lots seit ${span} im Rabatt`;
    const subText = lots.slice(0, 3).map(line).join(" · ") + (lots.length > 3 ? " …" : "");
    host.insertAdjacentHTML("beforeend", `<div class="ship-alert top-alert yellow" data-alert="${escapeHtml(id)}"><div class="ship-alert-inner">${pxSpr("coin", 22)}<span class="ship-alert-text"><b>${escapeHtml(title)}</b><span class="ta-sub">${escapeHtml(subText)}</span></span>` +
      `<button type="button" class="ta-action" data-act="disc-open">ANSEHEN</button><button type="button" class="ta-action" data-act="disc-seen">GESEHEN</button><button type="button" class="ship-alert-dismiss" aria-label="Ausblenden">×</button></div></div>`);
  }
  document.getElementById("topAlerts")?.addEventListener("click", (e) => {
    const b = e.target.closest('.ta-action[data-act^="disc-"]');
    if (!b || !discSeenBoard) return;
    discSeenBoard.markAll();
    if (b.dataset.act === "disc-open") openDiscountsView();
  });
  if (discSeenBoard) discSeenBoard.onChange(renderDiscountAlert);
  if (document.body.dataset.cloud === "ready") renderDiscountAlert();
  else document.addEventListener("cloud-ready", renderDiscountAlert, { once: true });

  // ---------- Upload-Kalender ----------
  // Beide Kanaele in einem Plan: Videoideen (aus den Ideen-Listen der Kanal-Karten) per Ziehen oder Antippen auf einen Tag legen, dazu Community-Posts beider Kanaele, Kooperationen,
  // Fristen und LEGO-/MTG-Termine. Geplantes liegt in der Cloud (Feld uploadPlan in sync-data.json), Uploads, Ziele und Rhythmus kommen aus den vorhandenen Daten.
  // Der Code steht in uploadcal.js; gezeigt wird alles erst, wenn die Cloud geladen ist.
  const ukBoard = window.createUploadCal
    ? window.createUploadCal({
        dataStore, scheduleAutoSync, toast,
        getData: () => data,
        getIdeas: () => ({ botf: loadIdeaState("bricksOnTheFloor"), bw: loadIdeaState("brainwalkers") }),
        community: communityBoard,
        communityBw: communityBwBoard,
        expand: (id) => { if (foldBoard) foldBoard.expand(id); }
      })
    : null;
  let remoteUkRaw = null;
  if (ukBoard) {
    if (document.body.dataset.cloud === "ready") ukBoard.start();
    else document.addEventListener("cloud-ready", () => ukBoard.start(), { once: true });
    [communityBoard, communityBwBoard].forEach((board) => { if (board) board.onChange(() => ukBoard.redraw()); });
  }

  // ---------- Mein Raum (Minigame) ----------
  // Die Stunden aus Zeittracker (Arbeit) und Training sind das Geld, damit wird ein isometrischer Pixelraum eingerichtet. Das Spiel liegt im Ordner raumspiel/ und laeuft als
  // Overlay; room.js ist nur die Anbindung (Kachel, Stunden seit 1. Oktober, Level, Spielstand in der Cloud im Feld room in sync-data.json). Gezeigt wird er erst, wenn die Cloud geladen ist.
  const roomBoard = window.createRoom
    ? window.createRoom({
        dataStore, scheduleAutoSync, escapeHtml, toast,
        expand: (id) => { if (foldBoard) foldBoard.expand(id); },
        getHours: (since) => ({ work: timeTrackerBoard ? timeTrackerBoard.hoursSince(since) : 0, training: trainingBoard ? trainingBoard.hoursSince(since) : 0 }),
        getLevel: () => (typeof xpBoard !== "undefined" && xpBoard ? xpBoard.info() : null)
      })
    : null;
  let remoteRoomRaw = null;
  if (roomBoard) {
    if (document.body.dataset.cloud === "ready") roomBoard.start();
    else document.addEventListener("cloud-ready", () => roomBoard.start(), { once: true });
  }

  // ---------- Achtung-Banner ganz oben ----------
  // Weitere Hinweise im Stil des Versand-Alarms: ueberfaellige Uploads (Rhythmus aus data.business, Shorts zaehlen
  // nicht). Die Bricklink-Nachrichten kommen darueber (renderMessageAlert). Pro Sitzung wegklickbar (sessionStorage, wie beim Versand-Alarm).
  (function renderTopAlerts() {
    const host = document.getElementById("topAlerts");
    if (!host) return;
    const items = [];
    [["bricksOnTheFloor", "Bricks On The Floor"], ["brainwalkers", "The Brainwalkers"]].forEach(([key, name]) => {
      const biz = data.business?.[key];
      if (!biz?.uploadRhythmDays || !biz.lastUploadAt) return;
      const days = daysSince(biz.lastUploadAt);
      const status = rhythmStatus(days, biz.uploadRhythmDays);
      if (!status || status === "green") return;
      items.push({
        id: `upload-${key}-${biz.lastUploadAt}`,
        level: status,
        icon: "film",
        title: `${name.replace("The ", "")}: ${days === 1 ? "1 Tag" : `${days} Tage`} ohne Longform-Video`
      });
    });
    const visible = items.filter((it) => {
      try { return !sessionStorage.getItem(`dashboard-alert-dismissed-${it.id}`); } catch (e) { return true; }
    });
    host.innerHTML = visible
      .map(
        (it) => `<div class="ship-alert top-alert ${it.level}" data-alert="${escapeHtml(it.id)}"><div class="ship-alert-inner">${pxSpr(it.icon, 22)}<span class="ship-alert-text"><b>${escapeHtml(it.title)}</b></span><button type="button" class="ship-alert-dismiss" aria-label="Ausblenden">×</button></div></div>`
      )
      .join("");
    host.addEventListener("click", (e) => {
      const btn = e.target.closest(".ship-alert-dismiss");
      const row = btn && btn.closest(".top-alert");
      if (!row) return;
      try { sessionStorage.setItem(`dashboard-alert-dismissed-${row.dataset.alert}`, "1"); } catch (err) { /* egal */ }
      row.remove();
    });
  })();

  // ---------- Hinweis "Neue Version verfuegbar" ----------
  // Gleiche Optik wie die anderen Hinweise ganz oben. Verglichen wird die Versionsnummer an den Skripten in index.html: ist die
  // auf dem Server neuer als die geladene, laeuft dieser Tab oder diese App mit altem Code. Ein Klick laedt neu.
  (function versionWatch() {
    const host = document.getElementById("topAlerts");
    const mine = (document.querySelector('script[src^="script.js"]')?.getAttribute("src") || "").match(/[?&]v=([\w.-]+)/)?.[1];
    if (!host || !mine) return;
    let shownFor = null;
    async function check() {
      try {
        const res = await fetch(`index.html?vcheck=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const latest = (await res.text()).match(/script\.js\?v=([\w.-]+)/)?.[1];
        if (!latest || latest === mine || shownFor === latest) return;
        try { if (sessionStorage.getItem(`dashboard-alert-dismissed-update-${latest}`)) return; } catch (e) { /* egal */ }
        shownFor = latest;
        host.insertAdjacentHTML("afterbegin", `<div class="ship-alert top-alert yellow" data-alert="update-${escapeHtml(latest)}"><div class="ship-alert-inner">${pxSpr("bell", 22)}<span class="ship-alert-text"><b>Neue Version verfügbar</b></span><button type="button" class="ta-action" data-act="reload">NEU LADEN</button><button type="button" class="ship-alert-dismiss" aria-label="Ausblenden">×</button></div></div>`);
      } catch (e) { /* offline: spaeter nochmal */ }
    }
    host.addEventListener("click", async (e) => {
      if (!e.target.closest('.ta-action[data-act="reload"]')) return;
      try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.update(); } catch (err) { /* egal */ }
      location.reload();
    });
    setTimeout(check, 4000);
    setInterval(check, 10 * 60000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  })();

  // ---------- Kurzbefehle vom Handy-Icon (?action=...) ----------
  // Lange auf das App-Icon druecken: Schnelle Notiz, YouTube-Timer starten, Einkaufsliste (siehe "shortcuts" im Manifest).
  // Ausgefuehrt wird erst, wenn die Cloud geladen ist, sonst wuerde der Start vom noch leeren Stand ueberschrieben.
  (function appShortcuts() {
    const action = new URLSearchParams(location.search).get("action");
    if (!action) return;
    try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) { /* egal */ }
    const run = () => {
      if (action === "note") inboxBoard && inboxBoard.open();
      else if (action === "timer-youtube") { timeTrackerBoard && timeTrackerBoard.startIfIdle("youtube"); document.getElementById("zeit")?.scrollIntoView({ block: "start" }); }
      else if (action === "shopping") { foldBoard && foldBoard.expand("einkauf"); document.getElementById("einkauf")?.scrollIntoView({ block: "start" }); }
      else if (action === "training") { foldBoard && foldBoard.expand("training"); document.getElementById("training")?.scrollIntoView({ block: "start" }); }
    };
    if (document.body.dataset.cloud === "ready") run();
    else document.addEventListener("cloud-ready", run, { once: true });
  })();

  // ---------- Sync-Button ----------
  const syncButton = document.getElementById("syncButton");
  const syncLabel = document.getElementById("syncButtonLabel");

  function getGithubConfig() {
    let owner = data.github?.owner || localStorage.getItem("dashboard-gh-owner") || "";
    let repo = data.github?.repo || localStorage.getItem("dashboard-gh-repo") || "";
    if (!owner || !repo) {
      const input = askText('GitHub-Repo für den Sync (Format "benutzername/repo-name"):', `${owner}/${repo}`.replace(/^\/$/, ""));
      if (!input || !input.includes("/")) return null;
      [owner, repo] = input.split("/").map((s) => s.trim());
      localStorage.setItem("dashboard-gh-owner", owner);
      localStorage.setItem("dashboard-gh-repo", repo);
    }
    let token = localStorage.getItem("dashboard-gh-token");
    if (!token) {
      token = askText(
        "GitHub Personal Access Token (fine-grained, mit 'Actions: Read and write' + 'Contents: Read and write' für dieses Repo, für Sync-Button und Habit-Tracker-Cloud-Sync). " +
          "Wird nur in deinem Browser gespeichert, nie im Code:"
      );
      if (!token) return null;
      localStorage.setItem("dashboard-gh-token", token.trim());
      token = token.trim();
    }
    const dr = dataRepoOf();
    return { owner, repo, token, workflowFile: data.github?.workflowFile || "sync-all.yml", dataOwner: dr.owner || owner, dataRepo: dr.repo || repo };
  }

  syncButton.addEventListener("click", async () => {
    const config = getGithubConfig();
    if (!config) return;

    syncButton.disabled = true;
    syncButton.classList.add("spinning");
    syncLabel.textContent = "Synchronisiere…";

    // Habit-Tracker-, Video-Ideen/Studium/To-Do/Aufgaben- und Training-Stand laufen am selben Klick mit hoch (Contents API, kein Workflow nötig
    // — sofort fertig, nicht Teil des "läuft 15-30s"-Hinweises unten). NACHEINANDER statt gleichzeitig: parallele Schreibzugriffe geraten bei
    // GitHub in Konflikt; ein Konflikt wird bis zu zweimal wiederholt. Erst danach startet der Workflow, damit beide sich nicht ins Gehege kommen.
    setAutoSyncStatus("saving");
    const pushRetry = async (kind, push) => {
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        if (attempt) await new Promise((r) => setTimeout(r, 700));
        ok = await serialWrite(push);
        if (!ok && !lastPushError[kind]?.conflict) break;
      }
      if (ok) unsavedKinds.delete(kind);
      return ok;
    };
    // Wurde der Token als ungueltig entfernt, gar nicht erst weiterprobieren
    const tokenGone = () => !localStorage.getItem("dashboard-gh-token");
    try {
      const habitsOk = await pushRetry("habits", () => pushHabitsToCloud(config));
      const syncDataOk = tokenGone() ? false : await pushRetry("syncdata", () => pushSyncDataToCloud(config));
      const trainingOk = tokenGone() ? false : trainingBoard ? await trainingBoard.sync() : true;
      const legoOk = tokenGone() ? false : legoBoard ? await legoBoard.sync() : true;
      if (habitsOk && syncDataOk && trainingOk && legoOk) {
        setAutoSyncStatus("saved");
      } else {
        const why = (!habitsOk && lastPushError.habits?.message) || (!syncDataOk && lastPushError.syncdata?.message) || (!trainingOk ? "Training nicht gesichert (Genaueres im Bereich Training)" : !legoOk ? "LEGO-Sammlung nicht gesichert" : "");
        setAutoSyncStatus("error", why);
        if (!tokenGone()) toast(`Speichern unvollständig: ${why || "unbekannter Fehler"}`, "warn", 9000);
      }
    } catch (err) {
      setAutoSyncStatus("error", err.message);
    }

    try {
      if (tokenGone()) throw new Error("Token ungültig/abgelaufen (entfernt) — bitte beim nächsten Klick neu eingeben.");
      const res = await serialWrite(async () => {
        const r = await fetch(
          `https://api.github.com/repos/${config.owner}/${config.repo}/actions/workflows/${config.workflowFile}/dispatches`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${config.token}`,
              Accept: "application/vnd.github+json",
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ ref: "main" })
          }
        );
        markWrite();
        return r;
      });

      if (res.status === 204) {
        // Spinner morpht sofort in einen Haken, statt noch 4s weiterzudrehen waehrend der
        // Text schon "Gestartet" sagt (wirkte vorher inkonsistent).
        syncButton.classList.remove("spinning");
        syncButton.classList.add("done");
        syncLabel.textContent = "Gestartet ✓";
        setTimeout(() => {
          syncButton.classList.remove("done");
          syncLabel.textContent = "Sync";
          syncButton.disabled = false;
        }, 4000);
        toast("Sync gestartet. Das dauert etwa 15 bis 30 Sekunden, danach die Seite neu laden.", "ok", 9000);
      } else if (res.status === 401 || res.status === 403) {
        if (await isGithubRateLimit(res)) throw new Error(RATE_LIMIT_MSG);
        localStorage.removeItem("dashboard-gh-token");
        throw new Error("Token ungültig/abgelaufen (entfernt) — bitte beim nächsten Klick neu eingeben.");
      } else if (res.status === 404) {
        throw new Error("Repo oder Workflow nicht gefunden. Bitte Repo-Angabe prüfen (localStorage 'dashboard-gh-owner/-repo' löschen zum Neueingeben).");
      } else {
        throw new Error(`GitHub API antwortete mit Status ${res.status}`);
      }
    } catch (err) {
      syncLabel.textContent = "Sync";
      syncButton.disabled = false;
      syncButton.classList.remove("spinning");
      toast(`Sync fehlgeschlagen: ${err.message}`, "err", 9000);
    }
  });

  // ---------- Scrollspy nav ----------
  const navLinks = Array.from(document.querySelectorAll("#mainNav a"));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  const setActive = (id) => {
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
    // Handy: die Menueleiste scrollt waagerecht, der aktive Eintrag soll mittig sichtbar bleiben
    const nav = document.getElementById("mainNav");
    const act = navLinks.find((a) => a.classList.contains("active"));
    if (nav && act && nav.scrollWidth > nav.clientWidth + 2) {
      const left = act.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
      nav.scrollTo({ left: left - (nav.clientWidth - act.clientWidth) / 2, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    sections.forEach((s) => observer.observe(s));
  }

  // ---------- Brain-Map: Vault-Struktur (aus data.brainMap, per lokalem Sync-Skript aktuell
  // gehalten), Hover/Klick-Interaktion, Notiz-Erfassung über die File System Access API ----------

  function layoutBrainNodes(areas) {
    const core = { id: "core", label: "Brain", x: 50, y: 50, z: 60, r: 15, color: "var(--accent)" };
    const nodes = [core];
    const links = [];
    const n = areas.length;
    areas.forEach((a, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + Math.cos(angle) * 36;
      const y = 50 + Math.sin(angle) * 34 * 0.9;
      const z = (i % 2 === 0 ? 1 : -1) * (10 + ((i * 6) % 24));
      const noteLabel = a.noteCount === 1 ? "1 Notiz" : `${a.noteCount} Notizen`;
      nodes.push({ id: a.id, label: a.folder, x, y, z, r: 8 + Math.min(4, a.noteCount * 0.4), color: a.color || "var(--accent)", stat: noteLabel });
      links.push(["core", a.id]);
    });
    return { nodes, links };
  }

  const brainAreas = data.brainMap?.areas || [];
  const { nodes: brainNodesData, links: brainLinksData } = layoutBrainNodes(brainAreas);
  const brainInteractiveIds = new Set(brainAreas.map((a) => a.id));

  const BRAIN_SPRITES = { core: "brain", bricklink: "brick", botf: "play", ideen: "bulb", laden: "shop", privat: "home", brainwalkers: "spark" };
  const brainNodesEl = document.getElementById("brainNodes");
  const brainLinksSvg = document.getElementById("brainLinks");
  const brainSceneWrap = document.getElementById("brainSceneWrap");

  brainNodesEl.innerHTML = brainNodesData
    .map(
      (t) => `
    <div class="node ${t.id === "core" ? "core" : ""}" data-topic="${t.id}" style="left:${t.x}%; top:${t.y}%; --z:${t.z}px; width:${t.r * 2}px; height:${t.r * 2}px;">
      <div class="dotcore" style="--nc:${t.color}">${pxSpr(BRAIN_SPRITES[t.id] || "star", t.id === "core" ? 40 : 28)}</div>
      ${t.label ? `<div class="node-label">${escapeHtml(t.label)}</div>` : ""}
    </div>`
    )
    .join("");

  // Flache, nicht 3D-transformierte Klick-/Hover-Flaechen — bewusst getrennt von .node
  // (siehe CSS-Kommentar): eine 3D-Kipp-Rotation macht Hit-Testing auf den echten Knoten
  // unzuverlaessig, sobald ihre Tiefe (--z) sie hinter ihren eigenen Container dreht.
  const brainHitsEl = document.getElementById("brainHits");
  brainHitsEl.innerHTML = brainNodesData
    .map((t) => {
      const isInteractive = brainInteractiveIds.has(t.id) || t.id === "core";
      const size = Math.max(28, t.r * 2 + 10);
      return `<div class="hit-target" data-topic="${t.id}" ${isInteractive ? "data-interactive" : ""} style="left:${t.x}%; top:${t.y}%; width:${size}px; height:${size}px;"></div>`;
    })
    .join("");

  function drawBrainLinks() {
    const wrap = brainSceneWrap.getBoundingClientRect();
    brainLinksSvg.setAttribute("viewBox", `0 0 ${wrap.width} ${wrap.height}`);
    brainLinksSvg.innerHTML = brainLinksData
      .map(([a, b]) => {
        const ta = brainNodesData.find((t) => t.id === a);
        const tb = brainNodesData.find((t) => t.id === b);
        return `<line data-a="${a}" data-b="${b}" class="hot" x1="${(ta.x / 100) * wrap.width}" y1="${(ta.y / 100) * wrap.height}" x2="${(tb.x / 100) * wrap.width}" y2="${(tb.y / 100) * wrap.height}" />`;
      })
      .join("");
  }
  if (brainNodesData.length > 1) {
    drawBrainLinks();
    window.addEventListener("resize", drawBrainLinks);
  }

  function setBrainHover(id) {
    brainNodesEl.querySelectorAll(".node").forEach((n) => n.classList.toggle("hovered", n.dataset.topic === id));
    brainLinksSvg.querySelectorAll("line").forEach((l) => l.classList.toggle("lit", id !== null && (l.dataset.a === id || l.dataset.b === id)));
  }
  brainHitsEl.querySelectorAll(".hit-target[data-interactive]").forEach((h) => {
    h.addEventListener("mouseenter", () => setBrainHover(h.dataset.topic));
    h.addEventListener("mouseleave", () => setBrainHover(null));
  });

  // Tilt-Parallax: EIN Transform fuer die ganze Szene (nicht pro Knoten) — Knoten und
  // Verbindungslinien laufen dadurch nie auseinander, unabhaengig von der Mausposition.
  const brainTilt = document.getElementById("brainTilt");
  let brainTargetX = 8,
    brainTargetY = -10,
    brainCurX = 8,
    brainCurY = -10;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Die Schleife laeuft nur, solange sich die Szene noch bewegt und im Bild ist (vorher lief sie dauernd, auch ausserhalb des Bildes)
  let brainRaf = 0;
  let brainOnScreen = true;
  const setBrainTransform = () => {
    brainTilt.style.transform = `rotateX(${brainCurX}deg) rotateY(${brainCurY}deg)`;
  };
  function stepBrainTilt() {
    brainRaf = 0;
    brainCurX += (brainTargetX - brainCurX) * 0.08;
    brainCurY += (brainTargetY - brainCurY) * 0.08;
    if (Math.abs(brainTargetX - brainCurX) < 0.01 && Math.abs(brainTargetY - brainCurY) < 0.01) {
      brainCurX = brainTargetX;
      brainCurY = brainTargetY;
      setBrainTransform();
      return;
    }
    setBrainTransform();
    kickBrainTilt();
  }
  function kickBrainTilt() {
    if (!brainRaf && !reduceMotion && brainOnScreen) brainRaf = requestAnimationFrame(stepBrainTilt);
  }
  brainSceneWrap.addEventListener("mousemove", (e) => {
    const r = brainSceneWrap.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    brainTargetY = -10 + px * 16;
    brainTargetX = 8 - py * 12;
    kickBrainTilt();
  });
  brainSceneWrap.addEventListener("mouseleave", () => {
    brainTargetX = 8;
    brainTargetY = -10;
    kickBrainTilt();
  });
  if (!reduceMotion) {
    setBrainTransform();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        brainOnScreen = entries[entries.length - 1].isIntersecting;
        if (brainOnScreen) kickBrainTilt();
      }).observe(brainSceneWrap);
    }
  }

  // ---------- Bereichs-Popover ----------
  const brainAreaPop = document.getElementById("brainAreaPop");
  let brainActiveId = null;

  function closeBrainPop() {
    brainActiveId = null;
    brainAreaPop.classList.remove("open");
    brainNodesEl.querySelectorAll(".node").forEach((n) => n.classList.remove("active"));
  }

  function openBrainPop(topic, anchorEl) {
    brainActiveId = topic.id;
    brainNodesEl.querySelectorAll(".node").forEach((n) => n.classList.toggle("active", n.dataset.topic === topic.id));
    brainAreaPop.innerHTML = `
      <p class="ap-title"><span class="ap-dot" style="background:${topic.color}"></span>${escapeHtml(topic.label)}</p>
      <p class="ap-stat">${topic.stat}</p>
      <div class="ap-actions">
        <button type="button" class="ap-btn" id="apClose">Schließen</button>
        <button type="button" class="ap-btn primary" id="apNote" style="--chip-c:${topic.color}">Notiz erfassen</button>
      </div>
    `;
    brainAreaPop.classList.add("open");

    const cardRect = document.querySelector(".brain-card").getBoundingClientRect();
    const anchorRect = anchorEl.getBoundingClientRect();
    const popRect = brainAreaPop.getBoundingClientRect();
    const margin = 14;
    let left = anchorRect.left - cardRect.left + anchorRect.width / 2 - popRect.width / 2;
    left = Math.max(margin, Math.min(left, cardRect.width - popRect.width - margin));
    let top = anchorRect.bottom - cardRect.top + 14;
    if (top + popRect.height > cardRect.height - margin) {
      top = anchorRect.top - cardRect.top - popRect.height - 14;
    }
    top = Math.max(margin, top);
    brainAreaPop.style.left = `${left}px`;
    brainAreaPop.style.top = `${top}px`;

    document.getElementById("apNote").addEventListener("click", () => {
      closeBrainPop();
      openNoteModal(topic.id);
    });
    document.getElementById("apClose").addEventListener("click", closeBrainPop);
  }

  brainHitsEl.querySelectorAll(".hit-target[data-interactive]").forEach((h) => {
    h.addEventListener("click", (e) => {
      e.stopPropagation();
      const topic = brainNodesData.find((t) => t.id === h.dataset.topic);
      if (topic.id === "core") {
        closeBrainPop();
        openNoteModal();
        return;
      }
      if (brainActiveId === topic.id) closeBrainPop();
      else openBrainPop(topic, h);
    });
  });
  brainAreaPop.addEventListener("click", (e) => e.stopPropagation());
  // Klick auf leere Flaeche schliesst nur ein offenes Popover — das Notiz-Modal geht
  // bewusst ausschliesslich ueber den "Brain"-Kern-Knoten auf, kein zusaetzlicher Button.
  brainSceneWrap.addEventListener("click", () => {
    if (brainActiveId) closeBrainPop();
  });

  // ---------- Notiz-Erfassung: File System Access API (nur Chrome/Edge) ----------
  // Kein Cloud-Umweg: der Vault liegt lokal auf diesem Rechner, also reicht einmalige
  // Dateisystem-Berechtigung fuer den Vault-Ordner. Jede Notiz landet in "Notizen.md" im
  // jeweils richtigen Themen-Ordner (z.B. Bricklink/Notizen.md) statt in einer Sammeldatei -
  // "Ideen" ist dabei einfach der Auffang-Ordner fuer alles ohne spezifischere Kategorie.
  // Das Handle wird in IndexedDB gemerkt (localStorage kann keine FileSystemHandles speichern).
  const IDB_NAME = "dashboard-brain";
  const IDB_STORE = "handles";
  const IDB_KEY = "vaultDirHandle";
  const fsAccessSupported = "showDirectoryPicker" in window;
  let vaultDirHandle = null;

  function idbOpen() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbGet(key) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbSet(key, value) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  async function getStoredVaultHandle() {
    if (vaultDirHandle) return vaultDirHandle;
    const stored = await idbGet(IDB_KEY).catch(() => null);
    if (stored) vaultDirHandle = stored;
    return vaultDirHandle;
  }
  async function connectVault() {
    const handle = await window.showDirectoryPicker({ mode: "readwrite" });
    vaultDirHandle = handle;
    await idbSet(IDB_KEY, handle);
    return handle;
  }
  async function appendNoteToFolder(dirHandle, folderName, text) {
    const folderHandle = await dirHandle.getDirectoryHandle(folderName, { create: true });
    const fileHandle = await folderHandle.getFileHandle("Notizen.md", { create: true });
    let existing = "";
    try {
      existing = await (await fileHandle.getFile()).text();
    } catch (e) {
      /* neue/leere Datei, mit leerem Inhalt starten */
    }
    const stamp = new Date().toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const entry = `## ${stamp}\n${text.trim()}\n\n`;
    const body = existing.trim() ? existing.replace(/\n*$/, "\n\n") : "# Notizen\n\n";
    const writable = await fileHandle.createWritable();
    await writable.write(body + entry);
    await writable.close();
    return `${folderName}/Notizen.md`;
  }

  // ---------- Notiz-Modal ----------
  const noteOverlay = document.getElementById("noteOverlay");
  const noteFormState = document.getElementById("noteFormState");
  const noteSavedState = document.getElementById("noteSavedState");
  const noteTextEl = document.getElementById("noteText");
  const noteChipRow = document.getElementById("noteChipRow");
  const noteGuessLabel = document.getElementById("noteGuessLabel");
  const noteSaveBtn = document.getElementById("noteSaveBtn");
  const noteModalSub = document.getElementById("noteModalSub");

  const noteChips = brainAreas.map((a) => ({ id: a.id, label: a.folder, color: a.color || "var(--accent)" }));
  const DEFAULT_NOTE_CHIP_ID = noteChips.find((c) => c.label.toLowerCase() === "ideen")?.id || noteChips[0]?.id || null;
  let noteSelectedChip = null;

  noteChipRow.innerHTML = noteChips
    .map((c) => `<button type="button" class="chip" data-id="${c.id}" style="--chip-c:${c.color}"><span class="cdot" style="background:${c.color}"></span>${escapeHtml(c.label)}</button>`)
    .join("");

  function setNoteChip(id, fromGuess) {
    noteSelectedChip = id;
    noteChipRow.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.id === id));
    if (fromGuess) {
      const c = noteChips.find((x) => x.id === id);
      if (c) noteGuessLabel.textContent = `Erkannt: ${c.label} — du kannst das ändern.`;
    }
  }
  noteChipRow.querySelectorAll(".chip").forEach((btn) => btn.addEventListener("click", () => setNoteChip(btn.dataset.id, false)));

  noteTextEl.addEventListener("input", () => {
    const val = noteTextEl.value.toLowerCase();
    if (!val) {
      setNoteChip(DEFAULT_NOTE_CHIP_ID, false);
      noteGuessLabel.textContent = "Landet in „Ideen“, wenn keine andere Kategorie passt.";
      return;
    }
    const match = noteChips.find((c) => c.id !== DEFAULT_NOTE_CHIP_ID && (val.includes(c.label.toLowerCase()) || val.includes(c.id)));
    setNoteChip(match ? match.id : DEFAULT_NOTE_CHIP_ID, true);
  });

  const noteConnectionStatus = document.getElementById("noteConnectionStatus");

  // Prueft den Verbindungsstatus OHNE zu prompten (queryPermission fragt nie nach, nur
  // requestPermission tut das) und macht den Button-Text ehrlich: er sagt "Verbinden", wenn
  // ein Klick tatsaechlich einen Ordner-Dialog oeffnen wird, und nur "Speichern", wenn der
  // Klick wirklich sofort speichert — kein ueberraschender Dialog mehr bei "Speichern".
  async function refreshNoteModalState() {
    if (!fsAccessSupported) {
      noteModalSub.textContent = "Direktes Speichern braucht Chrome oder Edge.";
      noteConnectionStatus.textContent = "";
      noteSaveBtn.disabled = true;
      return;
    }
    const handle = await getStoredVaultHandle();
    let permitted = false;
    if (handle) {
      try {
        permitted = (await handle.queryPermission({ mode: "readwrite" })) === "granted";
      } catch (e) {
        permitted = false;
      }
    }
    if (permitted) {
      noteModalSub.textContent = "Landet als Notizen.md im gewählten Themen-Ordner deines Vaults.";
      noteConnectionStatus.className = "modal-status ok";
      noteConnectionStatus.innerHTML = `<span class="sdot"></span>Vault verbunden (${escapeHtml(handle.name)})`;
      noteSaveBtn.textContent = "Speichern";
    } else if (handle) {
      noteModalSub.textContent = "Zugriff auf deinen Vault-Ordner wurde zurückgesetzt (z.B. nach Browser-Neustart).";
      noteConnectionStatus.className = "modal-status pending";
      noteConnectionStatus.innerHTML = `<span class="sdot"></span>Zugriff erneut bestätigen nötig — kein neuer Ordner-Dialog, nur eine kurze Bestätigung.`;
      noteSaveBtn.textContent = "Zugriff bestätigen & speichern";
    } else {
      noteModalSub.textContent = "Einmalig deinen Vault-Ordner auswählen — danach speichert „Speichern“ immer direkt.";
      noteConnectionStatus.className = "modal-status pending";
      noteConnectionStatus.innerHTML = `<span class="sdot"></span>Noch nicht verbunden`;
      noteSaveBtn.textContent = "Vault verbinden & speichern";
    }
    noteSaveBtn.disabled = false;
  }

  function openNoteModal(presetId) {
    noteOverlay.classList.add("open");
    noteFormState.style.display = "";
    noteSavedState.classList.remove("show");
    noteTextEl.value = "";
    setNoteChip(presetId || DEFAULT_NOTE_CHIP_ID, false);
    noteGuessLabel.textContent = "Landet in „Ideen“, wenn keine andere Kategorie passt.";
    refreshNoteModalState();
    setTimeout(() => noteTextEl.focus(), 50);
  }
  function closeNoteModal() {
    noteOverlay.classList.remove("open");
  }

  document.getElementById("noteCloseBtn").addEventListener("click", closeNoteModal);
  document.getElementById("noteCancelBtn").addEventListener("click", closeNoteModal);
  noteOverlay.addEventListener("click", (e) => {
    if (e.target === noteOverlay) closeNoteModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && noteOverlay.classList.contains("open")) closeNoteModal();
  });

  noteSaveBtn.addEventListener("click", async () => {
    if (!fsAccessSupported) return;
    const text = noteTextEl.value.trim();
    if (!text) {
      noteTextEl.focus();
      return;
    }
    try {
      let handle = await getStoredVaultHandle();
      if (!handle) handle = await connectVault();
      const granted =
        (await handle.queryPermission({ mode: "readwrite" })) === "granted" ||
        (await handle.requestPermission({ mode: "readwrite" })) === "granted";
      if (!granted) {
        await refreshNoteModalState();
        return;
      }
      const folder = noteChips.find((c) => c.id === noteSelectedChip)?.label || "Ideen";
      const savedPath = await appendNoteToFolder(handle, folder, text);
      noteFormState.style.display = "none";
      noteSavedState.classList.add("show");
      document.getElementById("noteSavedFile").textContent = savedPath;
      setTimeout(closeNoteModal, 1400);
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error("Brain-Notiz speichern fehlgeschlagen:", err);
        toast(`Speichern fehlgeschlagen: ${err.message}`, "err", 9000);
      }
    }
  });

  // ---------- Notizen-Liste (unten im Dashboard, alle Themen-Ordner zusammengefasst) ----------
  // Quelle: data.notes, vom lokalen Sync-Skript aus jeder Notizen.md im Vault zusammengetragen.
  const notesListEl = document.getElementById("notesList");
  const notesData = data.notes || [];
  const colorByFolder = new Map(brainAreas.map((a) => [a.folder, a.color || "var(--accent)"]));

  notesListEl.innerHTML = notesData.length
    ? notesData
        .map((n) => {
          const color = colorByFolder.get(n.category) || "var(--accent)";
          const dateLabel = new Date(n.date).toLocaleString("de-DE", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
          });
          return `<li class="note-row">
          <span class="note-tag"><span class="cdot" style="background:${color}"></span>${escapeHtml(n.category)}</span>
          <span class="note-date">${dateLabel}</span>
          <span class="note-text">${escapeHtml(n.text)}</span>
        </li>`;
        })
        .join("")
    : `<li class="notes-empty">Noch keine Notizen erfasst — klick auf „Brain“ in der Grafik oben.</li>`;

  // ---------- Goals ----------
  const accentByProject = {
    bricksOnTheFloor: "var(--accent-bricks)",
    brainwalkers: "var(--accent-brainwalkers)",
    bricklink: "var(--accent-bricklink)",
    tiktok: "var(--accent-tiktok)",
    gym: "var(--accent-privat)"
  };

  const daysUntil = (iso) => {
    const due = new Date(iso + "T00:00:00");
    const diff = Math.ceil((due - now) / 86400000);
    return diff;
  };

  // ---------- Wochenvergleich-Trendpfeile ----------
  // Vergleicht den aktuellsten Verlaufswert mit dem Wert von vor ~7 Tagen. Braucht dafür
  // metricsHistory (befüllt von scripts/sync-all.mjs) — in den ersten Tagen nach Einführung
  // ist noch keine Woche Verlauf da, dann bleibt die Badge einfach leer statt zu raten.
  const HISTORY_KEY_BY_GOAL = {
    "bricks-abos": "bricksOnTheFloorAbos",
    "brainwalkers-abos": "brainwalkersAbos",
    "tiktok-follower": "tiktokFollower"
  };

  function computeTrend(history, days = 7) {
    if (!history || history.length < 2) return null;
    const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
    const latest = sorted[sorted.length - 1];
    const cutoff = new Date(latest.date + "T00:00:00");
    cutoff.setDate(cutoff.getDate() - days);
    const past = [...sorted].reverse().find((h) => new Date(h.date + "T00:00:00") <= cutoff);
    if (!past) return null;
    return latest.value - past.value;
  }

  function renderTrendBadge(delta, unit, periodLabel = "7 Tage") {
    if (delta === null || delta === undefined) return "";
    if (delta === 0) return `<span class="trend-badge flat">→ ±0 (${periodLabel})</span>`;
    const dir = delta > 0 ? "up" : "down";
    const arrow = delta > 0 ? "↑" : "↓";
    const sign = delta > 0 ? "+" : "";
    return `<span class="trend-badge ${dir}">${arrow} ${sign}${fmtDE.format(delta)} ${unit || ""} (${periodLabel})</span>`;
  }

  // ---------- Ziel-Realitaets-Check ----------
  // Zeigt pro Ziel, welches Tempo bis zur Frist noetig ist, wie schnell du gerade bist und wo du bei
  // gleichbleibendem Tempo landest. Tempo: Follower/Abos aus metricsHistory (letzte 28 Tage, mind. 7 Tage Verlauf),
  // Longform-Videos aus dem Upload-Rhythmus des Kanals, Bricklink-Teile aus den Teilen je Woche des Lagers (Ø der letzten vier vollen Wochen,
  // dieselbe Rechnung wie das Wochenziel im Shop-Radar, ohne Verkaeufe). Ohne Messwerte gibt es nur die Zeile "noetig".
  const PACE_WINDOW_DAYS = 28;
  // Longform-Jahresziele ("bricks-longform-<Jahr>", "brainwalkers-longform-<Jahr>") gehoeren zum jeweiligen Kanal
  const videoGoalBiz = (id) => (/^bricks-longform-\d{4}$/.test(id) ? "bricksOnTheFloor" : /^brainwalkers-longform-\d{4}$/.test(id) ? "brainwalkers" : null);
  // Ziele, deren Tempo pro Woche angezeigt wird (wie im Shop-Radar und bei den Videos), alle anderen pro Tag
  const WEEKLY_PACE_GOALS = new Set(["bricklink-parts", "bricklink-lots", "bricklink-umsatz"]);
  // Ø je Tag ueber die letzten vier vollen Kalenderwochen aus einer Wochenliste ([{ weekStart: "JJJJ-MM-TT" (Montag), <feld> }], Wochen ohne Eintrag zaehlen 0);
  // null, wenn die Liste so weit nicht zurueckreicht (from = erster vollstaendiger Tag der Liste). Eigene Datumsrechnung, weil dateKey weiter unten erst spaeter steht.
  function fullWeeksPerDay(list, field, from) {
    if (!Array.isArray(list) || !list.length) return null;
    const pad = (n) => String(n).padStart(2, "0"), byKey = {};
    list.forEach((w) => { if (w && typeof w.weekStart === "string") byKey[w.weekStart] = Number(w[field]) || 0; });
    const first = from || Object.keys(byKey).sort()[0];
    const mon = new Date();
    mon.setHours(12, 0, 0, 0);
    mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    let sum = 0;
    for (let i = 1; i <= 4; i++) {
      const d = new Date(mon);
      d.setDate(d.getDate() - 7 * i);
      const k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (!first || k < first) return null;
      sum += byKey[k] || 0;
    }
    return sum / 28;
  }
  // Bricklink-Teile: die Rechnung des Wochenziels aus dem Shop-Radar (Schnitt, Wochenziel), damit Karte und Radar dieselben Zahlen zeigen; sonst null
  const shopPlanFor = (goal) => (goal.id === "bricklink-parts" ? window.ShopRadarCalc?.partsPlan?.(data.bricklinkInventory, goal, new Date()) || null : null);
  function goalPacePerDay(goal) {
    if (habitGoalId(goal)) return habitGoalPacePerDay(goal);
    const key = HISTORY_KEY_BY_GOAL[goal.id];
    const hist = key ? data.metricsHistory?.[key] : null;
    if (hist && hist.length >= 2) {
      const sorted = [...hist].sort((a, b) => a.date.localeCompare(b.date));
      const latest = sorted[sorted.length - 1];
      const cutoff = new Date(latest.date + "T00:00:00");
      cutoff.setDate(cutoff.getDate() - PACE_WINDOW_DAYS);
      const past = sorted.find((h) => new Date(h.date + "T00:00:00") >= cutoff) || sorted[0];
      const days = (new Date(latest.date + "T00:00:00") - new Date(past.date + "T00:00:00")) / 86400000;
      if (days >= 7) return (latest.value - past.value) / days;
    }
    const plan = shopPlanFor(goal);
    if (plan && plan.avg4 !== null) return plan.avg4 / 7;
    if (goal.id === "bricklink-lots") return fullWeeksPerDay(data.bricklinkInventory?.weekly, "listed");
    if (goal.id === "bricklink-umsatz") return fullWeeksPerDay(data.bricklinkRevenue?.weekly, "total", data.bricklinkRevenue?.weeklyFrom);
    const biz = data.business?.[videoGoalBiz(goal.id)];
    if (biz?.uploadRhythmDays) return 1 / biz.uploadRhythmDays;
    return null;
  }
  function goalRealityHtml(goal, remaining) {
    if (goal.current >= goal.target) return `<div class="goal-reality"><span class="gr-tag good">ERREICHT</span></div>`;
    if (remaining <= 0) return `<div class="goal-reality"><span class="gr-tag bad">FRIST ABGELAUFEN</span></div>`;
    const weekly = goal.unit === "Videos" || WEEKLY_PACE_GOALS.has(goal.id) || !!habitGoalId(goal);
    // Ziele in Euro (Summe, nicht "€/Monat"): das Zeichen steht hinter den Zahlen der Zeilen
    const eur = goal.unit === "€" ? " €" : "";
    const k = weekly ? 7 : 1, unit = eur + (weekly ? "/Woche" : "/Tag");
    const fmtRate = (v) => (v < 20 ? fmtDE.format(Math.round(v * 10) / 10) : fmtDE.format(Math.round(v)));
    // Bricklink-Teile: nötig ist das Wochenziel aus dem Shop-Radar, sonst der Rest geteilt durch die Zeit bis zur Frist
    const plan = shopPlanFor(goal);
    const need = plan && plan.weekTarget > 0 ? plan.weekTarget / 7 : (goal.target - goal.current) / remaining;
    const pace = goalPacePerDay(goal);
    const needRow = `<div class="gr-row"><span class="gr-l"${plan && plan.weekTarget > 0 ? ' title="Wochenziel aus dem Jahresziel, wie im Shop-Radar"' : ""}>NÖTIG</span><div class="gr-blk gr-need">${"<i></i>".repeat(20)}</div><b>${fmtRate(need * k)}${unit}</b></div>`;
    if (pace === null) return `<div class="goal-reality">${needRow}<p class="gr-note">Tempo noch nicht messbar.</p></div>`;
    const proj = goal.current + Math.max(0, pace) * remaining, ratio = proj / goal.target;
    const [label, cls] = ratio >= 0.97 ? ["AUF KURS", "good"] : ratio >= 0.9 ? ["KNAPP DAHINTER", "warn"] : ratio >= 0.7 ? ["DAHINTER", "warn"] : ["ZU WEIT WEG", "bad"];
    const lit = Math.max(pace > 0 ? 1 : 0, Math.min(20, Math.round((Math.max(0, pace) / need) * 20)));
    const paceTip = goal.id === "bricklink-parts" ? ' title="Ø der letzten 4 vollen Wochen neu eingestellte Teile, wie im Shop-Radar (Verkäufe nicht eingerechnet)"'
      : goal.id === "bricklink-lots" ? ' title="Ø der letzten 4 vollen Wochen neu eingestellte Lots (Verkäufe nicht eingerechnet)"'
      : goal.id === "bricklink-umsatz" ? ' title="Ø Umsatz der letzten 4 vollen Wochen (Bestellungen laut Bricklink)"' : "";
    return `<div class="goal-reality">${needRow}
      <div class="gr-row gr-${cls}"><span class="gr-l"${paceTip}>AKTUELL</span><div class="gr-blk">${Array.from({ length: 20 }, (_, i) => `<i class="${i < lit ? "on" : ""}"></i>`).join("")}</div><b>${fmtRate(Math.max(0, pace) * k)}${unit}</b></div>
      <div class="gr-row gr-${cls}"><span class="gr-l" title="Prognose zum ${fmtDate(goal.due)}">PROGNOSE</span><span class="gr-tag ${cls}">${label}</span><b title="Stand zum ${fmtDate(goal.due)}">${fmtDE.format(Math.round(proj))}${eur}</b></div></div>`;
  }

  const goalsGrid = document.getElementById("goalsGrid");
  // Beim allerersten Laden (Feature gerade erst ausgerollt, noch kein gespeicherter Stand)
  // gaebe es sonst fuer JEDES Ziel sofort einen "Level Up"-Toast, obwohl der aktuelle
  // Fortschritt ja gar nicht neu ist - stattdessen den heutigen Stand still als Basislinie
  // uebernehmen und erst ab der naechsten wirklich neuen 10%-Marke einen Toast zeigen.
  const isFirstMilestoneRun = localStorage.getItem(GOAL_MILESTONE_KEY) === null;
  const goalMilestonesSeen = loadGoalMilestonesSeen();
  // Bei jeder NEU ueberschrittenen 10%-Marke (60, 70, 80, ...) einen "Level Up"-Toast anstossen - nicht erst beim finalen Erreichen. Die erste Begegnung mit einem
  // Ziel (neues Ziel, neues Jahr) merkt sich den Stand nur still als Basis: Fortschritt, der nicht neu ist, loest keinen Toast aus.
  function checkGoalMilestone(goal, pct) {
    const key = goalKey(goal), decile = Math.floor(pct / 10) * 10, seen = goalMilestonesSeen[key];
    if (seen === undefined) {
      goalMilestonesSeen[key] = decile >= 10 ? decile : 0;
      saveGoalMilestonesSeen(goalMilestonesSeen);
    } else if (decile >= 10 && decile > seen) {
      goalMilestonesSeen[key] = decile;
      saveGoalMilestonesSeen(goalMilestonesSeen);
      if (!isFirstMilestoneRun) queueMilestoneToast(`${decile}% ERREICHT!`, goal.label);
    }
  }

  // Ziele mit "source": "habit:<id>" (z.B. Gym-Besuche) zaehlen live aus dem Habit-Tracker: jeder abgehakte Tag im Jahr der Frist ist ein Besuch (Haken von Hand
  // oder vom Training). Der Stand steht erst fest, wenn der Habit-Tracker geladen ist (liveGoalsReady, gesetzt von refreshLiveGoalCards); vorher zeigt die Karte
  // den Wert aus data.js und rechnet kein Tempo.
  const habitGoalId = (goal) => {
    const m = /^habit:([\w-]+)$/.exec((goal && goal.source) || "");
    return m ? m[1] : null;
  };
  function habitGoalCount(goal) {
    const hid = habitGoalId(goal), year = String((goal && goal.due) || "").slice(0, 4);
    if (!hid || !/^\d{4}$/.test(year)) return null;
    const log = habitState.log || {};
    return Object.keys(log).filter((day) => day.startsWith(year + "-") && log[day] && log[day][hid]).length;
  }
  // Tempo: Haken je Tag in den letzten 28 Tagen, nur Tage des Zieljahres; unter 7 Tagen Zeitraum ist es noch nicht aussagekraeftig
  function habitGoalPacePerDay(goal) {
    const hid = habitGoalId(goal);
    if (!hid || !liveGoalsReady) return null;
    const year = String(goal.due).slice(0, 4), log = habitState.log || {}, d = new Date();
    d.setHours(12, 0, 0, 0);
    let n = 0, span = 0;
    for (let i = 0; i < PACE_WINDOW_DAYS; i++, d.setDate(d.getDate() - 1)) {
      const k = dateKey(d);
      if (!k.startsWith(year + "-")) continue;
      span++;
      if (log[k] && log[k][hid]) n++;
    }
    return span >= 7 ? n / span : null;
  }
  const goalCardEls = new Map(); // Ziel -> seine Karte in goalsGrid (zum Austauschen der Live-Ziele)
  let liveGoalsReady = false;

  function buildGoalCard(goal) {
    const accent = accentByProject[goal.project] || "var(--accent-goal)";
    const pct = Math.max(0, Math.min(100, (goal.current / goal.target) * 100));
    const remaining = daysUntil(goal.due);
    const dueLabel =
      remaining > 0 ? `noch ${fmtDE.format(remaining)} Tage` : remaining === 0 ? "heute fällig" : "überfällig";

    const card = document.createElement("div");
    card.className = "card goal-card";
    card.style.setProperty("--card-accent", accent);

    if (goal.isMilestone) {
      const reached = goal.current >= goal.target;
      card.innerHTML = `
        <p class="card-title">${goal.label}</p>
        <p class="card-subtitle">Ziel bis ${fmtDate(goal.due)} · ${dueLabel}</p>
        <span class="milestone-badge ${reached ? "done" : ""}">${reached ? "✓ erreicht" : "○ noch offen"}</span>
      `;
    } else {
      const historyKey = HISTORY_KEY_BY_GOAL[goal.id];
      const trend = historyKey ? computeTrend(data.metricsHistory?.[historyKey]) : null;
      card.innerHTML = `
        <p class="card-title">${goal.label}</p>
        <div class="gauge-row">
          <div class="gauge" style="--gc:${accent}"><span></span></div>
          <div class="gauge-meta">
            <span class="num">${fmtDE.format(goal.current)} <span class="num-u">${goal.unit}</span></span>
            <span class="lbl">Ziel ${fmtDE.format(goal.target)} ${goal.unit}</span>
            <span class="due">${dueLabel}</span>
          </div>
        </div>
        ${goalRealityHtml(goal, remaining)}
        ${trend !== null ? `<div class="goal-trend">${renderTrendBadge(trend, goal.unit)}</div>` : ""}
      `;

      // Meilenstein-Toast (siehe checkGoalMilestone); Live-Ziele erst, wenn ihr Stand aus dem Habit-Tracker feststeht
      if (liveGoalsReady || !habitGoalId(goal)) checkGoalMilestone(goal, pct);
    }
    if (!goal.isMilestone) animateGauge(card.querySelector(".gauge"), pct, accent);
    card.dataset.ready = liveGoalsReady ? "1" : "0";
    return card;
  }
  data.goals.forEach((goal) => {
    const card = buildGoalCard(goal);
    goalsGrid.appendChild(card);
    goalCardEls.set(goal, card);
  });
  // Ueberschrift der Sektion: das Jahr der spaetesten Frist (steht in index.html fest auf dem laufenden Jahr, ab dem Zielwechsel zeigt sie das neue)
  (function () {
    const h = document.getElementById("ziele-h"), real = (data.goals || []).filter((g) => !g.isMilestone), list = real.length ? real : data.goals || [];
    const years = list.map((g) => parseInt(String(g.due || "").slice(0, 4), 10)).filter((y) => y >= 2000);
    const node = h && Array.from(h.childNodes).find((n) => n.nodeType === 3 && /Ziele bis Ende \d{4}/.test(n.nodeValue));
    if (node && years.length) node.nodeValue = node.nodeValue.replace(/\d{4}/, String(Math.max.apply(null, years)));
  })();
  // Live-Ziele neu rechnen und ihre Karte an derselben Stelle austauschen (wie beim Studium-Countdown unten). Ruft renderHabits() nach jedem Haken und nach dem
  // Laden aus der Cloud auf; der erste Aufruf ersetzt die vorlaeufigen Karten aus dem Start.
  function refreshLiveGoalCards() {
    liveGoalsReady = true;
    (data.goals || []).forEach((goal) => {
      const n = habitGoalCount(goal);
      if (n === null) return;
      const old = goalCardEls.get(goal);
      if (old && old.dataset.ready === "1" && n === goal.current) return;
      goal.current = n;
      const card = buildGoalCard(goal);
      if (old && old.parentNode) old.parentNode.replaceChild(card, old);
      else goalsGrid.appendChild(card);
      goalCardEls.set(goal, card);
    });
  }

  // ---------- Studium-Countdown (nächste Prüfung/Abgabe) ----------
  // Bewusst klein — kein neuer "Privat"-Bereich, nur ein einzelner editierbarer Termin
  // als kompakte Karte in der Ziele-Sektion. Cloud-Sync ueber sync-data.json (siehe
  // Abschnitt "Cloud-Sync: Video-Ideen / Studium-Termin / To-Do / Aufgaben" unten),
  // gleiches Zeitstempel-Prinzip wie beim Habit-Tracker.
  const STUDIUM_STORAGE_KEY = "dashboard-studium-deadline";
  const loadStudiumDeadline = () => {
    try {
      const raw = dataStore.getItem(STUDIUM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.updatedAt !== "number") parsed.updatedAt = 0;
        return parsed;
      }
    } catch (e) {
      /* corrupted storage, fall back to empty */
    }
    return { label: "", date: "", updatedAt: -1 };
  };
  const saveStudiumDeadline = (d) => {
    const state = { label: d.label || "", date: d.date || "", updatedAt: Date.now() };
    dataStore.setItem(STUDIUM_STORAGE_KEY, JSON.stringify(state));
    scheduleAutoSync("syncdata");
    return state;
  };

  function buildStudiumCard() {
    const deadline = loadStudiumDeadline();
    const card = document.createElement("div");
    card.className = "card goal-card studium-card";
    card.style.setProperty("--card-accent", "var(--accent-privat)");

    if (deadline.date) {
      const remaining = daysUntil(deadline.date);
      const dueLabel =
        remaining > 0 ? `noch ${fmtDE.format(remaining)} Tage` : remaining === 0 ? "heute" : "vorbei";
      card.innerHTML = `
        <p class="card-title">${pxSpr("book", 18)} ${escapeHtml(deadline.label || "Prüfung/Abgabe")}</p>
        <p class="card-subtitle">${fmtDate(deadline.date)} · ${dueLabel}</p>
        <button type="button" class="link-button-inline" id="studiumEditBtn">Ändern</button>
      `;
    } else {
      card.innerHTML = `
        <p class="card-title">${pxSpr("book", 18)} Studium</p>
        <p class="card-subtitle">Noch keine nächste Prüfung/Abgabe eingetragen</p>
        <button type="button" class="link-button-inline" id="studiumEditBtn">Termin eintragen</button>
      `;
    }

    card.querySelector("#studiumEditBtn").addEventListener("click", async () => {
      const values = await askForm({
        title: "Nächste Prüfung oder Abgabe",
        sub: "Daraus wird der Countdown in den Zielen.",
        fields: [
          { label: "Bezeichnung", value: deadline.label || "", placeholder: "z.B. Klausur Marketing", maxlength: 60 },
          { label: "Datum", type: "date", value: deadline.date || "" }
        ]
      });
      if (!values) return;
      saveStudiumDeadline({ label: values[0].trim(), date: values[1].trim() });
      refreshStudiumCard();
    });

    return card;
  }
  // Eigene Funktion statt direkt in buildStudiumCard, da diese Karte auch nach einem
  // Remote-Fetch (neuerer Cloud-Stand) neu gebaut wird, ohne die Position der anderen
  // Ziel-Karten in goalsGrid zu verschieben (replaceChild statt remove+append).
  let studiumCardEl = null;
  function refreshStudiumCard() {
    const newCard = buildStudiumCard();
    if (studiumCardEl && studiumCardEl.parentNode) {
      studiumCardEl.parentNode.replaceChild(newCard, studiumCardEl);
    } else {
      goalsGrid.appendChild(newCard);
    }
    studiumCardEl = newCard;
  }
  refreshStudiumCard();

  // ---------- Business ----------
  const businessGrid = document.getElementById("businessGrid");
  const accentVarByKey = {
    bricklink: "var(--accent-bricklink)",
    bricksOnTheFloor: "var(--accent-bricks)",
    brainwalkers: "var(--accent-brainwalkers)"
  };

  const RHYTHM_META = {
    green: { dot: '<i class="rdot"></i>', label: "im Rhythmus" },
    yellow: { dot: '<i class="rdot"></i>', label: "wird knapp" },
    red: { dot: '<i class="rdot"></i>', label: "überfällig" }
  };

  function daysSince(iso) {
    if (!iso) return null;
    return Math.floor((now - new Date(iso)) / 86400000);
  }

  function rhythmStatus(days, targetDays) {
    if (days === null) return null;
    if (days <= targetDays) return "green";
    if (days <= targetDays * 1.5) return "yellow";
    return "red";
  }

  function renderRhythmBadge(biz) {
    if (!biz.uploadRhythmDays) return "";
    const days = daysSince(biz.lastUploadAt);
    if (days === null) {
      return `<p class="rhythm-badge neutral">${pxSpr("hourglass", 14)} Longform-Rhythmus: noch nicht synchronisiert</p>`;
    }
    const status = rhythmStatus(days, biz.uploadRhythmDays);
    const meta = RHYTHM_META[status];
    const dayLabel = days === 0 ? "heute" : days === 1 ? "vor 1 Tag" : `vor ${days} Tagen`;
    return `<p class="rhythm-badge ${status}">${meta.dot} Letztes Longform-Video ${dayLabel} · ${meta.label}<span class="rb-goal"> (Ziel: alle ${biz.uploadRhythmDays} Tage, Shorts zählen nicht)</span></p>`;
  }

  // Cloud-Sync ueber sync-data.json, gleiches Zeitstempel-Prinzip wie beim Habit-Tracker
  // (siehe Abschnitt weiter unten). "Naechste Video-Idee" wird ueber ein explizites
  // nextId bestimmt statt ueber die Listenposition: wird die aktuelle naechste Idee
  // abgehakt/entfernt, bleibt der Platz bewusst LEER, statt automatisch die naechste aus
  // "Weitere Ideen" nachrutschen zu lassen - befoerdert wird ausschliesslich per Klick.
  // Migriert drei Altformate transparent: {items, updatedAt} ohne nextId (Zwischenversion,
  // wo Position 0 implizit "naechste Idee" war), {text, updatedAt} (Einzelidee vor jeglicher
  // Liste) und ein purer String (vor jeglichem Wrapper).
  const loadIdeaState = (key) => {
    const raw = dataStore.getItem(`dashboard-idea-${key}`);
    if (raw === null) return { nextId: null, items: [], updatedAt: -1 };
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.items)) {
        if (typeof parsed.updatedAt !== "number") parsed.updatedAt = 0;
        if (!("nextId" in parsed)) parsed.nextId = parsed.items[0]?.id ?? null;
        return parsed;
      }
      if (parsed && typeof parsed === "object" && typeof parsed.text === "string") {
        const item = parsed.text.trim() ? { id: newId(), text: parsed.text } : null;
        return {
          nextId: item ? item.id : null,
          items: item ? [item] : [],
          updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0
        };
      }
    } catch (e) {
      /* Alt-Alt-Format: purer String vor jeglichem Wrapper */
      if (raw.trim()) {
        const item = { id: newId(), text: raw };
        return { nextId: item.id, items: [item], updatedAt: 0 };
      }
      return { nextId: null, items: [], updatedAt: 0 };
    }
    return { nextId: null, items: [], updatedAt: -1 };
  };
  const saveIdeaState = (key, nextId, items) => {
    const state = { nextId, items, updatedAt: Date.now() };
    dataStore.setItem(`dashboard-idea-${key}`, JSON.stringify(state));
    scheduleAutoSync("syncdata");
    return state;
  };
  const ideaWidgets = {};

  function renderIdeaWidget(key) {
    const widget = ideaWidgets[key];
    if (!widget) return;
    const state = loadIdeaState(key);
    const nextItem = state.items.find((i) => i.id === state.nextId) || null;
    const backlogItems = state.items.filter((i) => i.id !== state.nextId);

    widget.nextEl.classList.remove("done");
    widget.nextEl.classList.toggle("empty", !nextItem);
    widget.nextEl.innerHTML = nextItem
      ? `<input type="checkbox" aria-label="Video ist fertig — Idee entfernen" />
         <span class="idea-next-text">${escapeHtml(nextItem.text)}</span>`
      : `<span class="idea-next-empty">Noch keine Idee ausgewählt — eine aus „Weitere Ideen“ wählen.</span>`;
    if (nextItem) {
      widget.nextEl.querySelector("input[type=checkbox]").addEventListener("change", () => {
        removeIdeaItem(key, nextItem.id, widget.nextEl);
      });
    }

    // Weitere Ideen: nur die naechste Idee ist sichtbar, der Rest steckt in einem Ausklappfeld (beim Laden immer zu)
    widget.moreEl.hidden = backlogItems.length === 0;
    widget.moreNEl.textContent = String(backlogItems.length);
    if (!backlogItems.length) widget.moreEl.open = false;
    widget.backlogEl.innerHTML = backlogItems
      .map(
        (item) => `
        <li class="idea-row" data-id="${item.id}">
          <input type="checkbox" aria-label="Video ist fertig — Idee entfernen" />
          <span class="idea-row-text">${escapeHtml(item.text)}</span>
          <button type="button" class="idea-promote" aria-label="Als nächste Idee auswählen">↑</button>
        </li>`
      )
      .join("");
    widget.backlogEl.querySelectorAll(".idea-row").forEach((row) => {
      const id = row.dataset.id;
      row.querySelector("input[type=checkbox]").addEventListener("change", () => removeIdeaItem(key, id, row));
      row.querySelector(".idea-row-text").addEventListener("click", () => promoteIdea(key, id));
      row.querySelector(".idea-promote").addEventListener("click", () => promoteIdea(key, id));
    });
    staggerListOnce(widget.backlogEl);
    if (ukBoard) ukBoard.redraw(); // der Upload-Kalender zeigt dieselben Ideen
  }

  function promoteIdea(key, id) {
    const state = loadIdeaState(key);
    if (!state.items.some((i) => i.id === id)) return;
    saveIdeaState(key, id, state.items);
    renderIdeaWidget(key);
  }

  function removeIdeaItem(key, id, rowEl) {
    // Kurz sichtbar durchgestrichen wie bei Aufgaben, dann erst entfernen.
    rowEl.classList.add("done");
    setTimeout(() => {
      const state = loadIdeaState(key);
      const items = state.items.filter((i) => i.id !== id);
      // War die entfernte Idee gerade "naechste Idee": Platz bewusst leer lassen statt
      // automatisch eine andere nachrutschen zu lassen (siehe Kommentar oben).
      const nextId = state.nextId === id ? null : state.nextId;
      saveIdeaState(key, nextId, items);
      renderIdeaWidget(key);
    }, 400);
  }

  // ---------- Verlaufskurve in den Kanal-Karten ----------
  // Tageswerte der Abonnenten aus metricsHistory (von scripts/sync-all.mjs befuellt) als Linie mit Flaeche und Endpunkt unter der Abonnenten-Zeile.
  // Der Wert eines Tages erscheint beim Darueberfahren oder Antippen und per Pfeiltasten. Nur fuer die zwei Kanaele; ohne zwei Tageswerte erscheint nichts.
  const SPARK_HISTORY_KEY = { bricksOnTheFloor: "bricksOnTheFloorAbos", brainwalkers: "brainwalkersAbos" };
  const SPARK = { W: 380, H: 84, X0: 4, X1: 376, Y0: 8, Y1: 72 };
  const fmtNum = (n) => Math.round(n).toLocaleString("de-DE");
  const fmtDayMonth = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });

  function buildSparkline(series, what) {
    const pts = (Array.isArray(series) ? series : [])
      .filter((p) => p && typeof p.value === "number" && isFinite(p.value) && /^\d{4}-\d{2}-\d{2}$/.test(String(p.date)))
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .slice(-60);
    if (pts.length < 2) return null;
    const { W, X0, X1, Y0, Y1 } = SPARK;
    const vals = pts.map((p) => p.value);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo) * 0.12 || 1;
    lo -= pad; hi += pad;
    const xy = pts.map((p, i) => [X0 + (i * (X1 - X0)) / (pts.length - 1), Y1 - ((p.value - lo) / (hi - lo)) * (Y1 - Y0)]);
    const r1 = (n) => Math.round(n * 10) / 10;
    const line = xy.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
    const first = pts[0], last = pts[pts.length - 1], diff = last.value - first.value;
    const delta = diff > 0 ? `+${fmtNum(diff)}` : diff < 0 ? `−${fmtNum(-diff)}` : "±0";
    const [ex, ey] = xy[xy.length - 1];
    const label = `Verlauf der ${what}, ${fmtDayMonth(first.date)} bis ${fmtDayMonth(last.date)}: von ${fmtNum(first.value)} auf ${fmtNum(last.value)}. Mit den Pfeiltasten durch die Tage gehen.`;
    const html = `
        <div class="kc">
          <div class="kc-h"><span class="kc-l">Verlauf · ${pts.length} Tage</span><span class="kc-d ${diff > 0 ? "up" : diff < 0 ? "down" : "flat"}">${delta}</span></div>
          <div class="kc-plot" tabindex="0" role="group" aria-label="${escapeHtml(label)}">
            <svg viewBox="0 0 ${W} ${SPARK.H}" aria-hidden="true" focusable="false">
              <path class="kc-grid" d="M${X0} ${Y0}H${X1}M${X0} ${(Y0 + Y1) / 2}H${X1}M${X0} ${Y1}H${X1}"/>
              <polygon class="kc-area" points="${X0},${Y1} ${line} ${X1},${Y1}"/>
              <path class="kc-guide" d=""/>
              <polyline class="kc-line" points="${line}"/>
              <rect class="kc-dot" width="8" height="8" x="-20" y="-20"/>
              <rect class="kc-end" width="10" height="10" x="${r1(ex - 5)}" y="${r1(ey - 5)}"/>
            </svg>
            <span class="kc-tip" hidden></span>
          </div>
          <div class="kc-f"><span>${fmtDayMonth(first.date)} · ${fmtNum(first.value)}</span><span>${fmtDayMonth(last.date)} · ${fmtNum(last.value)}</span></div>
          <span class="kc-live" role="status" aria-live="polite"></span>
        </div>`;
    return { html, model: { pts, xy } };
  }

  function bindSparkline(plot, model) {
    if (!plot || !model) return;
    const { W, X0, X1, Y0, Y1 } = SPARK;
    const svg = plot.querySelector("svg"), tip = plot.querySelector(".kc-tip"), guide = plot.querySelector(".kc-guide"), dot = plot.querySelector(".kc-dot");
    const live = plot.parentElement.querySelector(".kc-live");
    const n = model.pts.length;
    let cur = -1, hideT = 0;
    const show = (i, announce) => {
      clearTimeout(hideT);
      cur = Math.max(0, Math.min(n - 1, i));
      const [x, y] = model.xy[cur], p = model.pts[cur];
      guide.setAttribute("d", `M${x} ${Y0}V${Y1}`);
      dot.setAttribute("x", x - 4);
      dot.setAttribute("y", y - 4);
      plot.classList.add("kc-on");
      tip.hidden = false;
      tip.textContent = `${fmtDayMonth(p.date)} · ${fmtNum(p.value)}`;
      const pct = (x / W) * 100;
      tip.style.left = `${pct}%`;
      tip.dataset.pos = pct < 22 ? "l" : pct > 78 ? "r" : "m";
      if (announce && live) live.textContent = tip.textContent;
    };
    const hide = () => {
      cur = -1;
      plot.classList.remove("kc-on");
      tip.hidden = true;
      dot.setAttribute("x", -20);
    };
    const idxAt = (clientX) => {
      const r = svg.getBoundingClientRect();
      if (!r.width) return 0;
      return Math.round(((((clientX - r.left) / r.width) * W - X0) / (X1 - X0)) * (n - 1));
    };
    plot.addEventListener("pointermove", (e) => show(idxAt(e.clientX)));
    plot.addEventListener("pointerdown", (e) => show(idxAt(e.clientX)));
    plot.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") hide();
      else hideT = setTimeout(hide, 2200);   // Touch: der Wert bleibt nach dem Antippen noch kurz stehen
    });
    plot.addEventListener("blur", hide);
    plot.addEventListener("keydown", (e) => {
      const k = e.key;
      if (k === "ArrowLeft" || k === "ArrowDown") { e.preventDefault(); show(cur < 0 ? n - 1 : cur - 1, true); }
      else if (k === "ArrowRight" || k === "ArrowUp") { e.preventDefault(); show(cur < 0 ? n - 1 : cur + 1, true); }
      else if (k === "Home") { e.preventDefault(); show(0, true); }
      else if (k === "End") { e.preventDefault(); show(n - 1, true); }
      else if (k === "Escape") hide();
    });
  }

  Object.entries(data.business).forEach(([key, biz]) => {
    const card = document.createElement("div");
    card.className = "card business-card";
    card.style.setProperty("--card-accent", accentVarByKey[key] || "var(--accent-goal)");

    if (key === "bricklink" && data.bricklinkOrders?.checkedAt) {
      biz = {
        ...biz,
        stats: biz.stats.map((s) =>
          s.label === "Sendung ausstehend"
            ? { ...s, value: String(data.bricklinkOrders.pendingShipments.length), hint: "live via Bricklink-API" }
            : s
        )
      };
    }

    // Nachrichten aus der Bricklink-API (siehe messageInfo): ersetzt eine aeltere Zeile oder fuegt sie nach "Sendung ausstehend" ein
    const msgInfo = key === "bricklink" ? messageInfo() : null;
    if (msgInfo) {
      const row = { ...messageRow(msgInfo), rowKey: "msgs" };
      const rest = biz.stats.filter((s) => !/^Nachrichten (unbeantwortet|ungelesen)$/.test(s.label));
      const after = rest.findIndex((s) => s.label === "Sendung ausstehend");
      rest.splice(after >= 0 ? after + 1 : rest.length, 0, row);
      biz = { ...biz, stats: rest };
    }

    const statRows = biz.stats.map(
      (s) => `
        <div class="stat-row"${s.rowKey ? ` data-row="${s.rowKey}"` : ""}>
          <span class="stat-label">${s.label}</span>
          <span class="stat-value"><span class="stat-value-num" data-final="${escapeHtml(s.value)}"></span>${s.hint ? `<span class="stat-hint${/^[+−-]\d/.test(String(s.hint)) ? "" : " stat-note"}">${s.hint}</span>` : ""}</span>
        </div>`
    );
    // Verlaufskurve der Abonnenten direkt unter der Abonnenten-Zeile (nur Bricks On The Floor und The Brainwalkers)
    const spark = SPARK_HISTORY_KEY[key] ? buildSparkline(data.metricsHistory?.[SPARK_HISTORY_KEY[key]], "Abonnenten") : null;
    if (spark) statRows.splice(Math.max(0, biz.stats.findIndex((s) => s.label === "Abonnenten")) + 1, 0, spark.html);
    const stats = statRows.join("");

    const isYoutubeChannel = key === "bricksOnTheFloor" || key === "brainwalkers";

    card.innerHTML = `
      <p class="card-title">${biz.title}<button type="button" class="card-i" aria-expanded="false" aria-label="Mehr zu ${escapeHtml(String(biz.title).replace(/<[^>]*>/g, ""))}" title="Mehr">i</button></p>
      <p class="card-subtitle">${biz.subtitle}</p>
      <div class="stat-list">${stats}</div>
      ${key === "bricklink" && window.createShopRadar ? '<div class="sr" data-sr></div>' : ""}
      ${biz.note ? `<p class="card-note">${biz.note}</p>` : ""}
      ${renderRhythmBadge(biz)}
      ${key === "bricksOnTheFloor" && communityBoard ? '<div class="cm-block" data-cm="botf"></div>' : ""}
      ${key === "brainwalkers" && communityBwBoard ? '<div class="cm-block" data-cm="bw"></div>' : ""}
      ${key === "bricksOnTheFloor" && coopBoard ? '<div class="cm-block" data-coop></div>' : ""}
      ${isYoutubeChannel && afterUploadBoard ? '<button type="button" class="au-open" data-au-open>After-Upload-Checkliste</button>' : ""}
      ${
        isYoutubeChannel
          ? `<div class="idea-note">
              <p class="idea-note-label">Nächste Video-Idee<button type="button" class="idea-plus" id="idea-plus-${key}" aria-expanded="false" aria-controls="idea-add-${key}">+ IDEE</button></p>
              <div class="idea-next" id="idea-next-${key}"></div>
              <details class="idea-more" id="idea-more-${key}" hidden>
                <summary><span>Weitere Ideen</span><em id="idea-more-n-${key}">0</em></summary>
                <ul class="idea-backlog" id="idea-backlog-${key}"></ul>
              </details>
              <div class="idea-add" id="idea-add-${key}">
                <textarea id="idea-input-${key}" rows="3" placeholder="Neue Idee…" maxlength="300"></textarea>
                <button type="button" id="idea-add-btn-${key}" aria-label="Idee hinzufügen">+</button>
              </div>
            </div>`
          : ""
      }
    `;
    businessGrid.appendChild(card);
    card.querySelectorAll(".stat-value-num").forEach((el) => animateStatValue(el));
    card.querySelector("[data-au-open]")?.addEventListener("click", () => afterUploadBoard && afterUploadBoard.open(key));
    const cmHost = card.querySelector("[data-cm]");
    if (cmHost) {
      cmHost.addEventListener("click", onCommunityClick);
      if (document.body.dataset.cloud === "ready") cmHost.innerHTML = communityHtml(cmHost.dataset.cm);
    }
    // kleines i: Untertitel, Zusatzzeilen und Hinweise der Karte ein- und ausblenden (alles Weitere steht sonst nur im Quelltext der Daten)
    const infoBtn = card.querySelector(".card-i");
    if (infoBtn) infoBtn.addEventListener("click", () => { const on = card.classList.toggle("show-info"); infoBtn.setAttribute("aria-expanded", String(on)); });
    if (spark) {
      const plot = card.querySelector(".kc-plot");
      bindSparkline(plot, spark.model);
      growBarsIn(plot);
    }

    if (isYoutubeChannel) {
      const nextEl = card.querySelector(`#idea-next-${key}`);
      const backlogEl = card.querySelector(`#idea-backlog-${key}`);
      const addInput = card.querySelector(`#idea-input-${key}`);
      const addBtn = card.querySelector(`#idea-add-btn-${key}`);
      const moreEl = card.querySelector(`#idea-more-${key}`);
      const moreNEl = card.querySelector(`#idea-more-n-${key}`);
      ideaWidgets[key] = { nextEl, backlogEl, moreEl, moreNEl };
      renderIdeaWidget(key);

      // "+ IDEE" klappt das Eingabefeld auf (und nach dem Hinzufuegen wieder zu)
      const plusBtn = card.querySelector(`#idea-plus-${key}`), ideaBox = card.querySelector(".idea-note");
      const openAdd = (on) => { ideaBox.classList.toggle("adding", on); plusBtn.setAttribute("aria-expanded", String(on)); if (on) addInput.focus(); };
      plusBtn.addEventListener("click", () => openAdd(!ideaBox.classList.contains("adding")));
      addInput.addEventListener("keydown", (e) => { if (e.key === "Escape") openAdd(false); });
      const addIdea = () => {
        const text = addInput.value.trim();
        if (!text) return;
        const state = loadIdeaState(key);
        // Neue Ideen landen immer in "Weitere Ideen" - auch wenn der "naechste Idee"-Platz
        // gerade leer ist, wird er nicht automatisch befuellt (nur per Klick, siehe oben).
        const newItem = { id: newId(), text };
        const items = [...state.items, newItem];
        saveIdeaState(key, state.nextId, items);
        addInput.value = "";
        openAdd(false);
        renderIdeaWidget(key);
        flashNewItem(backlogEl, newItem.id);
        const badge = ideaWidgets[key].moreNEl;
        if (!prefersReducedMotion() && badge) {
          badge.classList.remove("li-enter");
          void badge.offsetWidth;
          badge.classList.add("li-enter");
          badge.addEventListener("animationend", () => badge.classList.remove("li-enter"), { once: true });
        }
      };
      addBtn.addEventListener("click", addIdea);
      addInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          addIdea();
        }
      });
    }
  });

  // ---------- Umsatz-Trend (Bricklink) ----------
  const revenue = data.bricklinkRevenue;
  const hasWeekly = revenue?.weekly?.length > 0;
  const hasMonthly = revenue?.monthly?.length > 0;

  if (hasWeekly || hasMonthly) {
    document.getElementById("revenuePanel").hidden = false;
  }

  if (hasWeekly) {
    document.getElementById("revenueWeeklyBlock").hidden = false;
    const first = fmtDate(revenue.weekly[0].weekStart);
    const last = fmtDate(revenue.weekly[revenue.weekly.length - 1].weekStart);
    const weekCount = revenue.weekly.length;
    const revenueTrend =
      weekCount >= 2 ? revenue.weekly[weekCount - 1].total - revenue.weekly[weekCount - 2].total : null;
    document.getElementById("revenueWeeklyRangeLabel").innerHTML =
      `${first} – ${last} · pro Kalenderwoche` +
      (revenueTrend !== null ? ` · ${renderTrendBadge(Math.round(revenueTrend * 100) / 100, "€", "ggü. Vorwoche")}` : "");
    renderRevenueChart({
      svgId: "revenueChartWeekly",
      entries: revenue.weekly,
      currency: revenue.currency,
      keyField: "weekStart",
      formatLabel: (key) => new Date(key + "T00:00:00").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }),
      formatTooltip: (key) => `KW ab ${fmtDate(key)}`
    });
  }

  if (hasMonthly) {
    document.getElementById("revenueMonthlyBlock").hidden = false;
    const fmtMonth = (key) => new Date(key + "-01T00:00:00").toLocaleDateString("de-DE", { month: "short", year: "2-digit" });
    document.getElementById("revenueMonthlyRangeLabel").textContent = `${fmtMonth(revenue.monthly[0].month)} – ${fmtMonth(revenue.monthly[revenue.monthly.length - 1].month)} · pro Kalendermonat`;
    renderRevenueChart({
      svgId: "revenueChartMonthly",
      entries: revenue.monthly,
      currency: revenue.currency,
      keyField: "month",
      formatLabel: fmtMonth,
      formatTooltip: fmtMonth
    });
  }

  function renderRevenueChart({ svgId, entries, currency, keyField, formatLabel, formatTooltip }) {
    const container = document.getElementById(svgId);
    const maxTotal = Math.max(1, ...entries.map((e) => e.total));
    const currencySign = currency === "EUR" ? "€" : "";

    container.innerHTML = entries
      .map((e) => {
        const key = e[keyField];
        const h = Math.round((e.total / maxTotal) * 150) + 24;
        return `<div class="iso-bar-col" title="${formatTooltip(key)}: ${e.total.toFixed(2)} ${currency} (${e.orderCount} Bestellungen)">
          <div class="iso-bar-value">${Math.round(e.total)}${currencySign}</div>
          <div class="iso-bar" style="--h:${h}px"></div>
          <div class="iso-bar-label">${formatLabel(key)}</div>
        </div>`;
      })
      .join("");
    growBarsIn(container);
  }

  // ---------- Tages-To-Do ----------
  const TODO_CATEGORIES = [
    { id: "business", label: "Business (Bricklink & YouTube)", accent: "var(--accent-bricks)" },
    { id: "studium", label: "Studium & Job", accent: "var(--accent-privat)" },
    { id: "privat", label: "Privates", accent: "var(--accent-laden)" }
  ];

  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const TODO_STORAGE_KEY = `dashboard-todo-${todayKey()}`;

  // Cloud-Sync ueber sync-data.json, gleiches Zeitstempel-Prinzip wie beim Habit-Tracker
  // (siehe Abschnitt weiter unten). loadTodosState() liefert den Wrapper mit Zeitstempel
  // (fuer den Abgleich mit der Cloud), loadTodos() nur die Kategorien-Items (fuer die UI).
  // parseTodosPayload() ist von migrateStaleTodosToTasks() weiter unten mitbenutzt, um auch
  // die Tages-To-Do-Eintraege VERGANGENER Tage (eigener Storage-Key pro Tag) einlesen zu
  // koennen, nicht nur den heutigen TODO_STORAGE_KEY.
  const parseTodosPayload = (raw) => {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.items) {
        if (typeof parsed.updatedAt !== "number") parsed.updatedAt = 0;
        return parsed;
      }
      // Altformat: Kategorien-Objekt direkt ohne Wrapper (vor Einfuehrung des Cloud-Sync)
      return { items: parsed, updatedAt: 0 };
    } catch (e) {
      return null;
    }
  };
  const loadTodosState = () => {
    const raw = dataStore.getItem(TODO_STORAGE_KEY);
    if (raw) {
      const parsed = parseTodosPayload(raw);
      if (parsed) return parsed;
    }
    const empty = {};
    TODO_CATEGORIES.forEach((c) => (empty[c.id] = []));
    return { items: empty, updatedAt: -1 };
  };
  const loadTodos = () => loadTodosState().items;
  const saveTodos = (items) => {
    dataStore.setItem(TODO_STORAGE_KEY, JSON.stringify({ items, updatedAt: Date.now() }));
    scheduleAutoSync("syncdata");
  };

  let todos = loadTodos();
  const todoGrid = document.getElementById("todoGrid");

  // todoGrid wird bei JEDEM Render komplett neu aufgebaut (alle drei Spalten-Karten inkl.
  // ihrer <ul>s sind also bei jedem Aufruf brandneue DOM-Knoten) - ein data-Attribut-Flag
  // wie bei staggerListOnce() wuerde hier also nichts nuetzen. Stattdessen dieses Modul-
  // weite Flag: true nach dem allerersten Render, damit nur der initiale Seitenaufbau
  // gestaffelt einfliegt und nicht jede Kleinigkeit (Haekchen, geloeschter Eintrag) die
  // komplette Spalte neu einfliegen laesst.
  let todoGridStaggeredOnce = false;

  function renderTodos(opts = {}) {
    // Das Grid wird komplett neu gebaut. Damit ein halb getippter Text in einer anderen Spalte (und der Fokus) nicht verloren geht,
    // werden Entwuerfe und Fokus vorher gemerkt und danach wiederhergestellt.
    const oldInputs = Array.from(todoGrid.querySelectorAll(".todo-add input"));
    const drafts = oldInputs.map((i) => i.value);
    const active = document.activeElement;
    const focusInput = oldInputs.indexOf(active);
    const focusCheck = active && active.matches && active.matches(".todo-item input[type=checkbox]") ? active.closest(".todo-item").dataset.id : null;
    todoGrid.innerHTML = "";
    TODO_CATEGORIES.forEach((cat) => {
      const items = todos[cat.id] || [];
      const doneCount = items.filter((i) => i.done).length;

      const listHtml = items.length
        ? items
            .map(
              (item) => `
        <li class="todo-item ${item.done ? "done" : ""}" data-id="${item.id}">
          <input type="checkbox" ${item.done ? "checked" : ""} aria-label="Erledigt: ${escapeHtml(item.text)}" />
          <span>${escapeHtml(item.text)}</span>
          <button type="button" class="todo-remove" aria-label="Entfernen: ${escapeHtml(item.text)}">×</button>
        </li>`
            )
            .join("")
        : `<li class="todo-empty">Noch nichts eingetragen.</li>`;

      const card = document.createElement("div");
      card.className = "card todo-card";
      card.style.setProperty("--card-accent", cat.accent);
      card.innerHTML = `
        <p class="card-title">${cat.label}</p>
        <p class="todo-progress">${items.length ? `${doneCount}/${items.length} erledigt` : "&nbsp;"}</p>
        <div class="todo-add">
          <input type="text" placeholder="Aufgabe hinzufügen…" maxlength="120" />
          <button type="button" aria-label="Hinzufügen">+</button>
        </div>
        <ul class="todo-list">${listHtml}</ul>
      `;

      const input = card.querySelector(".todo-add input");
      const addItem = () => {
        const text = input.value.trim();
        if (!text) return;
        todos[cat.id] = todos[cat.id] || [];
        const newItem = { id: newId(), text, done: false };
        todos[cat.id].push(newItem);
        saveTodos(todos);
        input.value = "";
        renderTodos({ focusCat: cat.id });
        flashNewItem(todoGrid, newItem.id);
      };
      card.querySelector(".todo-add button").addEventListener("click", addItem);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") addItem();
      });

      card.querySelectorAll(".todo-item").forEach((row) => {
        const id = row.getAttribute("data-id");
        row.querySelector("input[type=checkbox]").addEventListener("change", (e) => {
          const item = todos[cat.id].find((i) => i.id === id);
          if (item) item.done = e.target.checked;
          if (e.target.checked && xpBoard) xpBoard.award(`todo:${id}`, 10, e.target); // Tages-To-Do = 10 XP
          saveTodos(todos);
          renderTodos();
        });
        row.querySelector(".todo-remove").addEventListener("click", () => {
          todos[cat.id] = todos[cat.id].filter((i) => i.id !== id);
          saveTodos(todos);
          renderTodos();
        });
      });

      todoGrid.appendChild(card);
      if (!todoGridStaggeredOnce) staggerListItems(card.querySelector(".todo-list"));
    });
    todoGridStaggeredOnce = true;

    const newInputs = Array.from(todoGrid.querySelectorAll(".todo-add input"));
    drafts.forEach((v, i) => {
      if (v && newInputs[i]) newInputs[i].value = v;
    });
    const focusCatIdx = opts.focusCat ? TODO_CATEGORIES.findIndex((c) => c.id === opts.focusCat) : -1;
    if (focusCatIdx >= 0 && newInputs[focusCatIdx]) newInputs[focusCatIdx].focus();
    else if (focusInput >= 0 && newInputs[focusInput]) newInputs[focusInput].focus();
    else if (focusCheck) todoGrid.querySelector(`.todo-item[data-id="${CSS.escape(focusCheck)}"] input[type=checkbox]`)?.focus();
  }

  renderTodos();

  // ---------- Aufgaben (persistent, kein täglicher Reset) ----------
  // Eine Liste fuer alles (frueher getrennt in "Aufgaben" und "Remote Tasks"). Jede Aufgabe hat eine Prioritaet (rot, gelb oder gruen; ohne Angabe gelb)
  // und eine Remote-Markierung (kleiner Weltkugel-Knopf). Gespeichert wird beides an der Aufgabe: prio ("red" | "yellow" | "green") und remote (true).
  // Angezeigt wird nach Prioritaet, rot zuerst; die gespeicherte Reihenfolge bleibt unveraendert und gilt innerhalb einer Stufe weiter.
  // Die alte Remote-Liste aus der Cloud (Feld remoteTasks) wird beim Laden einmal in diese Liste uebernommen (takeOver) und dann geleert.
  // Mail-Links an Aufgaben (z.B. "Kooperation beantworten"): nur Gmail-Adressen aus erlaubten Zeichen, damit nichts aus dem Attribut ausbrechen kann
  const GMAIL_URL = /^https:\/\/mail\.google\.com\/[\w\-.~:/?#@!$&()*+,;=%|\[\]]*$/;
  const TASK_LINK_ICON = '<svg viewBox="0 0 7 7" width="14" height="14" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h5v1H2zM6 1h1v4H6zM5 1h1v1H5zM4 2h1v1H4zM3 3h1v1H3zM2 4h1v1H2zM1 5h1v1H1z"/></svg>';
  const TASK_PRIOS = ["red", "yellow", "green"];
  const TASK_PRIO_NAME = { red: "Rot", yellow: "Gelb", green: "Grün" };
  const taskPrioOf = (item) => (TASK_PRIOS.includes(item.prio) ? item.prio : "yellow");
  function createTaskBoard({ storageKey, listId, inputId, addBtnId, xpKey }) {
    // Cloud-Sync ueber sync-data.json, gleiches Zeitstempel-Prinzip wie beim Habit-Tracker.
    const loadState = () => {
      try {
        const raw = dataStore.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return { items: parsed, updatedAt: 0 }; // Altformat: reines Array
          if (parsed && Array.isArray(parsed.items)) {
            if (typeof parsed.updatedAt !== "number") parsed.updatedAt = 0;
            return parsed;
          }
        }
      } catch (e) {
        /* corrupted storage, fall back to empty */
      }
      return { items: [], updatedAt: -1 };
    };
    const board = { items: loadState().items, loadState };
    const listEl = document.getElementById(listId);
    const inputEl = document.getElementById(inputId);
    board.listEl = listEl;

    board.save = () => {
      dataStore.setItem(storageKey, JSON.stringify({ items: board.items, updatedAt: Date.now() }));
      scheduleAutoSync("syncdata");
    };

    // Aufgabe aus dem Code anlegen (z.B. "Kooperation beantworten" aus coop.js); url = optionaler Link zur Mail, nur Gmail-Adressen ohne Sonderzeichen
    board.addTask = (text, url) => {
      const item = { id: newId(), text: String(text || "").trim().slice(0, 120), done: false };
      if (!item.text) return null;
      if (typeof url === "string" && GMAIL_URL.test(url)) item.url = url.slice(0, 400);
      board.items.push(item);
      board.save();
      board.render();
      flashNewItem(listEl, item.id);
      return item.id;
    };
    board.removeTask = (id) => {
      const before = board.items.length;
      board.items = board.items.filter((t) => t.id !== id);
      if (board.items.length === before) return false;
      board.save();
      board.render();
      return true;
    };

    // Verschiebt eine Aufgabe zurueck ins heutige Tages-To-Do (in die gewaehlte Spalte) - das
    // Gegenstueck zu migrateStaleTodosToTasks() weiter unten, das den umgekehrten Weg geht.
    function moveToTodo(id, categoryId) {
      const item = board.items.find((t) => t.id === id);
      if (!item) return;
      board.items = board.items.filter((t) => t.id !== id);
      todos[categoryId] = todos[categoryId] || [];
      const newItem = { id: newId(), text: item.text, done: false };
      todos[categoryId].push(newItem);
      board.save();
      saveTodos(todos);
      board.render();
      renderTodos();
      flashNewItem(todoGrid, newItem.id);
    }

    board.render = () => {
      // Reihenfolge der Anzeige: nach Prioritaet (rot, gelb, gruen), innerhalb einer Stufe wie gespeichert
      const shown = board.items
        .map((item, i) => ({ item, i }))
        .sort((a, b) => TASK_PRIOS.indexOf(taskPrioOf(a.item)) - TASK_PRIOS.indexOf(taskPrioOf(b.item)) || a.i - b.i)
        .map((x) => x.item);
      listEl.innerHTML = shown.length
        ? shown
            .map((item) => {
              const prio = taskPrioOf(item);
              return `
      <li class="todo-item task-item ${item.done ? "done" : ""}${item.remote ? " is-remote" : ""}" data-id="${item.id}" data-prio="${prio}">
        <input type="checkbox" ${item.done ? "checked" : ""} aria-label="Erledigt: ${escapeHtml(item.text)}" />
        <div class="task-prio-wrap">
          <button type="button" class="task-prio" aria-haspopup="true" aria-expanded="false" aria-label="Priorität: ${TASK_PRIO_NAME[prio]}, ändern" title="Priorität: ${TASK_PRIO_NAME[prio]}"><i></i></button>
          <div class="task-prio-menu" hidden>
            ${TASK_PRIOS.map((p) => `<button type="button" data-prio="${p}" aria-pressed="${p === prio}"><i class="tp-sq" data-prio="${p}"></i>${TASK_PRIO_NAME[p]}</button>`).join("")}
          </div>
        </div>
        <span>${escapeHtml(item.text)}</span>
        ${item.url && GMAIL_URL.test(item.url) ? `<a class="todo-link" href="${item.url}" target="_blank" rel="noopener" aria-label="Mail in Gmail öffnen" title="Mail in Gmail öffnen">${TASK_LINK_ICON}</a>` : ""}
        <button type="button" class="task-remote${item.remote ? " on" : ""}" aria-pressed="${item.remote ? "true" : "false"}" aria-label="Remote markieren" title="${item.remote ? "Remote-Markierung entfernen" : "Als Remote markieren"}">${pxSpr("globe", 14)}</button>
        <div class="todo-move-wrap">
          <button type="button" class="todo-move" aria-label="Ins Tages-To-Do verschieben" title="Ins Tages-To-Do verschieben">↩</button>
          <div class="todo-move-menu" hidden>
            ${TODO_CATEGORIES.map((cat) => `<button type="button" data-cat="${cat.id}">${cat.label}</button>`).join("")}
          </div>
        </div>
        <button type="button" class="todo-remove" aria-label="Entfernen: ${escapeHtml(item.text)}">×</button>
      </li>`;
            })
            .join("")
        : `<li class="todo-empty">Noch nichts eingetragen.</li>`;

      const closeAllMoveMenus = () => {
        listEl.querySelectorAll(".todo-move-menu, .task-prio-menu").forEach((m) => (m.hidden = true));
        listEl.querySelectorAll('.task-prio[aria-expanded="true"]').forEach((b) => b.setAttribute("aria-expanded", "false"));
      };

      listEl.querySelectorAll(".todo-item").forEach((row) => {
        const id = row.getAttribute("data-id");
        row.querySelector("input[type=checkbox]").addEventListener("change", () => {
          // Abhaken = erledigt: kurz sichtbar durchgestrichen, dann automatisch aus der Liste
          // entfernt (im Gegensatz zum Tages-To-Do, das bleibt hier nichts dauerhaft "erledigt"
          // liegen — das ist ja gerade der Sinn dieser Liste, anders als beim täglichen Reset).
          row.classList.add("done");
          if (xpBoard) xpBoard.award(`${xpKey}:${id}`, 12, row.querySelector("input[type=checkbox]")); // Aufgabe = 12 XP
          setTimeout(() => {
            board.items = board.items.filter((t) => t.id !== id);
            board.save();
            board.render();
          }, 400);
        });
        row.querySelector(".todo-remove").addEventListener("click", () => {
          board.items = board.items.filter((t) => t.id !== id);
          board.save();
          board.render();
        });
        // Prioritaet: Knopf mit Menue (rot, gelb, gruen); nach der Wahl springt die Zeile an ihren Platz in der Liste und blitzt kurz auf
        const prioBtn = row.querySelector(".task-prio");
        const prioMenu = row.querySelector(".task-prio-menu");
        prioBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const wasHidden = prioMenu.hidden;
          closeAllMoveMenus();
          prioMenu.hidden = !wasHidden;
          prioBtn.setAttribute("aria-expanded", String(!prioMenu.hidden));
        });
        prioMenu.querySelectorAll("button").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const item = board.items.find((t) => t.id === id);
            const p = btn.getAttribute("data-prio");
            if (!item || !TASK_PRIOS.includes(p) || p === taskPrioOf(item)) {
              closeAllMoveMenus();
              prioBtn.focus();
              return;
            }
            item.prio = p;
            board.save();
            board.render();
            flashNewItem(listEl, id);
            listEl.querySelector(`.todo-item[data-id="${CSS.escape(id)}"] .task-prio`)?.focus();
          });
        });
        // Remote: ein/aus
        row.querySelector(".task-remote").addEventListener("click", () => {
          const item = board.items.find((t) => t.id === id);
          if (!item) return;
          if (item.remote) delete item.remote;
          else item.remote = true;
          board.save();
          board.render();
          listEl.querySelector(`.todo-item[data-id="${CSS.escape(id)}"] .task-remote`)?.focus();
        });
        const menu = row.querySelector(".todo-move-menu");
        row.querySelector(".todo-move").addEventListener("click", (e) => {
          e.stopPropagation();
          const wasHidden = menu.hidden;
          closeAllMoveMenus();
          menu.hidden = !wasHidden;
        });
        menu.querySelectorAll("button").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            moveToTodo(id, btn.getAttribute("data-cat"));
          });
        });
      });

      if (!listEl.dataset.moveMenuOutsideClickBound) {
        listEl.dataset.moveMenuOutsideClickBound = "1";
        document.addEventListener("click", closeAllMoveMenus);
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape") closeAllMoveMenus();
        });
      }
      staggerListOnce(listEl);
    };

    function add() {
      const text = inputEl.value.trim();
      if (!text) return;
      const newItem = { id: newId(), text, done: false };
      board.items.push(newItem);
      board.save();
      inputEl.value = "";
      board.render();
      flashNewItem(listEl, newItem.id);
    }
    document.getElementById(addBtnId).addEventListener("click", add);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") add();
    });

    // Die frueheren Remote Tasks (Cloud-Feld remoteTasks) einmal in diese Liste uebernehmen: jeder offene Punkt kommt mit Remote-Markierung dazu
    // (gleiche ID = schon da, wird uebersprungen). Gibt true zurueck, wenn die alte Liste in der Cloud noch Eintraege hat und deshalb geleert werden
    // muss. takenIds verhindert, dass ein uebernommener und inzwischen abgehakter Punkt aus einem noch nicht geleerten Cloud-Stand wiederkommt.
    const takenIds = new Set();
    board.takeOver = (legacy) => {
      const list = legacy && Array.isArray(legacy.items) ? legacy.items : [];
      let added = 0;
      list.forEach((it) => {
        if (!it || typeof it.text !== "string" || !it.text.trim() || !it.id || takenIds.has(it.id)) return;
        takenIds.add(it.id);
        if (it.done || board.items.some((t) => t.id === it.id)) return;
        const copy = { id: String(it.id), text: it.text.trim().slice(0, 120), done: false, remote: true };
        if (typeof it.url === "string" && GMAIL_URL.test(it.url)) copy.url = it.url.slice(0, 400);
        board.items.push(copy);
        added++;
      });
      if (added) {
        board.save();
        board.render();
      }
      return list.length > 0;
    };

    // Cloud-Stand uebernehmen (Regeln siehe remoteWins). Direkt in den Speicher mit dem
    // Cloud-Zeitstempel, ohne save(): kein unnoetiger Rueck-Push.
    board.applyRemote = (remote) => {
      if (!remote) return;
      const localState = loadState();
      const remoteUpdatedAt = typeof remote.updatedAt === "number" ? remote.updatedAt : 0;
      const remoteItems = remote.items || [];
      if (remoteWins(remoteUpdatedAt, localState.updatedAt, remoteItems.length > 0, localState.items.length > 0)) {
        board.items = remoteItems;
        dataStore.setItem(storageKey, JSON.stringify({ items: board.items, updatedAt: remoteUpdatedAt }));
        board.render();
      }
    };

    // Fuer den Push nach sync-data.json; -1 ("nie gespeichert") auf 0 normalisieren.
    board.payload = () => {
      const st = loadState();
      return { items: st.items, updatedAt: Math.max(0, st.updatedAt) };
    };

    board.render();
    return board;
  }

  // Level-System (xp.js): jedes Abhaken gibt Punkte, die automatisch gezaehlt werden; Stand in der Cloud (Feld "xp" in sync-data.json)
  // Pixel-Dschungel (scenery.js): Bild als Hintergrund der Brain-Karte; die Easter Eggs haengen am Level (nur Anzeige, speichert nichts)
  const scenery = window.createScenery ? window.createScenery({}) : null;
  // Pixel-Gaeste (guests.js): Figuren und Dinge stehen direkt im Dashboard und kommen mit hoeheren Levels dazu (nur Anzeige, speichert nichts)
  const guests = window.createGuests ? window.createGuests({}) : null;
  const xpBoard = window.createXp
    ? window.createXp({
        dataStore,
        scheduleAutoSync,
        onChange: (i) => { if (scenery) scenery.setLevel(i.level); if (guests) guests.setLevel(i.level); },
        onGain: (pts, el) => pixelBurst(el || document.getElementById("lvlBox"), `+${pts} XP`),
        onLevelUp: (level, rank, rankUp) => celebrateLevelUp(level, rank, rankUp)
      })
    : null;
  let remoteXpRaw = null;

  const taskBoard = createTaskBoard({
    xpKey: "task",
    storageKey: "dashboard-tasks-v1",
    listId: "taskList",
    inputId: "taskInput",
    addBtnId: "taskAddBtn"
  });
  const taskList = taskBoard.listEl;
  // Frueher getrennte Remote Tasks: stehen sie in der Cloud noch (Feld remoteTasks), werden sie beim Laden in die Aufgaben uebernommen (takeOver)
  // und beim naechsten Speichern geleert. Der Zeitstempel der geleerten Liste bleibt gleich, damit der Stand sich nicht bei jedem Speichern aendert.
  let legacyRemoteClear = null;

  // Einkaufsliste (Logik, Symbole und Oberfläche in shopping.js). Liegt wie alles andere nur in der
  // Cloud: Feld "shopping" in sync-data.json, gleiche Zeitstempel-/Merge-Regeln wie die Aufgaben.
  const shoppingBoard = window.createShoppingBoard
    ? window.createShoppingBoard({ dataStore, scheduleAutoSync, remoteWins, newId, xp: xpBoard })
    : null;
  // Rohstand aus der Cloud: falls shopping.js mal nicht geladen ist, wird er beim Push unveraendert
  // zurueckgeschrieben statt versehentlich geloescht.
  let remoteShoppingRaw = null;

  // data.js frisch aus dem privaten Repo (nur als Daten gelesen); null ohne Token oder Zugriff
  async function readFreshData() {
    const { owner, repo } = dataRepoOf();
    const token = localStorage.getItem("dashboard-gh-token");
    if (!owner || !repo || !token) return null;
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/data.js`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.raw+json" }, cache: "no-store" });
    return res.ok ? window.PrivateData.parse(await res.text()) : null;
  }

  // Zeittracker (timetracker.js): ersetzt die frühere Zeit-Balance. Laufende Timer und im Dashboard erfasste Einträge
  // liegen nur in der Cloud (Feld "timetracker" in sync-data.json), die Historie kommt aus Notion (data.timeTracker.entries).
  const timeTrackerBoard = window.createTimeTracker
    ? window.createTimeTracker({
        dataStore,
        scheduleAutoSync,
        newId,
        notionEntries: data.timeTracker?.entries,
        notionAt: data.meta?.lastSyncedAt,
        refresh: () => fetchRemoteSyncData(),
        freshData: () => readFreshData()
      })
    : null;
  let remoteTimeTrackerRaw = null;

  // Preise bei Bricklink aendern (Shop-Radar, Preis-Check, Knopf PREIS ANPASSEN). Der Auftrag (Lot-Nummer, bisheriger und neuer Preis) wird im PRIVATEN Daten-Repo abgelegt
  // (bricklink-price-order.json; im oeffentlichen Repo soll nichts davon stehen), der Workflow bricklink-price.yml fuehrt ihn aus und schreibt das Ergebnis nach
  // bricklink-price-changes.json, das hier abgefragt wird. Ein Auftrag nach dem anderen. Die Pruefungen (Preis stimmt noch, Grenzen) macht der Workflow, siehe scripts/lib/priceedit.mjs.
  const PRICE_ORDER_FILE = "bricklink-price-order.json";
  const PRICE_RESULT_FILE = "bricklink-price-changes.json";
  const PRICE_WORKFLOW = "bricklink-price.yml";
  const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));
  let priceChain = Promise.resolve();
  // Schreibt eine JSON-Datei ins private Daten-Repo (Contents-API); liefert { ok, status, sha, rate }
  async function putPrivateJson(file, obj, sha, message) {
    const { owner, repo } = dataRepoOf();
    const token = localStorage.getItem("dashboard-gh-token");
    if (!owner || !repo || !token) throw new Error("GitHub-Token fehlt");
    const res = await serialWrite(async () => {
      const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${file}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
        body: JSON.stringify({ message, content: btoa(unescape(encodeURIComponent(JSON.stringify(obj, null, 1) + "\n"))), ...(sha ? { sha } : {}) })
      });
      markWrite();
      return r;
    });
    let newSha = sha;
    if (res.ok) {
      try { newSha = (await res.json()).content.sha; } catch (e) { /* egal */ }
    }
    return { ok: res.ok, status: res.status, sha: newSha, rate: !res.ok && (await isGithubRateLimit(res)) };
  }
  // Einen eigenen Auftrag zuruecknehmen, der nicht ausgefuehrt wurde (sonst blockiert er neue Auftraege, bis er nach 15 Minuten als abgelaufen gilt); ein spaet startender Lauf findet ihn dann nicht mehr und aendert nichts
  async function dropOrder(batch) {
    try {
      const cur = await readCloudJson(PRICE_ORDER_FILE);
      if (cur.json && cur.json.batch === batch) await putPrivateJson(PRICE_ORDER_FILE, { batch: "", at: "", changes: [] }, cur.sha, "Bricklink-Preise: Auftrag verworfen");
    } catch (e) { /* egal */ }
  }
  async function runPriceOrder(changes) {
    const cfg = getGithubConfig();
    if (!cfg) throw new Error("GitHub-Token fehlt");
    const batch = `pe-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const hdr = { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
    // 1. Auftrag im privaten Repo ablegen (ein noch offener, juengerer Auftrag eines anderen Laufs wird nicht ueberschrieben)
    const cur = await readCloudJson(PRICE_ORDER_FILE);
    const open = cur.json && Array.isArray(cur.json.changes) && cur.json.changes.length > 0 && Date.now() - Date.parse(cur.json.at || "") < 15 * 60 * 1000;
    if (open) throw new Error("Es läuft gerade noch ein anderer Preis-Auftrag. Bitte in zwei Minuten noch einmal versuchen.");
    const put = await putPrivateJson(PRICE_ORDER_FILE, { batch, at: new Date().toISOString(), changes }, cur.sha, "Bricklink-Preise: Auftrag");
    if (!put.ok) {
      throw new Error(put.rate ? RATE_LIMIT_MSG : put.status === 401 || put.status === 403 ? "Der GitHub-Token darf im privaten Daten-Repo nicht schreiben" : put.status === 409 || put.status === 422 ? "Konflikt beim Ablegen des Auftrags, bitte noch einmal versuchen" : `GitHub antwortete mit Status ${put.status}`);
    }
    // 2. Workflow starten
    const disp = await serialWrite(async () => {
      const r = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/actions/workflows/${PRICE_WORKFLOW}/dispatches`, { method: "POST", headers: hdr, body: JSON.stringify({ ref: "main", inputs: { batch } }) });
      markWrite();
      return r;
    });
    if (disp.status !== 204) {
      putPrivateJson(PRICE_ORDER_FILE, { batch: "", at: "", changes: [] }, put.sha, "Bricklink-Preise: Auftrag zurückgenommen").catch(() => {});
      throw new Error(disp.status === 404 || disp.status === 422 ? "Der Workflow für Preisänderungen wurde bei GitHub nicht gefunden" : `GitHub antwortete mit Status ${disp.status}`);
    }
    // 3. Auf das Ergebnis warten: erst nach etwa 15 Sekunden nachsehen, danach alle 5; zwischendurch auch den Lauf selbst (endet er ohne Ergebnis, nicht bis zum Schluss warten)
    const t0 = Date.now();
    let endedAt = 0, fatal = "";
    for (let i = 0; Date.now() - t0 < 200000; i++) {
      await waitMs(i === 0 ? 15000 : 5000);
      try {
        const res = await readCloudJson(PRICE_RESULT_FILE);
        const mine = res.json && Array.isArray(res.json.changes) ? res.json.changes.filter((c) => c && c.batch === batch) : [];
        if (mine.length) return mine;
      } catch (e) { /* kurzer Netzfehler: weiter versuchen */ }
      if (i % 2 === 1) {
        try {
          const rr = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/actions/workflows/${PRICE_WORKFLOW}/runs?per_page=10`, { headers: hdr, cache: "no-store" });
          const run = rr.ok ? ((await rr.json()).workflow_runs || []).find((x) => String(x.display_title || "").includes(batch)) : null;
          if (run && run.status === "completed") {
            if (!endedAt) endedAt = Date.now();
            else if (Date.now() - endedAt > 12000) fatal = run.conclusion === "success" ? "Unklar, ob der Preis geändert wurde: Der Lauf bei GitHub ist beendet, ein Ergebnis ist aber nicht angekommen. Bitte in Bricklink nachsehen." : "Unklar, ob der Preis geändert wurde: Der Lauf bei GitHub ist fehlgeschlagen (Tab Actions, „Bricklink price change“). Bitte in Bricklink nachsehen.";
          }
        } catch (e) { /* egal */ }
        if (fatal) { await dropOrder(batch); throw new Error(fatal); }
      }
    }
    await dropOrder(batch);
    throw new Error("Unklar, ob der Preis geändert wurde: Keine Rückmeldung nach gut drei Minuten. Bitte in Bricklink nachsehen.");
  }
  const priceEditBoard = {
    // alle bisherigen Ergebnisse (aelteste zuerst); wirft ohne Token oder Zugriff
    history: async () => {
      const res = await readCloudJson(PRICE_RESULT_FILE);
      return res.json && Array.isArray(res.json.changes) ? res.json.changes : [];
    },
    // fuehrt die Aenderungen aus und liefert die Ergebnis-Zeilen (result "ok", "skipped" oder "failed"); wirft bei Fehlern vor oder waehrend des Laufs
    run: (changes) => {
      const job = priceChain.then(() => runPriceOrder(changes));
      priceChain = job.then(() => {}, () => {});
      return job;
    }
  };

  // Preis-Check sofort kontrollieren (Shop-Radar, Knopf JETZT PRUEFEN): startet den Workflow check-prices.yml (der sonst alle 2 Stunden von selbst laeuft), wartet auf sein Ende (er teilt sich
  // die Warteschlange mit dem Sync, kann also warten) und liest danach data.bricklinkPrices frisch aus dem privaten Repo (data.js).
  const CHECK_WORKFLOW = "check-prices.yml";
  async function loadFreshPrices() {
    const { owner, repo } = dataRepoOf();
    const token = localStorage.getItem("dashboard-gh-token");
    if (!owner || !repo || !token) throw new Error("GitHub-Token fehlt");
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/data.js`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.raw+json" }, cache: "no-store" });
    if (!res.ok) throw new Error(`Die Daten konnten nicht neu geladen werden (Status ${res.status})`);
    const fresh = window.PrivateData.parse(await res.text()); // nur lesen, nie ausfuehren (private.js)
    const prices = fresh && fresh.bricklinkPrices;
    if (!prices || typeof prices !== "object") throw new Error("Der Preis-Check fehlt in den geladenen Daten");
    // dazu das Lager mit dem Rabattvorschlag (die Kontrolle rechnet ihn ebenfalls neu)
    return { prices, inventory: fresh.bricklinkInventory || null, discounts: fresh.bricklinkDiscounts || null };
  }
  async function runPriceCheck() {
    const cfg = getGithubConfig();
    if (!cfg) throw new Error("GitHub-Token fehlt");
    const tag = `pc-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const hdr = { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
    const disp = await serialWrite(async () => {
      const r = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/actions/workflows/${CHECK_WORKFLOW}/dispatches`, { method: "POST", headers: hdr, body: JSON.stringify({ ref: "main", inputs: { tag } }) });
      markWrite();
      return r;
    });
    if (disp.status === 401 || disp.status === 403) throw new Error((await isGithubRateLimit(disp)) ? RATE_LIMIT_MSG : "Der GitHub-Token darf keine Workflows starten");
    if (disp.status !== 204) throw new Error(disp.status === 404 || disp.status === 422 ? "Der Workflow für die Prüfung wurde bei GitHub nicht gefunden" : `GitHub antwortete mit Status ${disp.status}`);
    // Auf das Ende des Laufs warten (erst nach etwa 10 Sekunden nachsehen, danach alle 5; bis zu 5 Minuten, weil ein laufender Sync den Lauf aufhaelt)
    const t0 = Date.now();
    let run = null;
    for (let i = 0; Date.now() - t0 < 300000; i++) {
      await waitMs(i === 0 ? 10000 : 5000);
      try {
        const rr = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/actions/workflows/${CHECK_WORKFLOW}/runs?per_page=10`, { headers: hdr, cache: "no-store" });
        if (rr.ok) run = ((await rr.json()).workflow_runs || []).find((x) => String(x.display_title || "").includes(tag)) || run;
      } catch (e) { /* kurzer Netzfehler: weiter versuchen */ }
      if (run && run.status === "completed") break;
    }
    if (!run || run.status !== "completed") throw new Error("Die Prüfung läuft noch (vielleicht ist gerade ein Sync dran). Bitte später die Seite neu laden.");
    if (run.conclusion !== "success") throw new Error(run.conclusion === "cancelled" ? "Der Lauf wurde abgebrochen, weil ein neuerer ihn ersetzt hat. Bitte noch einmal versuchen." : "Der Lauf bei GitHub ist fehlgeschlagen (Tab Actions, „Check prices“). Meist war es nur ein Zusammenstoß beim Speichern, bitte noch einmal drücken.");
    return loadFreshPrices();
  }
  const priceCheckBoard = { run: runPriceCheck };

  // Shop-Radar (shopradar.js): Ausklappmenue in der Karte "Bricklink Store". Zahlen aus data.bricklinkRevenue, data.bricklinkInventory und data.bricklinkSales (Sync),
  // das Jahresziel "bricklink-parts" aus data.goals, Stunden aus dem Zeittracker. Es speichert nichts (auch nicht in der Cloud); nur XP fuer das Wochenziel. Einzige Ausnahme: Preise bei Bricklink aendern (priceEditBoard oben).
  const shopRadar = window.createShopRadar ? window.createShopRadar({ data, hours: timeTrackerBoard, getXp: () => xpBoard, askForm, toast, priceEdit: priceEditBoard, priceCheck: priceCheckBoard, onFresh: () => { if (discSeenBoard) discSeenBoard.setItems(discountDueItems()); } }) : null;
  if (shopRadar) document.querySelectorAll("[data-sr]").forEach((el) => shopRadar.mount(el));

  // Handy-Notiz (inbox.js): Notizen von jedem Geraet in eine Cloud-Inbox; das lokale Skript sync-brainmap.ps1 uebernimmt
  // sie am PC nach Obsidian, danach tauchen sie in data.notes auf und die Liste zeigt ein Haekchen.
  const inboxBoard = window.createInbox
    ? window.createInbox({ dataStore, scheduleAutoSync, newId, areas: data.brainMap?.areas, notes: data.notes, xp: xpBoard })
    : null;
  let remoteInboxRaw = null;

  // Einklappbare Fenster (fold.js): welche Sektionen zugeklappt sind, steht als Liste in der Cloud (Standard: alles offen).
  const foldBoard = window.createFold ? window.createFold({ dataStore, scheduleAutoSync }) : null;
  let remoteFoldRaw = null;

  // Training (training.js): Plan, Workout-Modus, Verlauf. Eigene Cloud-Datei training-data.json (nicht Teil von sync-data.json) plus lokale
  // Sicherheitskopie im Browser fuer das Handy im Studio ohne Netz. Neue Rekorde (All-Time-High) geben extra XP, am Ende wird das Habit "Gym" abgehakt.
  const trainingBoard = window.createTraining && document.getElementById("trMain")
    ? window.createTraining({
        main: document.getElementById("trMain"),
        syncEl: document.getElementById("trSync"),
        readCloudJson,
        getGithubConfig,
        escapeHtml,
        todayKey,
        xp: xpBoard,
        habitDone: setHabitDone,
        cloudReady: () => document.body.dataset.cloud === "ready",
        status: setAutoSyncStatus,
        serial: serialWrite,
        wrote: markWrite
      })
    : null;

  // Outfits (outfit-core.js, outfit-photo.js, outfit-ui.js): Kleiderschrank mit freigestellten Fotos. Daten liegen in einem PRIVATEN GitHub-Repo
  // (Standard "outfit-daten", gleicher Token) plus lokaler Kopie im Browser; nichts davon im oeffentlichen Dashboard-Repo. Ein Fehler hier darf den Rest nicht stoeren.
  let outfitBoard = null;
  try {
    outfitBoard = window.createOutfit && document.getElementById("ofMain")
      ? window.createOutfit({
          main: document.getElementById("ofMain"),
          syncEl: document.getElementById("ofSync"),
          owner: data.github?.owner,
          escapeHtml,
          todayKey,
          xp: xpBoard,
          toast,
          serial: serialWrite,
          wrote: markWrite
        })
      : null;
  } catch (err) {
    console.error("Outfits konnten nicht gestartet werden:", err);
  }

  // LEGO-Sammlung (lego.js): Sets mit Einkaufspreisen, Bricklink-Wert, Rendite und Verlauf. Die Daten (lego-data.json, lego-prices.json, lego-img.json) liegen im
  // PRIVATEN Daten-Repo. Neue Sets holen ihren Wert ueber den Workflow lego-prices.yml. Ein Fehler hier darf den Rest nicht stoeren.
  let legoBoard = null;
  try {
    legoBoard = window.createLego && document.getElementById("lgMain")
      ? window.createLego({
          main: document.getElementById("lgMain"),
          syncEl: document.getElementById("lgSync"),
          readCloudJson,
          getGithubConfig,
          escapeHtml,
          toast,
          serial: serialWrite,
          wrote: markWrite,
          status: setAutoSyncStatus,
          pixel: PX,
          dispatch: async (file) => {
            const cfg = getGithubConfig();
            if (!cfg) return false;
            const res = await serialWrite(async () => {
              const r = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/actions/workflows/${file}/dispatches`, {
                method: "POST",
                headers: { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
                body: JSON.stringify({ ref: "main" })
              });
              markWrite();
              return r;
            });
            return res.status === 204;
          }
        })
      : null;
  } catch (err) {
    console.error("LEGO-Sammlung konnte nicht gestartet werden:", err);
  }

  // Schnellsuche (palette.js): Strg+K, "/" oder die Lupe in der Kopfleiste. Angelegt wird ueber die vorhandenen Eingaben (Einkauf, Aufgaben)
  // und Boards; nur die Tages-To-Do-Karte bekommt hier eine eigene Funktion, weil ihre Eingabe je Kategorie getrennt ist.
  const paletteBoard = window.createPalette
    ? window.createPalette({
        expand: (id) => { if (foldBoard) foldBoard.expand(id); },
        toast,
        training: trainingBoard,
        openNote: inboxBoard ? () => inboxBoard.open() : null,
        openAfterUpload: afterUploadBoard ? () => afterUploadBoard.open() : null,
        communityDone: communityBoard ? () => communityMark("botf", communityBoard.today(), `Community-Post eingetragen. Der nächste ist in ${communityBoard.days()} Tagen fällig.`) : null,
        communityDoneBw: communityBwBoard ? () => communityMark("bw", communityBwBoard.today(), `Community-Post (Brainwalkers) eingetragen. Der nächste ist in ${communityBwBoard.days()} Tagen fällig.`) : null,
        openShopRadar: shopRadar ? () => { if (foldBoard) foldBoard.expand("business"); shopRadar.open(); } : null,
        openCoop: coopBoard ? () => coopBoard.open() : null,
        openUploadCal: ukBoard ? () => ukBoard.open() : null,
        addNote: inboxBoard ? (text) => inboxBoard.addText(text) : null,
        todoCats: TODO_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
        addTodo: (catId, text) => {
          const t = String(text || "").trim().slice(0, 120);
          if (!t || !TODO_CATEGORIES.some((c) => c.id === catId) || document.body.dataset.cloud !== "ready") return false;
          todos[catId] = todos[catId] || [];
          const item = { id: newId(), text: t, done: false };
          todos[catId].push(item);
          saveTodos(todos);
          renderTodos();
          flashNewItem(todoGrid, item.id);
          return true;
        }
      })
    : null;

  // Nicht abgehakte Tages-To-Dos VERGANGENER Tage nach "Aufgaben" uebernehmen, bevor der
  // alte Tages-Eintrag verworfen wird. Jeder Tag hat einen eigenen Storage-Key
  // (dashboard-todo-JJJJ-MM-TT) - ein neuer Tag bedeutet bisher einfach einen neuen, leeren
  // Key (TODO_STORAGE_KEY oben), der alte blieb bislang ungenutzt liegen. Jetzt: offene
  // Punkte wandern automatisch rueber, erledigte verfallen wie gehabt, und der alte
  // Tages-Key wird danach geloescht (idempotent - beim naechsten Laden ist nichts mehr da,
  // was nochmal migriert werden koennte).
  function migrateStaleTodosToTasks() {
    const todayK = todayKey();
    let moved = false;
    [...cloudMem.keys()]
      .filter((k) => /^dashboard-todo-\d{4}-\d{2}-\d{2}$/.test(k) && k !== TODO_STORAGE_KEY)
      .forEach((key) => {
        const dateStr = key.slice("dashboard-todo-".length);
        if (dateStr >= todayK) return; // heute oder in der Zukunft (Zeitzonen-Kuriosum): unberuehrt lassen
        const raw = dataStore.getItem(key);
        const state = raw ? parseTodosPayload(raw) : null;
        if (state) {
          TODO_CATEGORIES.forEach((cat) => {
            (state.items[cat.id] || []).forEach((item) => {
              if (!item.done) {
                taskBoard.items.push({ id: newId(), text: item.text, done: false });
                moved = true;
              }
            });
          });
        }
        dataStore.removeItem(key);
      });
    if (moved) {
      taskBoard.save();
      taskBoard.render();
    }
  }
  // Wird erst nach dem Laden der Cloud-Daten ausgefuehrt (siehe loadAllFromCloud) - nur dann
  // sind importierte Alt-Staende und der Cloud-Stand schon zusammengefuehrt.

  // ---------- Habit-Tracker ----------
  const HABIT_STORAGE_KEY = "dashboard-habits-v1";
  // 12 Farben (--hc-0 bis --hc-11 in styles.css): jede Gewohnheit bekommt ihre eigene und behaelt sie
  const HABIT_COLORS = Array.from({ length: 12 }, (_, i) => `var(--hc-${i})`);
  const habitColorOf = (h) => HABIT_COLORS[(Number.isInteger(h.color) ? h.color : 0) % HABIT_COLORS.length];
  const HABIT_DEFAULTS = [
    { id: "gym", label: "Gym", targetPerWeek: 7 },
    { id: "rauchfrei", label: "Rauchfreier Tag", targetPerWeek: 7 },
    { id: "koffein", label: "<2x Koffein", targetPerWeek: 7 }
  ];
  // Faellt jede Gewohnheit standardmaessig auf "taeglich" (7/7) zurueck - fuer Alt-Eintraege
  // (lokal oder aus der Cloud) ohne targetPerWeek, und schuetzt vor kaputten/leeren Werten.
  const normalizeHabit = (h) => ({
    id: h.id,
    label: h.label,
    targetPerWeek: Number.isInteger(h.targetPerWeek) && h.targetPerWeek >= 1 && h.targetPerWeek <= 7 ? h.targetPerWeek : 7,
    ...(Number.isInteger(h.color) && h.color >= 0 && h.color < HABIT_COLORS.length ? { color: h.color } : {})
  });
  // Die am wenigsten benutzte Farbe, bei Gleichstand die erste: so bekommt jede Gewohnheit eine andere, solange Farben frei sind
  const leastUsedHabitColor = (list) => {
    const counts = HABIT_COLORS.map(() => 0);
    list.forEach((h) => { if (Number.isInteger(h.color)) counts[h.color]++; });
    let best = 0;
    counts.forEach((c, i) => { if (c < counts[best]) best = i; });
    return best;
  };
  // Alt-Eintraege ohne Farbe bekommen reihum eine (immer gleich, auf jedem Geraet, bis sie beim naechsten Speichern mitgeschrieben wird)
  const normalizeHabits = (list) => {
    const out = (list || []).map(normalizeHabit);
    out.forEach((h) => { if (!Number.isInteger(h.color)) h.color = leastUsedHabitColor(out); });
    return out;
  };

  const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const yesterdayKey = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  };
  const mondayOf = (date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const day = d.getDay() || 7;
    if (day !== 1) d.setDate(d.getDate() - (day - 1));
    return d;
  };

  function loadHabitState() {
    try {
      const raw = dataStore.getItem(HABIT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Stand existiert schon lokal (ggf. aus der Zeit vor Einfuehrung von
        // "updatedAt") - auf 0 statt -1 defaulten, damit ein reiner Zeitstempel-
        // Gleichstand mit der Cloud NICHT automatisch die Cloud gewinnen laesst
        // und so echte, noch nicht gepushte lokale Aenderungen ueberschreibt.
        if (typeof parsed.updatedAt !== "number") parsed.updatedAt = 0;
        parsed.habits = normalizeHabits(parsed.habits);
        return parsed;
      }
    } catch (e) {
      /* corrupted storage, fall back to defaults */
    }
    // Kein lokaler Stand vorhanden (frisches Geraet/Browser): -1 statt 0, damit der
    // erste fetchRemoteHabits()-Aufruf beim Laden IMMER den Cloud-Stand uebernimmt,
    // auch wenn habits-data.json selbst noch kein "updatedAt" hat (dann 0, siehe unten).
    return { habits: normalizeHabits(HABIT_DEFAULTS), log: {}, updatedAt: -1 };
  }

  // ---------- Habit-Tracker: Cloud-Sync über GitHub Contents API ----------
  // Kein neuer Dienst nötig: läuft am globalen "Sync"-Button oben rechts mit (derselbe
  // GitHub-Token/Repo wie für den Daten-Sync) und schreibt den Habit-Stand zusätzlich in
  // habits-data.json im Repo. Notion fiel raus: dessen API blockt direkte Browser-Aufrufe
  // (kein CORS), GitHub erlaubt das — genau wie beim Sync-Button oben schon genutzt.
  // Lesen beim Laden geht ohne Token (öffentliche Datei über GitHub Pages), Schreiben
  // braucht den Token mit Berechtigung "Contents: Read and write".
  const HABIT_REMOTE_FILE = "habits-data.json";
  const habitSyncStatusEl = document.getElementById("habitSyncStatus");
  let habitCloudSha = null;

  function setHabitSyncStatus(state, detail) {
    if (!habitSyncStatusEl) return;
    const time = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const map = {
      idle: "Änderungen werden automatisch in der Cloud gespeichert",
      synced: `In der Cloud gespeichert · ${time}`,
      "local-only": "Nicht gespeichert — GitHub-Token fehlt",
      error: `Cloud-Sync fehlgeschlagen${detail ? " — " + detail : ""}`
    };
    habitSyncStatusEl.dataset.s = map[state] ? state : "idle";
    habitSyncStatusEl.textContent = map[state] || map.idle;
  }

  // Frueher wurde hier pro Tag/Gewohnheit additiv gemergt ("erledigt, sobald lokal ODER
  // Cloud erledigt") - das konnte ein Häkchen nie wieder entfernen: sobald ein Zustand
  // einmal in die Cloud gepusht war, kam er bei jedem Laden auf jedem Geraet automatisch
  // zurueck, auch nach bewusstem Entfernen. Jetzt gewinnt schlicht der neuere Zeitstempel
  // (ganzer Zustand, nicht pro Eintrag) - kein Zombie-Haekchen mehr, dafuer im seltenen
  // Fall zeitgleicher Aenderungen auf zwei Geraeten verliert die aeltere. habitHasContent()
  // + remoteWins() (oben) verhindern zusaetzlich, dass ein leerer/frischer Stand einen
  // bereits befuellten grundlos ersetzt.
  const habitHasContent = (state) => (state?.habits?.length || 0) > 0 || Object.keys(state?.log || {}).length > 0;

  // Laedt den Habit-Stand aus der Cloud. Gibt true zurueck, wenn der Cloud-Stand sicher
  // bekannt ist (auch "Datei existiert noch nicht"), false bei einem Ladefehler - dann darf
  // NICHT geschrieben werden (siehe pushHabitsToCloud), sonst wuerde ein leerer Arbeits-
  // speicher die Cloud ueberschreiben.
  let lastRemoteHabitJson = null; // wie bei sync-data.json: unbekannte Felder der Cloud-Datei beim Speichern behalten
  async function fetchRemoteHabits() {
    try {
      const { json: remote, sha } = await readCloudJson(HABIT_REMOTE_FILE);
      if (sha) habitCloudSha = sha;
      if (remote) {
        lastRemoteHabitJson = remote;
        const remoteUpdatedAt = typeof remote.updatedAt === "number" ? remote.updatedAt : 0;
        if (remoteWins(remoteUpdatedAt, habitState.updatedAt, habitHasContent(remote), habitHasContent(habitState))) {
          habitState = { habits: normalizeHabits(remote.habits), log: remote.log || {}, updatedAt: remoteUpdatedAt };
          dataStore.setItem(HABIT_STORAGE_KEY, JSON.stringify(habitState));
          renderHabits();
        }
      }
      cloudLoaded.habits = true;
      return true;
    } catch (err) {
      lastPushError.habits = { message: `Laden fehlgeschlagen: ${err.message}` };
      return false;
    }
  }

  // config optional: wird vom Sync-Button-Klick mitgegeben (ein Prompt statt zwei),
  // sonst holt sich die Funktion die Zugangsdaten selbst.
  // Gibt true/false zurueck (nicht nur Statustext), damit scheduleAutoSync() den
  // uebergeordneten Auto-Sync-Indikator in der Topbar ehrlich halten kann - die Funktion
  // faengt ihre Fehler intern ab (siehe setHabitSyncStatus-Aufrufe) und wuerde sonst nie
  // reject()en, wodurch ein await/.catch() aussen den Fehlschlag nie mitbekommen wuerde.
  async function pushHabitsToCloud(config) {
    config = config || getGithubConfig();
    if (!config) {
      setHabitSyncStatus("local-only");
      return false;
    }
    lastPushError.habits = null;
    const apiUrl = `https://api.github.com/repos/${config.dataOwner || config.owner}/${config.dataRepo || config.repo}/contents/${HABIT_REMOTE_FILE}`;
    const headers = { Authorization: `Bearer ${config.token}`, Accept: "application/vnd.github+json" };
    const rejectToken = async (res) => {
      // 403 ist auch die Antwort auf die Schreibbremse - dann den Token behalten und nur warten lassen
      const limited = await isGithubRateLimit(res);
      const msg = limited ? RATE_LIMIT_MSG : "Token ungültig oder ohne 'Contents'-Berechtigung (entfernt, beim nächsten Mal neu eingeben)";
      if (!limited) localStorage.removeItem("dashboard-gh-token");
      lastPushError.habits = { message: msg };
      setHabitSyncStatus("error", msg);
      return false;
    };
    try {
      // Ohne bekannten Cloud-Stand nie schreiben: der Arbeitsspeicher kann noch leer/default
      // sein, ein Push wuerde dann echte Daten in der Cloud ueberschreiben.
      if (!cloudLoaded.habits && !(await fetchRemoteHabits())) {
        setHabitSyncStatus("error", lastPushError.habits?.message);
        return false;
      }
      // Immer frisch abrufen (nicht nur beim allerersten Push cachen) und, falls die Cloud
      // inzwischen einen ECHT neueren UND inhaltlich mindestens gleichwertigen Stand hat
      // (anderes, fast zeitgleich synchronisierendes Geraet), diesen zuerst uebernehmen.
      // Sonst kann ein Push blind einen neueren Cloud-Stand mit einem aelteren lokalen
      // ueberschreiben — beobachtet bei mehreren Sync-Klicks kurz hintereinander.
      const getRes = await fetch(apiUrl, { headers, cache: "no-store" });
      if (getRes.status === 401 || getRes.status === 403) return rejectToken(getRes);
      if (!getRes.ok && getRes.status !== 404) {
        lastPushError.habits = { message: `Status ${getRes.status} beim Lesen` };
        setHabitSyncStatus("error", lastPushError.habits.message);
        return false;
      }
      let remoteText = null;
      if (getRes.ok) {
        const meta = await getRes.json();
        habitCloudSha = meta.sha;
        try {
          remoteText = decodeGithubBase64(meta.content);
        } catch (e) {
          remoteText = null;
        }
        try {
          const remote = JSON.parse(decodeGithubBase64(meta.content));
          const remoteUpdatedAt = typeof remote.updatedAt === "number" ? remote.updatedAt : 0;
          if (remoteWins(remoteUpdatedAt, habitState.updatedAt, habitHasContent(remote), habitHasContent(habitState))) {
            habitState = { habits: normalizeHabits(remote.habits), log: remote.log || {}, updatedAt: remoteUpdatedAt };
            dataStore.setItem(HABIT_STORAGE_KEY, JSON.stringify(habitState));
            renderHabits();
          }
        } catch (e) {
          /* Datei leer/kein valides JSON — mit dem aktuellen Stand weitermachen */
        }
      } else {
        habitCloudSha = null; // Datei existiert noch nicht: wird beim Schreiben neu angelegt
      }
      // -1 ist nur ein interner Marker fuer "noch nie lokal gespeichert" (siehe loadHabitState())
      // und wuerde extern nur verwirren - beim Export auf 0 normalisieren.
      const exportState = { ...(lastRemoteHabitJson || {}), ...habitState, updatedAt: Math.max(0, habitState.updatedAt) };
      const exportText = JSON.stringify(exportState, null, 2);
      // Steht dort schon genau dieser Inhalt, gibt es nichts zu speichern (sonst entstuende ein leerer Commit samt neuer Pages-Veroeffentlichung)
      if (remoteText !== null && remoteText === exportText) {
        setHabitSyncStatus("synced");
        return true;
      }
      const content = btoa(unescape(encodeURIComponent(exportText)));
      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Habit-Tracker Update", content, ...(habitCloudSha ? { sha: habitCloudSha } : {}) })
      });
      markWrite();
      if (putRes.ok) {
        habitCloudSha = (await putRes.json()).content?.sha || habitCloudSha;
        setHabitSyncStatus("synced");
        return true;
      } else if (putRes.status === 401 || putRes.status === 403) {
        return rejectToken(putRes);
      } else if (putRes.status === 409) {
        habitCloudSha = null; // jemand anders hat parallel geschrieben — sha neu holen beim nächsten Versuch
        lastPushError.habits = { message: "Konflikt, bitte erneut versuchen", conflict: true };
        setHabitSyncStatus("error", lastPushError.habits.message);
        return false;
      } else {
        const msg = putRes.status === 404 ? "Kein Zugriff aufs Repo (404) — Token prüfen: richtiges Repo ausgewählt?" : `Status ${putRes.status}`;
        lastPushError.habits = { message: msg };
        setHabitSyncStatus("error", msg);
        return false;
      }
    } catch (err) {
      lastPushError.habits = { message: err.message };
      setHabitSyncStatus("error", err.message);
      return false;
    }
  }

  const saveHabitState = () => {
    habitState.updatedAt = Date.now();
    dataStore.setItem(HABIT_STORAGE_KEY, JSON.stringify(habitState));
    scheduleAutoSync("habits");
  };

  let habitState = loadHabitState();
  let habitView = "week";
  let habitWeekOffset = 0; // 0 = diese Woche, -1 = letzte Woche ...
  // Immer der 1. des Monats: setMonth() am 29. bis 31. springt sonst in den uebernaechsten Monat (31. Oktober minus ein Monat waere der 1. Oktober)
  let habitMonthRef = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let habitYearRef = new Date().getFullYear();

  const habitNewInput = document.getElementById("habitNewInput");
  const habitAddBtn = document.getElementById("habitAddBtn");
  // Handy: "+" im Kopf klappt das Eingabefeld auf, der Stift zeigt die Loeschkreuze (am PC bleibt alles sichtbar wie bisher, siehe styles.css)
  const habitsSec = document.getElementById("habits");
  const habitAddToggle = document.getElementById("habitAddToggle");
  const habitEditToggle = document.getElementById("habitEditToggle");
  function setHabitAdding(on) { habitsSec.classList.toggle("habit-adding", on); if (habitAddToggle) habitAddToggle.setAttribute("aria-expanded", String(on)); if (on) habitNewInput.focus(); }
  if (habitAddToggle) habitAddToggle.addEventListener("click", () => setHabitAdding(!habitsSec.classList.contains("habit-adding")));
  if (habitEditToggle) habitEditToggle.addEventListener("click", () => { const on = habitsSec.classList.toggle("habit-editing"); habitEditToggle.setAttribute("aria-pressed", String(on)); });
  const habitViews = {
    week: document.getElementById("habitViewWeek"),
    month: document.getElementById("habitViewMonth"),
    year: document.getElementById("habitViewYear")
  };

  // Das Training hakt am Ende einer Einheit das Habit "Gym" ab: nur einschalten, nie ausschalten. true = jetzt abgehakt, false = war schon abgehakt,
  // null = es gibt dieses Habit nicht.
  function setHabitDone(habitId, key) {
    if (!habitState.habits.some((h) => h.id === habitId)) return null;
    if (habitState.log[key] && habitState.log[key][habitId]) return false;
    toggleHabitDay(habitId, key);
    return true;
  }

  // Gesundheits-Gewohnheiten: health.js meldet die Tage, an denen das Ziel erreicht war (Schlaf: Aufwachtag mit Score ab 90, Schritte: ab 10.000).
  // Jede Gewohnheit wird einmal angelegt; wer sie loescht, bekommt sie nicht wieder. Jeder Tag wird nur einmal automatisch abgehakt, ein von Hand
  // entfernter Haken bleibt also weg.
  const HEALTH_HABITS = [
    { meta: "sleepHabit", id: "schlafscore", label: "Schlafscore ab 90", match: /schlaf.?score/i, days: "goodNights" },
    { meta: "stepsHabit", id: "schritte", label: "10k Steps", match: /schritte|\bsteps\b/i, days: "goodSteps", oldLabel: /^\s*5\s?k steps\s*$/i }
  ];
  let healthHabitsBusy = false;
  async function checkHealthHabits() {
    if (healthHabitsBusy || document.body.dataset.cloud !== "ready") return;
    const meta = (h) => habitState[h.meta] || lastRemoteHabitJson?.[h.meta] || null;
    const doneDays = (h) => new Set([...(habitState[h.meta]?.done || []), ...(lastRemoteHabitJson?.[h.meta]?.done || [])]);
    const pending = (h) => { const done = doneDays(h); return (window.DashboardHealth?.[h.days] || []).filter((k) => !done.has(k)); };
    // Die fruehere Gewohnheit "5k Steps" bekommt mit dem neuen Ziel den neuen Namen (Verlauf und Kennung bleiben)
    const outdated = (h) => !!h.oldLabel && habitState.habits.some((x) => x.id === meta(h)?.id && h.oldLabel.test(x.label));
    const open = () => HEALTH_HABITS.filter((h) => !meta(h) || pending(h).length || outdated(h));
    if (!open().length) return;
    healthHabitsBusy = true;
    try {
      // Erst den neuesten Stand holen, sonst ueberschriebe der automatische Haken Aenderungen vom anderen Geraet
      if (!(await fetchRemoteHabits())) return;
      const todo = open();
      if (!todo.length) return;
      todo.forEach((h) => {
        const isNew = !meta(h);
        const days = pending(h);
        const own = habitState.habits.find((x) => x.id === meta(h)?.id) || habitState.habits.find((x) => h.match.test(x.label));
        const id = own?.id || meta(h)?.id || h.id;
        if (own && h.oldLabel && h.oldLabel.test(own.label)) own.label = h.label;
        if (isNew && !own) habitState.habits.push({ id, label: h.label, targetPerWeek: 7, color: leastUsedHabitColor(habitState.habits) });
        habitState[h.meta] = { id, done: [...new Set([...doneDays(h), ...days])].sort().slice(-400) };
        days.forEach((key) => setHabitDone(id, key));
      });
      saveHabitState();
      renderHabits();
    } finally {
      healthHabitsBusy = false;
    }
  }
  document.addEventListener("cloud-ready", checkHealthHabits);
  document.addEventListener("health-habits", checkHealthHabits);

  function toggleHabitDay(habitId, key) {
    habitState.log[key] = habitState.log[key] || {};
    const turningOn = !habitState.log[key][habitId];
    habitState.log[key][habitId] = turningOn;
    if (!habitState.log[key][habitId]) delete habitState.log[key][habitId];
    saveHabitState();
    renderHabits();
    if (turningOn && !prefersReducedMotion()) {
      // renderHabits() baut die Zellen komplett neu auf (synchron per innerHTML, also sofort
      // im DOM) - die "done"-Klasse selbst darf den Ripple deshalb NICHT ausloesen (sonst
      // wuerden bei jedem Klick irgendwo ALLE bereits abgehakten Zellen erneut den Ripple
      // abspielen). Stattdessen nur die eine, gerade umgeschaltete Zelle kurz markieren.
      document.querySelectorAll(`.habit-daycell[data-habit="${habitId}"][data-date="${key}"]`).forEach((cell) => {
        cell.classList.add("just-toggled");
        cell.addEventListener("animationend", () => cell.classList.remove("just-toggled"), { once: true });
      });
    }
    // Level-System: Habit = 6 XP (fuer heute und gestern, pro Habit und Tag einmal), alle Habits des Tages erledigt = 10 Bonus.
    // Gestern zaehlt mit, damit man den Haken auch am Morgen danach noch nachholen kann; aeltere Tage geben nichts (sonst liesse sich der ganze Verlauf nachtraeglich abhaken).
    if (turningOn && xpBoard && (key === todayKey() || key === yesterdayKey())) {
      const anchor = [...document.querySelectorAll(`.habit-daycell[data-habit="${habitId}"][data-date="${key}"]`)].find((c) => c.offsetParent) || null;
      const items = [[`habit:${habitId}@${key}`, 6]];
      const log = habitState.log[key] || {};
      if (habitState.habits.length && habitState.habits.every((h) => log[h.id])) items.push([`habitbonus@${key}`, 10]);
      // Wochenbonus: erreicht dieses Habit sein Wochenziel (Montag bis Sonntag), gibt es 15 XP, pro Habit und Woche einmal
      const hb = habitState.habits.find((h) => h.id === habitId);
      if (hb) {
        const d0 = new Date(key + "T12:00:00"), mon = new Date(d0.getTime() - ((d0.getDay() + 6) % 7) * 86400000);
        let n = 0;
        for (let i = 0; i < 7; i++) if (habitState.log[dateKey(new Date(mon.getTime() + i * 86400000))]?.[habitId]) n++;
        if (n >= (hb.targetPerWeek || 7)) items.push([`habitweek:${habitId}@${dateKey(mon)}`, 15]);
      }
      xpBoard.awardMany(items, anchor);
    }
  }

  function removeHabit(habitId) {
    habitState.habits = habitState.habits.filter((h) => h.id !== habitId);
    Object.values(habitState.log).forEach((day) => delete day[habitId]);
    saveHabitState();
    renderHabits();
  }

  // Ein versehentlicher Tipp auf das Kreuz loescht sonst die Gewohnheit samt allen Haken (und das landet gleich in der Cloud): erst nachfragen
  async function confirmRemoveHabit(habitId) {
    const habit = habitState.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const ok = await askForm({ title: "Gewohnheit löschen?", sub: `„${habit.label}“ und alle Haken dazu gehen verloren.`, fields: [], okText: "Löschen" });
    if (ok) removeHabit(habitId);
  }

  function addHabit() {
    const label = habitNewInput.value.trim();
    if (!label) return;
    habitState.habits.push({ id: newId(), label, targetPerWeek: 7, color: leastUsedHabitColor(habitState.habits) });
    saveHabitState();
    habitNewInput.value = "";
    setHabitAdding(false);
    renderHabits();
  }

  async function editHabitTarget(habitId) {
    const habit = habitState.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const values = await askForm({
      title: "Wochenziel",
      sub: `Wie oft pro Woche soll „${habit.label}“ erfüllt sein, damit die Woche zählt?`,
      fields: [{ label: "Tage pro Woche (1 bis 7)", type: "number", min: 1, max: 7, value: habit.targetPerWeek }]
    });
    if (!values) return;
    const n = parseInt(String(values[0]).trim(), 10);
    if (!Number.isInteger(n) || n < 1 || n > 7) {
      toast("Das Wochenziel muss zwischen 1 und 7 liegen.", "warn");
      return;
    }
    habit.targetPerWeek = n;
    saveHabitState();
    renderHabits();
  }
  habitAddBtn.addEventListener("click", addHabit);
  habitNewInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addHabit();
    if (e.key === "Escape") setHabitAdding(false);
  });

  document.querySelectorAll("#habitViewToggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      habitView = btn.dataset.view;
      document.querySelectorAll("#habitViewToggle button").forEach((b) => b.classList.toggle("active", b === btn));
      Object.entries(habitViews).forEach(([key, el]) => (el.hidden = key !== habitView));
      renderHabits();
    });
  });

  // Langes Datum fuer die Vorlesehilfe, je Tag nur einmal berechnet (die Jahresansicht hat hunderte Zellen je Gewohnheit)
  const dayLabelCache = new Map();
  const dayLabel = (key) => {
    let l = dayLabelCache.get(key);
    if (!l) {
      l = new Date(key + "T12:00:00").toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      dayLabelCache.set(key, l);
    }
    return l;
  };
  // Die sieben Tage (Montag bis Sonntag) der Woche, in der ein Tag liegt. Mit 12 Uhr gerechnet, damit die Zeitumstellung nichts verschiebt.
  function weekKeysOf(key) {
    const d0 = new Date(key + "T12:00:00"), mon = d0.getTime() - ((d0.getDay() + 6) % 7) * 86400000;
    return Array.from({ length: 7 }, (_, i) => dateKey(new Date(mon + i * 86400000)));
  }
  // Wochenziel erreicht (so viele selbst abgehakte Tage wie das Ziel): alle uebrigen Tage dieser Woche gelten als "automatisch erreicht".
  // Das wird nur berechnet und angezeigt (heller), nichts davon wird gespeichert und es gibt dafuer keine XP; nimmt man einen Haken wieder weg und
  // das Ziel ist nicht mehr erreicht, verschwinden die automatischen Felder von selbst. cache: je Anzeige ein Map, damit eine Woche nur einmal gezaehlt wird.
  function isAutoDone(habit, key, cache) {
    if (habitState.log[key]?.[habit.id]) return false;
    const keys = weekKeysOf(key), ck = `${habit.id}@${keys[0]}`;
    let reached = cache && cache.get(ck);
    if (reached === undefined) {
      reached = keys.filter((k) => habitState.log[k]?.[habit.id]).length >= (habit.targetPerWeek || 7);
      if (cache) cache.set(ck, reached);
    }
    return reached;
  }
  function daycellHtml({ habitId, key, done, auto, today, extraClass, colorIdx, label }) {
    const color = HABIT_COLORS[(Number.isInteger(colorIdx) ? colorIdx : 0) % HABIT_COLORS.length];
    const classes = ["habit-daycell", extraClass || "", done ? "done" : "", auto ? "auto" : "", today ? "today" : ""].filter(Boolean).join(" ");
    return `<button type="button" class="${classes}" style="--habit-color:${color}" data-habit="${habitId}" data-date="${key}" aria-pressed="${done}" aria-label="${escapeHtml(label || "")}, ${dayLabel(key)}${auto ? ", automatisch erreicht (Wochenziel)" : ""}"></button>`;
  }

  function wireDaycellClicks(container) {
    container.querySelectorAll(".habit-daycell[data-habit]").forEach((cell) => {
      cell.addEventListener("click", () => toggleHabitDay(cell.dataset.habit, cell.dataset.date));
    });
  }

  function renderHabitEmptyOr(container, bodyHtml) {
    container.innerHTML = habitState.habits.length ? bodyHtml : `<p class="habit-empty">Noch keine Gewohnheiten — oben hinzufügen.</p>`;
  }

  // Serie in Wochen: wie viele Wochen (Montag bis Sonntag) hintereinander das Wochenziel erreicht wurde, gezaehlt nur an selbst
  // abgehakten Tagen. Die laufende Woche zaehlt, sobald das Ziel erreicht ist; vorher bricht sie die Serie nicht (bis Sonntag ist
  // noch Zeit). Massstab ist immer das aktuelle Wochenziel, auch fuer aeltere Wochen (fruehere Ziele werden nicht gespeichert).
  function computeStreak(habit) {
    const target = habit.targetPerWeek || 7;
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    const reached = () => weekKeysOf(dateKey(cursor)).filter((k) => habitState.log[k]?.[habit.id]).length >= target;
    let streak = reached() ? 1 : 0;
    cursor.setDate(cursor.getDate() - 7);
    while (reached()) {
      streak++;
      cursor.setDate(cursor.getDate() - 7);
    }
    return streak;
  }

  // Kleines Arcade-Badge (Flammen-Sprite + Zahl der Wochen), ab der ersten erfuellten Woche.
  function streakBadgeHtml(habit) {
    const streak = computeStreak(habit);
    if (!streak) return "";
    return `<span class="streak-badge" title="${streak} ${streak === 1 ? "Woche" : "Wochen"} in Folge das Wochenziel erreicht">${pxSpr("flame", 14)}<span class="n">${streak}</span></span>`;
  }

  function renderHabitWeek() {
    const weekStart = mondayOf(new Date());
    weekStart.setDate(weekStart.getDate() + habitWeekOffset * 7);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
    const todayK = dateKey(new Date());
    const autoCache = new Map();

    const headerCells = days
      .map((d) => `<div class="habit-daycell habit-dayhead">${d.toLocaleDateString("de-DE", { weekday: "short" })}<br>${d.getDate()}.</div>`)
      .join("");

    // Wochen zurueckblaettern: noetig, um am Montag den Sonntag davor noch abzuhaken (gestern gibt noch XP)
    const fmtShort = (d) => d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
    const weekLabel = habitWeekOffset === 0 ? "Diese Woche" : habitWeekOffset === -1 ? "Letzte Woche" : `${fmtShort(days[0])} – ${fmtShort(days[6])}`;
    const nav = `<div class="habit-week-nav">
      <button type="button" id="habitWeekPrev" aria-label="Vorherige Woche">‹</button>
      <span>${weekLabel}</span>
      <button type="button" id="habitWeekNext" aria-label="Nächste Woche"${habitWeekOffset >= 0 ? " disabled" : ""}>›</button>
    </div>`;

    const rows = habitState.habits
      .map((h) => {
        const cells = days
          .map((d) => {
            const key = dateKey(d);
            const done = !!habitState.log[key]?.[h.id];
            return daycellHtml({ habitId: h.id, key, done, auto: !done && isAutoDone(h, key, autoCache), today: key === todayK, colorIdx: h.color, label: h.label });
          })
          .join("");
        const doneCount = days.filter((d) => habitState.log[dateKey(d)]?.[h.id]).length;
        const target = h.targetPerWeek;
        const weekDone = doneCount >= target;
        return `<div class="habit-row">
          <div class="habit-label"><i class="habit-dot" style="--habit-color:${habitColorOf(h)}"></i><span class="habit-name" title="${escapeHtml(h.label)}">${escapeHtml(h.label)}</span>${streakBadgeHtml(h)}<button type="button" class="habit-count${weekDone ? " done" : ""}" data-target="${h.id}" title="Wochenziel aendern">${weekDone ? "✓ " : ""}${doneCount}/${target}</button></div>
          <div class="habit-days">${cells}</div>
          <button type="button" class="habit-remove" data-remove="${h.id}" aria-label="Entfernen">×</button>
        </div>`;
      })
      .join("");

    renderHabitEmptyOr(
      habitViews.week,
      `${nav}<div class="habit-row habit-header-row"><div class="habit-label"></div><div class="habit-days">${headerCells}</div><span></span></div>${rows}`
    );

    habitViews.week.querySelector("#habitWeekPrev")?.addEventListener("click", () => {
      habitWeekOffset -= 1;
      renderHabits();
    });
    habitViews.week.querySelector("#habitWeekNext")?.addEventListener("click", () => {
      if (habitWeekOffset < 0) habitWeekOffset += 1;
      renderHabits();
    });
    wireDaycellClicks(habitViews.week);
    habitViews.week.querySelectorAll(".habit-remove").forEach((btn) => {
      btn.addEventListener("click", () => confirmRemoveHabit(btn.dataset.remove));
    });
    habitViews.week.querySelectorAll(".habit-count[data-target]").forEach((btn) => {
      btn.addEventListener("click", () => editHabitTarget(btn.dataset.target));
    });
  }

  function renderHabitMonth() {
    const year = habitMonthRef.getFullYear();
    const month = habitMonthRef.getMonth();
    const monthLabel = habitMonthRef.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1);
    const leadingBlanks = (firstDay.getDay() || 7) - 1;
    const todayK = dateKey(new Date());
    const autoCache = new Map();

    const nav = `<div class="habit-month-nav">
      <button type="button" id="habitMonthPrev">‹</button>
      <span>${monthLabel}</span>
      <button type="button" id="habitMonthNext">›</button>
    </div>`;

    const rows = habitState.habits
      .map((h) => {
        const blanks = Array.from({ length: leadingBlanks }, () => `<span class="habit-daycell blank"></span>`).join("");
        const cells = Array.from({ length: daysInMonth }, (_, i) => {
          const d = new Date(year, month, i + 1);
          const key = dateKey(d);
          const done = !!habitState.log[key]?.[h.id];
          return daycellHtml({ habitId: h.id, key, done, auto: !done && isAutoDone(h, key, autoCache), today: key === todayK, colorIdx: h.color, label: h.label });
        }).join("");
        return `<div class="habit-month-row">
          <div class="habit-month-title"><i class="habit-dot" style="--habit-color:${habitColorOf(h)}"></i>${escapeHtml(h.label)}${streakBadgeHtml(h)}</div>
          <div class="habit-month-grid">${blanks}${cells}</div>
        </div>`;
      })
      .join("");

    renderHabitEmptyOr(habitViews.month, `${nav}${rows}`);

    const monthEl = habitViews.month;
    monthEl.querySelector("#habitMonthPrev")?.addEventListener("click", () => {
      habitMonthRef = new Date(habitMonthRef.getFullYear(), habitMonthRef.getMonth() - 1, 1);
      renderHabits();
    });
    monthEl.querySelector("#habitMonthNext")?.addEventListener("click", () => {
      habitMonthRef = new Date(habitMonthRef.getFullYear(), habitMonthRef.getMonth() + 1, 1);
      renderHabits();
    });
    wireDaycellClicks(monthEl);
  }

  function buildYearWeeks(year) {
    const start = mondayOf(new Date(year, 0, 1));
    const end = new Date(year, 11, 31);
    const weeks = [];
    let cur = new Date(start);
    while (cur <= end) {
      const week = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(cur);
        d.setDate(d.getDate() + i);
        return d.getFullYear() === year ? d : null;
      });
      weeks.push(week);
      cur.setDate(cur.getDate() + 7);
    }
    return weeks;
  }

  function renderHabitYear() {
    const weeks = buildYearWeeks(habitYearRef);
    const todayK = dateKey(new Date());
    const autoCache = new Map();

    const nav = `<div class="habit-year-nav">
      <button type="button" id="habitYearPrev">‹</button>
      <span>${habitYearRef}</span>
      <button type="button" id="habitYearNext">›</button>
    </div>`;

    let lastMonth = -1;
    const monthLabels = weeks
      .map((week) => {
        const firstReal = week.find(Boolean);
        const m = firstReal ? firstReal.getMonth() : lastMonth;
        const label = firstReal && m !== lastMonth ? firstReal.toLocaleDateString("de-DE", { month: "short" }) : "";
        lastMonth = m;
        return `<span>${label}</span>`;
      })
      .join("");

    const rows = habitState.habits
      .map((h) => {
        const cells = weeks
          .map((week) =>
            week
              .map((d) => {
                if (!d) return `<span class="habit-daycell blank"></span>`;
                const key = dateKey(d);
                const done = !!habitState.log[key]?.[h.id];
                return daycellHtml({ habitId: h.id, key, done, auto: !done && isAutoDone(h, key, autoCache), today: key === todayK, colorIdx: h.color, label: h.label });
              })
              .join("")
          )
          .join("");
        return `<div class="habit-year-row">
          <div class="habit-year-title"><i class="habit-dot" style="--habit-color:${habitColorOf(h)}"></i>${escapeHtml(h.label)}${streakBadgeHtml(h)}</div>
          <div class="habit-year-scroll">
            <div class="habit-year-months">${monthLabels}</div>
            <div class="habit-year-grid">${cells}</div>
          </div>
        </div>`;
      })
      .join("");

    renderHabitEmptyOr(habitViews.year, `${nav}${rows}`);

    const yearEl = habitViews.year;
    yearEl.querySelector("#habitYearPrev")?.addEventListener("click", () => {
      habitYearRef -= 1;
      renderHabits();
    });
    yearEl.querySelector("#habitYearNext")?.addEventListener("click", () => {
      habitYearRef += 1;
      renderHabits();
    });
    wireDaycellClicks(yearEl);
  }

  function renderHabits() {
    if (habitView === "week") renderHabitWeek();
    else if (habitView === "month") renderHabitMonth();
    else renderHabitYear();
    refreshLiveGoalCards(); // Ziele, die aus den Haken zaehlen (z.B. Gym-Besuche)
  }

  renderHabits();
  setHabitSyncStatus(localStorage.getItem("dashboard-gh-token") ? "idle" : "local-only");
  // Das Laden aus der Cloud startet gesammelt in loadAllFromCloud() weiter unten.

  // ---------- Cloud-Sync: Video-Ideen / Studium-Termin / Tages-To-Do / Aufgaben ----------
  // Gleiches Prinzip wie beim Habit-Tracker weiter oben (GitHub Contents API, Zeitstempel-
  // basiertes "neuerer Stand gewinnt komplett" statt additivem Merge), nur in einer eigenen
  // Datei gebuendelt, da es vier kleine, unabhaengige Felder statt eines einzelnen Zustands
  // sind. Lesen beim Laden geht ohne Token (oeffentliche Datei ueber GitHub Pages), Schreiben
  // laeuft am selben "Sync"-Klick mit wie Habit-Tracker und Business-Daten.
  const SYNC_DATA_REMOTE_FILE = "sync-data.json";
  let syncDataCloudSha = null;
  // Letzter gelesener Cloud-Stand: Bereiche darin, die dieser Code nicht kennt (z.B. von einer neueren Version), werden beim
  // Speichern mitgeschrieben statt geloescht. So kann ein Geraet mit aelterem Code neuere Bereiche nicht mehr wegwischen.
  let lastRemoteSyncJson = null;

  // Gibt true/false zurueck (nicht nur console.warn), damit scheduleAutoSync() den
  // uebergeordneten Auto-Sync-Indikator in der Topbar ehrlich halten kann.
  async function pushSyncDataToCloud(config) {
    config = config || getGithubConfig();
    if (!config) {
      lastPushError.syncdata = { message: "GitHub-Token fehlt" };
      return false;
    }
    lastPushError.syncdata = null;
    // Vor dem Push erst den aktuellen Cloud-Stand ziehen (mit denselben Sicherheitsregeln
    // wie beim Laden, siehe applyRemote* unten): falls ein anderes Geraet zwischenzeitlich
    // einen echt neueren UND inhaltlich nicht-leeren Stand gepusht hat, den zuerst
    // uebernehmen. Sonst kann ein Push blind einen neueren Cloud-Stand ueberschreiben.
    // Gelingt das Lesen nicht, wird NICHT geschrieben (ohne bekannten Cloud-Stand koennte ein
    // noch leerer Arbeitsspeicher echte Daten ueberschreiben). Der gelesene sha stammt aus
    // demselben Abruf wie der Inhalt - so bekommt ein zwischenzeitlicher fremder Schreibzugriff
    // einen echten 409-Konflikt statt still ueberschrieben zu werden.
    if (!(await fetchRemoteSyncData())) return false;
    // -1 ist nur ein interner Marker fuer "noch nie lokal gespeichert" (siehe load*State()-
    // Funktionen) und wuerde extern nur verwirren - beim Export auf 0 normalisieren.
    const clampedAt = (v) => Math.max(0, v);
    const ideas = {};
    Object.keys(ideaWidgets).forEach((key) => {
      const state = loadIdeaState(key);
      ideas[key] = { nextId: state.nextId, items: state.items, updatedAt: clampedAt(state.updatedAt) };
    });
    const studium = loadStudiumDeadline();
    const studiumDeadline = { label: studium.label, date: studium.date, updatedAt: clampedAt(studium.updatedAt) };
    const todosState = loadTodosState();
    const payload = {
      ideas,
      studiumDeadline,
      todos: { date: todayKey(), items: todosState.items, updatedAt: clampedAt(todosState.updatedAt) },
      tasks: taskBoard.payload(),
      shopping: shoppingBoard ? shoppingBoard.payload() : remoteShoppingRaw,
      timetracker: timeTrackerBoard ? timeTrackerBoard.payload() : remoteTimeTrackerRaw,
      inbox: inboxBoard ? inboxBoard.payload() : remoteInboxRaw,
      fold: foldBoard ? foldBoard.payload() : remoteFoldRaw,
      xp: xpBoard ? xpBoard.payload() : remoteXpRaw,
      msgSeen: msgSeenBoard ? msgSeenBoard.payload() : remoteMsgSeenRaw,
      discSeen: discSeenBoard ? discSeenBoard.payload() : remoteDiscSeenRaw,
      afterUpload: afterUploadBoard ? afterUploadBoard.payload() : remoteAfterUploadRaw,
      community: communityBoard ? communityBoard.payload() : remoteCommunityRaw,
      communityBw: communityBwBoard ? communityBwBoard.payload() : remoteCommunityBwRaw,
      coop: coopBoard ? coopBoard.payload() : remoteCoopRaw,
      uploadPlan: ukBoard ? ukBoard.payload() : remoteUkRaw,
      room: roomBoard ? roomBoard.payload() : remoteRoomRaw
    };
    if (legacyRemoteClear) payload.remoteTasks = { items: [], updatedAt: legacyRemoteClear };
    if (payload.room == null) delete payload.room;
    if (payload.afterUpload == null) delete payload.afterUpload;
    if (payload.community == null) delete payload.community;
    if (payload.communityBw == null) delete payload.communityBw;
    if (payload.coop == null) delete payload.coop;
    if (payload.uploadPlan == null) delete payload.uploadPlan;
    if (payload.msgSeen == null) delete payload.msgSeen;
    if (payload.discSeen == null) delete payload.discSeen;
    if (payload.xp == null) delete payload.xp;
    if (payload.inbox == null) delete payload.inbox;
    if (payload.fold == null) delete payload.fold;
    if (payload.shopping == null) delete payload.shopping;
    if (payload.timetracker == null) delete payload.timetracker;
    if (lastRemoteSyncJson) Object.keys(lastRemoteSyncJson).forEach((k) => { if (!(k in payload)) payload[k] = lastRemoteSyncJson[k]; });
    const apiUrl = `https://api.github.com/repos/${config.dataOwner || config.owner}/${config.dataRepo || config.repo}/contents/${SYNC_DATA_REMOTE_FILE}`;
    const headers = { Authorization: `Bearer ${config.token}`, Accept: "application/vnd.github+json" };
    const fail = (msg, extra) => {
      lastPushError.syncdata = { message: msg, ...extra };
      console.warn(`Cloud-Sync (Video-Ideen/Studium/To-Do/Aufgaben) fehlgeschlagen: ${msg}`);
      return false;
    };
    try {
      const payloadText = JSON.stringify(payload, null, 2);
      // Ist der gelesene Cloud-Stand schon identisch, nichts schreiben (kein leerer Commit, kein Konfliktrisiko)
      if (lastRemoteSyncJson && JSON.stringify(lastRemoteSyncJson, null, 2) === payloadText) return true;
      const content = btoa(unescape(encodeURIComponent(payloadText)));
      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Sync-Daten Update", content, ...(syncDataCloudSha ? { sha: syncDataCloudSha } : {}) })
      });
      markWrite();
      if (putRes.ok) {
        syncDataCloudSha = (await putRes.json()).content?.sha || syncDataCloudSha;
        // Die alte Remote-Liste ist jetzt in der Cloud geleert: als bekannten Stand merken, damit sie nicht aus dem Gedaechtnis zurueckkommt
        if (legacyRemoteClear) {
          if (lastRemoteSyncJson) lastRemoteSyncJson.remoteTasks = payload.remoteTasks;
          legacyRemoteClear = null;
        }
        return true;
      }
      if (putRes.status === 401 || putRes.status === 403) {
        // 403 ist auch die Antwort auf die Schreibbremse - dann den Token behalten und nur warten lassen
        if (await isGithubRateLimit(putRes)) return fail(RATE_LIMIT_MSG);
        localStorage.removeItem("dashboard-gh-token");
        return fail("Token ungültig oder ohne 'Contents'-Berechtigung (entfernt, beim nächsten Mal neu eingeben)");
      }
      if (putRes.status === 409) {
        syncDataCloudSha = null; // jemand anders hat parallel geschrieben — beim naechsten Versuch frisch lesen
        return fail("Konflikt, bitte erneut versuchen", { conflict: true });
      }
      if (putRes.status === 404) return fail("Kein Zugriff aufs Repo (404) — Token prüfen: richtiges Repo ausgewählt?");
      return fail(`Status ${putRes.status}`);
    } catch (err) {
      return fail(err.message);
    }
  }

  function applyRemoteIdeas(remoteIdeas) {
    if (!remoteIdeas) return;
    Object.entries(remoteIdeas).forEach(([key, remoteIdea]) => {
      if (!ideaWidgets[key]) return;
      const local = loadIdeaState(key);
      const remoteUpdatedAt = typeof remoteIdea?.updatedAt === "number" ? remoteIdea.updatedAt : 0;
      // Altformat-Kompatibilitaet: sowohl die Zwischenversion (items[], Position 0 = naechste
      // Idee, kein nextId) als auch die urspruengliche Einzelidee ({text, updatedAt}) koennen
      // in einer noch nicht neu gepushten Cloud-Datei stecken.
      let remoteItems;
      let remoteNextId;
      if (Array.isArray(remoteIdea?.items)) {
        remoteItems = remoteIdea.items;
        remoteNextId = "nextId" in remoteIdea ? remoteIdea.nextId : remoteItems[0]?.id ?? null;
      } else if (typeof remoteIdea?.text === "string" && remoteIdea.text.trim()) {
        const item = { id: newId(), text: remoteIdea.text };
        remoteItems = [item];
        remoteNextId = item.id;
      } else {
        remoteItems = [];
        remoteNextId = null;
      }
      if (remoteWins(remoteUpdatedAt, local.updatedAt, remoteItems.length > 0, local.items.length > 0)) {
        const merged = { nextId: remoteNextId, items: remoteItems, updatedAt: remoteUpdatedAt };
        dataStore.setItem(`dashboard-idea-${key}`, JSON.stringify(merged));
        renderIdeaWidget(key);
      }
    });
  }

  function applyRemoteStudium(remoteStudium) {
    if (!remoteStudium) return;
    const local = loadStudiumDeadline();
    const remoteUpdatedAt = typeof remoteStudium.updatedAt === "number" ? remoteStudium.updatedAt : 0;
    if (remoteWins(remoteUpdatedAt, local.updatedAt, !!remoteStudium.date, !!local.date)) {
      const merged = { label: remoteStudium.label || "", date: remoteStudium.date || "", updatedAt: remoteUpdatedAt };
      dataStore.setItem(STUDIUM_STORAGE_KEY, JSON.stringify(merged));
      refreshStudiumCard();
    }
  }

  const todosHaveContent = (items) => TODO_CATEGORIES.some((c) => (items?.[c.id]?.length || 0) > 0);

  // Der Tages-To-Do-Stand in der Cloud gehoert immer zu EINEM Datum. Ist es ein frueherer Tag,
  // wandern dessen noch offene Punkte (einmalig pro Seitenaufruf, sonst gaebe es Duplikate bei
  // jedem Merge) nach "Aufgaben" - der heutige Tag beginnt leer, und der naechste Push ersetzt
  // den alten Tagesstand in der Cloud. Muss NACH applyRemoteTasks laufen, sonst wuerde der
  // Cloud-Aufgabenstand die gerade uebernommenen Punkte wieder ueberschreiben.
  let staleCloudTodosMigrated = false;
  function applyRemoteTodos(remoteTodos) {
    if (!remoteTodos) return;
    if (remoteTodos.date !== todayKey()) {
      if (remoteTodos.date && remoteTodos.date < todayKey() && !staleCloudTodosMigrated) {
        staleCloudTodosMigrated = true;
        let moved = false;
        TODO_CATEGORIES.forEach((cat) => {
          (remoteTodos.items?.[cat.id] || []).forEach((item) => {
            if (!item.done) {
              taskBoard.items.push({ id: newId(), text: item.text, done: false });
              moved = true;
            }
          });
        });
        if (moved) {
          taskBoard.save();
          taskBoard.render();
        }
      }
      return;
    }
    const localState = loadTodosState();
    const remoteUpdatedAt = typeof remoteTodos.updatedAt === "number" ? remoteTodos.updatedAt : 0;
    if (remoteWins(remoteUpdatedAt, localState.updatedAt, todosHaveContent(remoteTodos.items), todosHaveContent(localState.items))) {
      // Direkt in den Arbeitsspeicher, OHNE saveTodos(): ein aus der Cloud uebernommener Stand
      // behaelt seinen Zeitstempel und soll keinen unnoetigen Rueck-Push ausloesen.
      todos = remoteTodos.items || {};
      dataStore.setItem(TODO_STORAGE_KEY, JSON.stringify({ items: todos, updatedAt: remoteUpdatedAt }));
      renderTodos();
    }
  }

  // Gibt true zurueck, wenn der Cloud-Stand sicher bekannt ist (auch "Datei existiert noch nicht"),
  // false bei einem Ladefehler - dann bleibt cloudLoaded.syncdata false und nichts wird geschrieben.
  async function fetchRemoteSyncData() {
    try {
      const { json: remote, sha } = await readCloudJson(SYNC_DATA_REMOTE_FILE);
      syncDataCloudSha = sha;
      if (remote) {
        lastRemoteSyncJson = remote;
        applyRemoteIdeas(remote.ideas);
        applyRemoteStudium(remote.studiumDeadline);
        taskBoard.applyRemote(remote.tasks);
        // Fruehere Remote Tasks: einmal in die Aufgaben uebernehmen, die alte Cloud-Liste wird beim naechsten Speichern geleert
        if (taskBoard.takeOver(remote.remoteTasks) && !legacyRemoteClear) {
          legacyRemoteClear = Date.now();
          scheduleAutoSync("syncdata");
        }
        remoteShoppingRaw = remote.shopping ?? null;
        if (shoppingBoard) shoppingBoard.applyRemote(remote.shopping);
        remoteTimeTrackerRaw = remote.timetracker ?? null;
        if (timeTrackerBoard) timeTrackerBoard.applyRemote(remote.timetracker);
        remoteInboxRaw = remote.inbox ?? null;
        if (inboxBoard) inboxBoard.applyRemote(remote.inbox);
        remoteFoldRaw = remote.fold ?? null;
        if (foldBoard) foldBoard.applyRemote(remote.fold);
        remoteXpRaw = remote.xp ?? null;
        if (xpBoard) xpBoard.applyRemote(remote.xp);
        remoteMsgSeenRaw = remote.msgSeen ?? null;
        if (msgSeenBoard) msgSeenBoard.applyRemote(remote.msgSeen);
        remoteDiscSeenRaw = remote.discSeen ?? null;
        if (discSeenBoard) discSeenBoard.applyRemote(remote.discSeen);
        remoteAfterUploadRaw = remote.afterUpload ?? null;
        if (afterUploadBoard) afterUploadBoard.applyRemote(remote.afterUpload);
        remoteCommunityRaw = remote.community ?? null;
        if (communityBoard) communityBoard.applyRemote(remote.community);
        remoteCommunityBwRaw = remote.communityBw ?? null;
        if (communityBwBoard) communityBwBoard.applyRemote(remote.communityBw);
        remoteCoopRaw = remote.coop ?? null;
        if (coopBoard) coopBoard.applyRemote(remote.coop);
        remoteUkRaw = remote.uploadPlan ?? null;
        if (ukBoard) ukBoard.applyRemote(remote.uploadPlan);
        remoteRoomRaw = remote.room ?? null;
        if (roomBoard) roomBoard.applyRemote(remote.room);
        applyRemoteTodos(remote.todos);
      }
      cloudLoaded.syncdata = true;
      return true;
    } catch (err) {
      lastPushError.syncdata = { message: `Laden fehlgeschlagen: ${err.message}` };
      return false;
    }
  }

  // Erstladen beim Start: die Seite bleibt gesperrt (body[data-cloud]), bis BEIDE Dateien sicher
  // geladen sind. Schlaegt das fehl (Netz, GitHub-Limit), bleibt sie gesperrt und es wird alle
  // 10 Sekunden neu versucht - bearbeiten waere sonst auf einem leeren Arbeitsspeicher moeglich
  // und koennte spaeter echte Cloud-Daten ueberschreiben.
  let lastCloudRefresh = Date.now();
  async function loadAllFromCloud() {
    // Beim ersten echten Rendern der Cloud-Daten sollen Listen wieder gestaffelt einfliegen
    // (das Rendern des noch leeren Arbeitsspeichers hat die Einmal-Flags sonst schon verbraucht).
    delete taskList.dataset.staggered;
    todoGridStaggeredOnce = false;
    Object.values(ideaWidgets).forEach((w) => delete w.backlogEl.dataset.staggered);

    const [habitsOk, syncOk] = await Promise.all([fetchRemoteHabits(), fetchRemoteSyncData()]);
    if (habitsOk && syncOk) {
      lastCloudRefresh = Date.now();
      setCloudState("ready");
      if (autoSyncStatusEl && autoSyncStatusEl.textContent.includes("Cloud nicht erreichbar")) autoSyncStatusEl.hidden = true;
      // Alt-Aufgaben vergangener Tage aus uebernommenen lokalen Staenden (siehe importLegacyLocalData)
      migrateStaleTodosToTasks();
      // Hat dieses Geraet noch alte lokale Staende, jetzt hochladen und danach lokal loeschen.
      ["habits", "syncdata"].forEach((kind) => {
        if (legacyKeysByKind[kind].length) scheduleAutoSync(kind);
      });
      return;
    }
    setCloudState("failed");
    setAutoSyncStatus("cloud-failed");
    setTimeout(loadAllFromCloud, 10000);
  }
  loadAllFromCloud();

  // ---------- Tageswechsel und Rueckkehr in den Tab ----------
  // Ein ueber Nacht offener Tab (oder die installierte App im Hintergrund) behielt bisher den alten Tag: Datum, Begruessung, das Tages-To-Do
  // und alle "heute"-Markierungen blieben stehen, und Aenderungen vom anderen Geraet kamen erst nach einem Neuladen an.
  // Jetzt: beim Zurueckkehren (und alle 5 Minuten, solange der Tab sichtbar ist) wird geprueft, ob ein neuer Tag begonnen hat
  // (dann wird neu geladen oder, falls gerade etwas getippt wird, ein Hinweis gezeigt) und sonst der Cloud-Stand aufgefrischt.
  const loadedDay = todayKey();
  let dayBannerShown = false;
  const userBusy = () => {
    const a = document.activeElement;
    const typing = a && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && !/^(checkbox|radio|button|submit)$/.test(a.type))) && a.value;
    const modalOpen = document.querySelector(".overlay.open, .ib-ov.open, .mm-ov:not([hidden]), .tr-app:not([hidden]), .tr-ov:not([hidden]), body.g-lock");
    return !!(typing || modalOpen || unsavedKinds.size || (trainingBoard && trainingBoard.running()));
  };
  function showNewDayBanner() {
    const host = document.getElementById("topAlerts");
    if (!host || dayBannerShown) return;
    dayBannerShown = true;
    host.insertAdjacentHTML("afterbegin", `<div class="ship-alert top-alert yellow"><div class="ship-alert-inner">${pxSpr("bell", 22)}<span class="ship-alert-text"><b>Neuer Tag</b></span><button type="button" class="ta-action" data-newday>NEU LADEN</button></div></div>`);
    host.querySelector("[data-newday]").addEventListener("click", () => location.reload());
  }
  function onResume() {
    if (document.visibilityState !== "visible") return;
    if (todayKey() !== loadedDay) {
      if (!userBusy()) location.reload();
      else showNewDayBanner();
      return;
    }
    // Cloud auffrischen: nur mit Token (sonst gaebe das Lesen das GitHub-Limit von 60 Anfragen pro Stunde schnell her), nicht waehrend getippt wird
    if (document.body.dataset.cloud !== "ready" || Date.now() - lastCloudRefresh < 120000 || userBusy()) return;
    if (!localStorage.getItem("dashboard-gh-token")) return;
    lastCloudRefresh = Date.now();
    Promise.all([fetchRemoteHabits(), fetchRemoteSyncData()]).catch(() => {});
    if (coopBoard) coopBoard.refresh();
    if (ukBoard) ukBoard.refresh();
    if (Date.now() - artlistLoadedAt > 30 * 60000) loadArtlist();
    if (trainingBoard) trainingBoard.refresh();
    if (gcalAccessToken) fetchTodayEvents();
  }
  document.addEventListener("visibilitychange", onResume);
  window.addEventListener("focus", onResume);
  setInterval(onResume, 5 * 60000);

  // ---------- Google Kalender ----------
  // Google Identity Services (GIS) fuer den OAuth2-Authorization-Code-Flow, Google Calendar
  // API direkt per fetch() mit dem Access-Token. Der Access-Token lebt nur ~1 Std. - fuer
  // eine dauerhafte Verbindung ohne wiederholte Popups wird beim ersten Verbinden zusaetzlich
  // ein langlebiger refresh_token geholt (Authorization-Code-Flow statt des reinen
  // Implicit-Flows). Der Tausch code -> {access_token, refresh_token} bzw. spaeter
  // refresh_token -> neuer access_token laeuft ueber einen kleinen Cloudflare-Worker-Proxy
  // (worker/gcal-proxy.js, URL in data.googleCalendar.workerUrl), da der Google-Client-Secret
  // dafuer noetig ist und niemals im Browser-Code stehen darf. Der refresh_token bleibt daher
  // NUR lokal in diesem Browser (localStorage) - er wird nie ueber den Cloud-Sync geteilt,
  // da das Dashboard-Repo oeffentlich ist und der Token dauerhaften Kalender-Zugriff gewaehrt.
  // Erneuerungen ueber den refresh_token laufen als ganz normaler fetch() im Hintergrund -
  // kein Popup, daher auch nicht vom Browser blockierbar (anders als GIS' eigener "stiller"
  // Modus, der intern trotzdem ein Popup-Fenster oeffnet und von Browsern geblockt wird).
  // Einrichtung siehe README, Abschnitt "Google Kalender".
  // calendar.events allein deckt Termine lesen/schreiben ab, aber NICHT den
  // calendars.get-Aufruf (Kalender-Metadaten inkl. echter Kalender-ID fuers Embed) - dafuer
  // ist ein breiterer Scope noetig. calendar.readonly deckt beides ab (Kalenderliste +
  // Termine lesen), calendar.events bleibt fuers Schreiben (quickAdd) zusaetzlich noetig.
  const GCAL_SCOPE = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly";
  const GCAL_TOKEN_KEY = "dashboard-gcal-token";
  const GCAL_CLIENT_ID_KEY = "dashboard-gcal-clientid";
  const GCAL_CALENDAR_ID_KEY = "dashboard-gcal-calendarid";
  const GCAL_WORKER_URL_KEY = "dashboard-gcal-workerurl";
  // Bewusst NIE Teil von sync-data.json / GitHub - geraetelokales Geheimnis, siehe Kommentar oben.
  const GCAL_REFRESH_TOKEN_KEY = "dashboard-gcal-refresh-token";

  let gcalCodeClient = null;
  let gcalAccessToken = null;
  let gcalCalendarId = data.googleCalendar?.calendarId || localStorage.getItem(GCAL_CALENDAR_ID_KEY) || null;
  let gcalRefreshTimer = null;

  const calendarConnectState = document.getElementById("calendarConnectState");
  const calendarConnectHint = document.getElementById("calendarConnectHint");
  const calendarConnectedState = document.getElementById("calendarConnectedState");
  const calendarConnectBtn = document.getElementById("calendarConnectBtn");
  const calendarEventList = document.getElementById("calendarEventList");
  const calendarQuickAddInput = document.getElementById("calendarQuickAddInput");
  const calendarQuickAddBtn = document.getElementById("calendarQuickAddBtn");
  const calendarSyncStatusEl = document.getElementById("calendarSyncStatus");
  const calendarDateLabelEl = document.getElementById("calendarDateLabel");
  const calendarOpenFullBtn = document.getElementById("calendarOpenFullBtn");
  const calendarOverlay = document.getElementById("calendarOverlay");
  const calendarEmbedFrame = document.getElementById("calendarEmbedFrame");
  const calendarModalCloseBtn = document.getElementById("calendarModalCloseBtn");

  if (calendarDateLabelEl) {
    calendarDateLabelEl.textContent = now.toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long" });
  }

  function setCalendarStatus(state, detail) {
    if (!calendarSyncStatusEl) return;
    const time = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const map = {
      loading: "Lade Termine…",
      ok: `Aktualisiert · ${time}`,
      error: `Fehler${detail ? " — " + detail : ""}`
    };
    calendarSyncStatusEl.dataset.s = state;
    calendarSyncStatusEl.textContent = map[state] || "";
  }

  function showCalendarConnected(show) {
    if (calendarConnectState) calendarConnectState.hidden = show;
    if (calendarConnectedState) calendarConnectedState.hidden = !show;
  }

  function loadCachedGcalToken() {
    try {
      const raw = localStorage.getItem(GCAL_TOKEN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      // 30s Sicherheitsmarge, damit ein Request nicht mitten in der Ausfuehrung abläuft
      if (typeof parsed.expiresAt === "number" && parsed.expiresAt > Date.now() + 30000) return parsed;
    } catch (e) {
      /* corrupted storage, fall back to null */
    }
    return null;
  }
  function saveGcalToken(accessToken, expiresInSeconds) {
    const state = { access_token: accessToken, expiresAt: Date.now() + expiresInSeconds * 1000 };
    localStorage.setItem(GCAL_TOKEN_KEY, JSON.stringify(state));
    return state;
  }

  function getGcalClientId() {
    let clientId = data.googleCalendar?.clientId || localStorage.getItem(GCAL_CLIENT_ID_KEY) || "";
    if (!clientId) {
      const input = askText(
        "Google OAuth Client-ID für den Kalender (siehe README, Abschnitt \"Google Kalender\" für die Einrichtung):"
      );
      if (!input) return null;
      clientId = input.trim();
      localStorage.setItem(GCAL_CLIENT_ID_KEY, clientId);
    }
    return clientId;
  }

  function getGcalWorkerUrl() {
    let workerUrl = data.googleCalendar?.workerUrl || localStorage.getItem(GCAL_WORKER_URL_KEY) || "";
    if (!workerUrl) {
      const input = askText(
        "URL des Cloudflare-Worker-Proxys für den Kalender (siehe README, Abschnitt \"Google Kalender\" für die Einrichtung):"
      );
      if (!input) return null;
      workerUrl = input.trim().replace(/\/$/, "");
      localStorage.setItem(GCAL_WORKER_URL_KEY, workerUrl);
    }
    return workerUrl.replace(/\/$/, "");
  }

  // Tauscht den refresh_token (falls vorhanden) im Hintergrund gegen einen frischen
  // access_token - ein ganz normaler fetch() ohne Popup, daher nie vom Browser blockierbar.
  // Wird beim Laden (falls kein gueltiger Access-Token gecacht ist), kurz vor Ablauf des
  // aktuellen Tokens sowie als Fallback nach einem 401 aufgerufen.
  async function refreshGcalAccessToken() {
    const refreshToken = localStorage.getItem(GCAL_REFRESH_TOKEN_KEY);
    const workerUrl = data.googleCalendar?.workerUrl || localStorage.getItem(GCAL_WORKER_URL_KEY);
    if (!refreshToken || !workerUrl) return false;
    try {
      const res = await fetch(`${workerUrl.replace(/\/$/, "")}/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken })
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const payload = await res.json();
      if (!payload.access_token) throw new Error("Keine access_token in Antwort");
      gcalAccessToken = payload.access_token;
      const saved = saveGcalToken(payload.access_token, payload.expires_in);
      showCalendarConnected(true);
      // War hier bisher vergessen: ohne diesen Aufruf blieb die Terminliste nach einer rein
      // automatischen Erneuerung (z.B. beim Laden mit abgelaufenem Access-Token) auf dem alten
      // Stand haengen, obwohl die Verbindung selbst laengst wieder da war.
      await resolveCalendarId();
      await fetchTodayEvents();
      scheduleGcalRefresh(saved.expiresAt);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function gcalFetch(path, options) {
    const res = await fetch(`https://www.googleapis.com/calendar/v3/${path}`, {
      ...options,
      headers: { ...((options && options.headers) || {}), Authorization: `Bearer ${gcalAccessToken}` }
    });
    if (res.status === 401) {
      // Token abgelaufen/ungueltig — lokal verwerfen, UI faellt zurueck auf "Verbinden",
      // aber sofort per refresh_token einen neuen Access-Token holen (kein Popup) - damit ist
      // im Idealfall schon wieder verbunden, bevor der Nutzer ueberhaupt reagiert.
      localStorage.removeItem(GCAL_TOKEN_KEY);
      gcalAccessToken = null;
      showCalendarConnected(false);
      refreshGcalAccessToken();
    }
    return res;
  }

  async function resolveCalendarId() {
    if (gcalCalendarId) return gcalCalendarId;
    try {
      const res = await gcalFetch("calendars/primary");
      if (res.ok) {
        const cal = await res.json();
        gcalCalendarId = cal.id;
        localStorage.setItem(GCAL_CALENDAR_ID_KEY, gcalCalendarId);
      }
    } catch (e) {
      /* Embed-Link bleibt dann leer, bis data.googleCalendar.calendarId gesetzt wird */
    }
    return gcalCalendarId;
  }

  function renderCalendarEvents(events) {
    if (!calendarEventList) return;
    calendarEventList.innerHTML = events.length
      ? events
          .map((ev) => {
            const title = escapeHtml(ev.summary || "(ohne Titel)");
            const timeLabel = ev.start?.dateTime
              ? new Date(ev.start.dateTime).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
              : "Ganztägig";
            return `<li class="todo-item">
              <span class="calendar-event-time">${timeLabel}</span>
              <span>${title}</span>
              ${/^https:\/\//.test(ev.htmlLink || "") ? `<a class="link-button-inline" href="${escapeHtml(ev.htmlLink)}" target="_blank" rel="noopener">Öffnen</a>` : ""}
            </li>`;
          })
          .join("")
      : `<li class="todo-empty">Keine Termine heute.</li>`;
  }

  async function fetchTodayEvents() {
    if (!gcalAccessToken) return;
    setCalendarStatus("loading");
    try {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      const params = new URLSearchParams({
        timeMin: start.toISOString(),
        timeMax: end.toISOString(),
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "20"
      });
      const res = await gcalFetch(`calendars/${encodeURIComponent(gcalCalendarId || "primary")}/events?${params}`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const payload = await res.json();
      renderCalendarEvents(payload.items || []);
      setCalendarStatus("ok");
    } catch (err) {
      setCalendarStatus("error", err.message);
    }
  }

  async function quickAddEvent(text) {
    if (!gcalAccessToken || !text.trim()) return;
    try {
      const res = await gcalFetch(
        `calendars/${encodeURIComponent(gcalCalendarId || "primary")}/events/quickAdd?text=${encodeURIComponent(text.trim())}`,
        { method: "POST" }
      );
      if (!res.ok) throw new Error(`Status ${res.status}`);
      calendarQuickAddInput.value = "";
      await fetchTodayEvents();
    } catch (err) {
      setCalendarStatus("error", err.message);
    }
  }
  calendarQuickAddBtn?.addEventListener("click", () => quickAddEvent(calendarQuickAddInput.value));
  calendarQuickAddInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") quickAddEvent(calendarQuickAddInput.value);
  });

  // ~5 Minuten vor Ablauf des aktuellen Tokens automatisch per refresh_token erneuern
  // (siehe refreshGcalAccessToken), damit ein laenger offen bleibender Tab nie ein 401 durch
  // schlicht abgelaufenes Token erlebt.
  function scheduleGcalRefresh(expiresAt) {
    clearTimeout(gcalRefreshTimer);
    if (typeof expiresAt !== "number") return;
    const delay = Math.max(5000, expiresAt - Date.now() - 5 * 60 * 1000);
    gcalRefreshTimer = setTimeout(refreshGcalAccessToken, delay);
  }

  function ensureGcalCodeClient(clientId) {
    if (gcalCodeClient) return gcalCodeClient;
    if (!window.google?.accounts?.oauth2) return null;
    gcalCodeClient = google.accounts.oauth2.initCodeClient({
      client_id: clientId,
      scope: GCAL_SCOPE,
      ux_mode: "popup",
      access_type: "offline",
      prompt: "consent",
      callback: async (resp) => {
        if (resp.error || !resp.code) {
          setCalendarStatus("error", resp.error || "kein Code erhalten");
          return;
        }
        const workerUrl = getGcalWorkerUrl();
        if (!workerUrl) return;
        try {
          const res = await fetch(`${workerUrl}/exchange`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: resp.code })
          });
          if (!res.ok) throw new Error(`Status ${res.status}`);
          const payload = await res.json();
          if (!payload.access_token) throw new Error("Keine access_token in Antwort");
          gcalAccessToken = payload.access_token;
          const saved = saveGcalToken(payload.access_token, payload.expires_in);
          if (payload.refresh_token) {
            // Google liefert den refresh_token nur bei der allerersten Zustimmung (bzw. bei
            // erzwungenem prompt=consent) - falls doch mal keiner mitkommt, bleibt ein
            // eventuell schon gespeicherter frueherer Token einfach erhalten.
            localStorage.setItem(GCAL_REFRESH_TOKEN_KEY, payload.refresh_token);
          } else if (!localStorage.getItem(GCAL_REFRESH_TOKEN_KEY)) {
            // Kein refresh_token in der Antwort UND auch keiner von frueher gespeichert -
            // die Verbindung faellt nach Ablauf des Access-Tokens (~1 Std.) wieder auf
            // "Kalender verbinden" zurueck. Statt dass das spaeter unbemerkt/unerklaerlich
            // passiert, das gleich sichtbar machen.
            setCalendarStatus("error", "kein dauerhafter Zugriff erhalten, bitte erneut verbinden");
          }
          showCalendarConnected(true);
          await resolveCalendarId();
          await fetchTodayEvents();
          scheduleGcalRefresh(saved.expiresAt);
        } catch (err) {
          setCalendarStatus("error", err.message);
        }
      }
    });
    return gcalCodeClient;
  }

  // Der Google-Anmeldedienst wird nur geladen, wenn man den Kalender wirklich verbinden will (nicht bei jedem Seitenaufruf):
  // schon beim Darueberfahren oder Antippen des Knopfes, damit er beim Klick meist bereit ist.
  let gsiPromise = null;
  function loadGsi() {
    if (window.google?.accounts?.oauth2) return Promise.resolve(true);
    if (!gsiPromise) {
      gsiPromise = new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => {
          gsiPromise = null;
          resolve(false);
        };
        document.head.appendChild(script);
      });
    }
    return gsiPromise;
  }
  ["pointerenter", "focus", "touchstart"].forEach((ev) => calendarConnectBtn?.addEventListener(ev, loadGsi, { once: true, passive: true }));

  calendarConnectBtn?.addEventListener("click", async () => {
    const clientId = getGcalClientId();
    if (!clientId) return;
    if (!getGcalWorkerUrl()) return;
    let client = ensureGcalCodeClient(clientId);
    if (!client) {
      const loaded = await loadGsi();
      client = loaded ? ensureGcalCodeClient(clientId) : null;
      if (!client) {
        toast("Der Google-Anmeldedienst ist gerade nicht erreichbar. Bitte später noch einmal versuchen.", "warn", 8000);
        return;
      }
    }
    client.requestCode();
  });

  calendarOpenFullBtn?.addEventListener("click", async () => {
    const calId = await resolveCalendarId();
    if (!calId) {
      toast('Kalender-ID noch nicht bekannt. Erst auf "Kalender verbinden" klicken oder googleCalendar.calendarId in data.js eintragen.', "warn", 9000);
      return;
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    calendarEmbedFrame.src = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(calId)}&ctz=${encodeURIComponent(tz)}`;
    calendarOverlay.classList.add("open");
  });
  calendarModalCloseBtn?.addEventListener("click", () => calendarOverlay.classList.remove("open"));
  calendarOverlay?.addEventListener("click", (e) => {
    if (e.target === calendarOverlay) calendarOverlay.classList.remove("open");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && calendarOverlay?.classList.contains("open")) calendarOverlay.classList.remove("open");
  });

  // Beim Laden: mit gueltigem gecachtem Access-Token direkt einsteigen (und die naechste
  // Erneuerung vorplanen). Ohne gueltigen Access-Token, aber mit einem gespeicherten
  // refresh_token, per plain fetch() (kein Popup, siehe refreshGcalAccessToken) automatisch
  // einen neuen Access-Token holen - das ersetzt den frueheren Klick auf "Kalender
  // verbinden" bei jedem Neuladen komplett.
  (function initGoogleCalendarOnLoad() {
    const cached = loadCachedGcalToken();
    if (cached) {
      gcalAccessToken = cached.access_token;
      showCalendarConnected(true);
      resolveCalendarId().then(fetchTodayEvents);
      scheduleGcalRefresh(cached.expiresAt);
      return;
    }
    if (!data.googleCalendar?.clientId && !localStorage.getItem(GCAL_CLIENT_ID_KEY) && calendarConnectHint) {
      calendarConnectHint.textContent = 'Noch nicht eingerichtet — siehe README, Abschnitt "Google Kalender".';
      return;
    }
    refreshGcalAccessToken();
  })();

  // ---------- Handy: Knotenkarte und Umsatz-Trend nur auf Wunsch ----------
  // Die Knoten der Brain-Karte und die Umsatz-Diagramme sind auf dem Handy eingeklappt (CSS, unter 720 px); die Knoepfe klappen sie auf.
  (function phoneFolds() {
    const mapBtn = document.getElementById("brainMapBtn"), card = document.querySelector(".brain-card");
    if (mapBtn && card) {
      mapBtn.addEventListener("click", () => {
        const on = card.classList.toggle("map-open");
        mapBtn.setAttribute("aria-expanded", String(on));
        mapBtn.textContent = on ? "KARTE ▴" : "KARTE ▾";
        if (on) window.dispatchEvent(new Event("resize")); // die Verbindungslinien der Knoten neu zeichnen
      });
    }
    const rvBtn = document.getElementById("revenueToggle"), rvPanel = document.getElementById("revenuePanel");
    if (rvBtn && rvPanel) {
      rvBtn.addEventListener("click", () => {
        const on = rvPanel.classList.toggle("rv-open");
        rvBtn.setAttribute("aria-expanded", String(on));
        rvBtn.classList.toggle("on", on);
      });
    }
  })();

  // ---------- Benachrichtigungen und Status: kleines Menue am Sync-Knopf (push.js, Gegenstelle worker/push-worker.js) ----------
  try {
    if (window.createPush) {
      window.createPush({
        toast,
        escapeHtml,
        expand: (id) => { if (typeof foldBoard !== "undefined" && foldBoard) foldBoard.expand(id); },
        onHash: (id) => { if (id !== "rabatt") return false; openDiscountsView(); return true; },
        syncNow: () => syncButton.click()
      });
    }
  } catch (e) {
    console.warn("Benachrichtigungen nicht geladen:", e);
  }

  // ---------- PWA: Service Worker registrieren ----------
  // Ermöglicht "Zum Homescreen hinzufügen" auf dem Handy. Schlägt lautlos fehl bei
  // lokalem file://-Öffnen (Service Worker brauchen http/https) — kein Problem, der
  // Rest des Dashboards funktioniert davon unabhängig.
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch((err) => console.warn("Service Worker nicht registriert:", err.message));
  }
  // ---------- Pixel-Look: Symbole, Level-Anzeige, Wischen (Handy) ----------
  // Rein visuell und nur im Arbeitsspeicher: nichts davon wird gespeichert oder synchronisiert.
  (function pixelLook() {
    if (!PX) return;
    const SECTION_SPRITES = { gesundheit: "heart", kalender: "calendar", todo: "scroll", aufgaben: "sword", habits: "flame", training: "dumbbell", ziele: "trophy", business: "chest", zeit: "hourglass", einkauf: "cart", notizen: "book", afterupload: "film", raum: "home", outfit: "shirt", lego: "brick", uploadkal: "play" };
    Object.entries(SECTION_SPRITES).forEach(([id, name]) => {
      const marker = document.querySelector(`#${id} .section-head .section-marker`);
      if (marker) marker.outerHTML = `<span class="sec-sprite">${PX.spr(name, 28)}</span>`;
    });
    const syncIcon = document.getElementById("syncButtonIcon");
    if (syncIcon) syncIcon.innerHTML = PX.spr("floppy", 16);

    // Durchschnitt aller Ziele: nur noch fuer die Kennzahl der Ziele-Sektion (der Level kommt aus dem XP-System, siehe xp.js)
    const lvlGoals = (data.goals || []).filter((g) => !g.isMilestone && g.target > 0);
    const goalsAvg = lvlGoals.length ? lvlGoals.reduce((sum, g) => sum + Math.max(0, Math.min(100, (g.current / g.target) * 100)), 0) / lvlGoals.length : null;

    // Ziele: ein neu erreichtes Ziel gibt so viel wie ein ganzer Levelaufstieg (Meilenstein die Haelfte), jedes nur einmal. Beim allerersten
    // Start des Systems (noch kein Stand in der Cloud) gelten schon erreichte Ziele als erledigt und geben nichts. Erst nach dem Laden der Cloud.
    document.addEventListener("cloud-ready", () => {
      if (!xpBoard) return;
      const reached = (data.goals || []).filter((g) => g.target > 0 && g.current >= g.target);
      if (!xpBoard.cloudHad()) {
        xpBoard.markGoalsSeen(reached.map((g) => goalKey(g)));
        return;
      }
      reached.forEach((g) => {
        if (xpBoard.hasGoal(goalKey(g))) return;
        if (xpBoard.claimGoal(goalKey(g), !!g.isMilestone)) pixelBurst(document.getElementById("lvlBox"), "ZIEL ERREICHT!");
      });
    });

    // Kennzahl in der Titelzeile jedes Fensters, auch sichtbar wenn es eingeklappt ist (aktualisiert sich selbst)
    const fmtH1 = (h) => String(Math.round(h * 10) / 10).replace(".", ",");
    const openCount = (items) => (Array.isArray(items) ? items.filter((i) => !i.done).length : 0);
    const bizStat = (label) => parseInt(String((data.business?.bricklink?.stats || []).find((st) => st.label === label)?.value ?? "").replace(/\./g, ""), 10) || 0;
    const metricFns = {
      kalender: () => {
        const n = calendarEventList ? calendarEventList.querySelectorAll(".todo-item").length : 0;
        if (n) return `${n} ${n === 1 ? "TERMIN" : "TERMINE"} HEUTE`;
        return calendarEventList && calendarEventList.querySelector(".todo-empty")?.textContent.startsWith("Keine") ? "KEINE TERMINE" : "";
      },
      todo: () => {
        let open = 0, total = 0;
        Object.values(todos || {}).forEach((list) => { if (Array.isArray(list)) { total += list.length; open += openCount(list); } });
        return !total ? "" : open ? `${open} OFFEN` : "ALLES ERLEDIGT";
      },
      aufgaben: () => { const n = openCount(taskBoard.items); return n ? `${n} OFFEN` : "ALLES ERLEDIGT"; },
      habits: () => {
        const hs = habitState.habits || [], today = dateKey(new Date()), log = habitState.log?.[today] || {}, cache = new Map();
        return hs.length ? `${hs.filter((h) => log[h.id] || isAutoDone(h, today, cache)).length} / ${hs.length} HEUTE` : "";
      },
      training: () => (trainingBoard ? trainingBoard.metric() : ""),
      afterupload: () => (afterUploadBoard ? afterUploadBoard.metric() : ""),
      raum: () => (roomBoard ? roomBoard.metric() : ""),
      outfit: () => (outfitBoard ? outfitBoard.metric() : ""),
      uploadkal: () => (ukBoard ? ukBoard.metric() : ""),
      ziele: () => (goalsAvg === null ? "" : `Ø ${Math.round(goalsAvg)} %`),
      business: () => { const m = bizStat("Drive-Thru-Mail offen"); return m ? `${m} MAILS OFFEN` : ""; },
      zeit: () => { const w = timeTrackerBoard && timeTrackerBoard.weekSummary(); return w ? `WOCHE ${fmtH1(w.ist)} / ${fmtH1(w.soll)} H` : ""; },
      einkauf: () => { const t = (document.getElementById("shopCoinN")?.textContent || "").trim(); return t && !/^0\s?€/.test(t) ? `≈ ${t}` : ""; },
      notizen: () => { const p = inboxBoard ? inboxBoard.pending() : 0; return p ? `${p} VOM HANDY` : (data.notes || []).length ? `${data.notes.length} NOTIZEN` : ""; }
    };
    const metricEls = Object.keys(metricFns).map((id) => {
      const h2 = document.querySelector(`#${id} > .section-head h2`);
      if (!h2) return null;
      const el = document.createElement("span");
      el.className = "sec-metric";
      h2.appendChild(el);
      return { id, el };
    }).filter(Boolean);
    const updateMetrics = () => metricEls.forEach(({ id, el }) => {
      let t = "";
      try { t = metricFns[id](); } catch (e) { /* Quelle noch nicht bereit: Kennzahl bleibt leer */ }
      if (el.textContent !== t) el.textContent = t;
    });
    updateMetrics();
    setInterval(updateMetrics, 1000);

    // Handy-Menue: statt der kleinen wischbaren Zeile oben oeffnet ein Knopf unten rechts (mit dem Daumen erreichbar) ein Raster mit
    // allen Bereichen. Jede Kachel zeigt nur Symbol und Name, der aktuelle Bereich ist markiert; ein Tipp springt hin (klappt den Bereich
    // bei Bedarf auf) und schliesst das Menue. Rein lokal, ohne gespeicherten Zustand. Die Leiste oben bleibt auf PC und Tablet.
    (function mobileMenu() {
      const navAs = Array.from(document.querySelectorAll("#mainNav a"));
      if (!navAs.length) return;
      const GRID_ICON = '<svg width="22" height="22" viewBox="0 0 6 6" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M0 0h2v2H0zM4 0h2v2H4zM0 4h2v2H0zM4 4h2v2H4zM2 2h2v2H2z"/></svg>';
      const fab = document.createElement("button");
      fab.type = "button";
      fab.className = "mm-fab";
      fab.setAttribute("aria-label", "Menü: zu einem Bereich springen");
      fab.setAttribute("aria-haspopup", "dialog");
      fab.setAttribute("aria-expanded", "false");
      fab.innerHTML = GRID_ICON;
      const ov = document.createElement("div");
      ov.className = "mm-ov";
      ov.hidden = true;
      ov.innerHTML = `<div class="mm-panel" role="dialog" aria-modal="true" aria-labelledby="mmTtl"><header><span id="mmTtl">SPRINGEN ZU</span><button type="button" class="mm-x" aria-label="Menü schließen">×</button></header><div class="mm-grid"></div></div>`;
      document.body.append(fab, ov);
      const grid = ov.querySelector(".mm-grid"), closeBtn = ov.querySelector(".mm-x");

      // Aktueller Bereich = der letzte, dessen Oberkante schon im oberen Drittel des Bildschirms angekommen ist
      const currentId = () => {
        let cur = "";
        navAs.forEach((a) => {
          const sec = document.getElementById(a.getAttribute("href").slice(1));
          if (sec && sec.getBoundingClientRect().top <= window.innerHeight * 0.35) cur = sec.id;
        });
        // ganz unten auf der Seite ist der letzte Bereich gemeint, auch wenn seine Oberkante nie bis nach oben kommt
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) cur = (navAs[navAs.length - 1].getAttribute("href") || "").slice(1);
        return cur || (navAs[0].getAttribute("href") || "").slice(1);
      };
      function fill() {
        const cur = currentId();
        grid.innerHTML = navAs.map((a) => {
          const id = a.getAttribute("href").slice(1), sec = document.getElementById(id);
          const color = sec ? getComputedStyle(sec).getPropertyValue("--sc").trim() : "";
          return `<button type="button" class="mm-tile${id === cur ? " on" : ""}" data-id="${escapeHtml(id)}" style="${color ? `--c:${color}` : ""}"${id === cur ? ' aria-current="true"' : ""}>${SECTION_SPRITES[id] && PX ? PX.spr(SECTION_SPRITES[id], 26) : ""}<span>${escapeHtml(a.textContent.trim().toUpperCase())}</span></button>`;
        }).join("");
      }
      function openMenu() {
        fill();
        ov.hidden = false;
        document.body.classList.add("mm-open");
        fab.setAttribute("aria-expanded", "true");
        closeBtn.focus();
      }
      function closeMenu(refocus = true) {
        if (ov.hidden) return;
        ov.hidden = true;
        document.body.classList.remove("mm-open");
        fab.setAttribute("aria-expanded", "false");
        if (refocus) fab.focus();
      }
      fab.addEventListener("click", openMenu);
      closeBtn.addEventListener("click", () => closeMenu());
      ov.addEventListener("click", (e) => { if (e.target === ov) closeMenu(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
      window.addEventListener("resize", () => { if (window.innerWidth > 720) closeMenu(false); });
      grid.addEventListener("click", (e) => {
        const tile = e.target.closest(".mm-tile");
        if (!tile) return;
        const id = tile.dataset.id;
        closeMenu(false);
        if (foldBoard) foldBoard.expand(id);
        // erst nach dem Schliessen (Scroll-Sperre weg) und nach dem Aufklappen springen
        setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }), 60);
      });
    })();

    // Handy: Karten-Reihen (Ziele, Business, Tages-To-Do) sind seitlich wischbar, Punkte zeigen die Position
    const mqMobile = matchMedia("(max-width: 720px)");
    ["goalsGrid", "businessGrid", "todoGrid"].forEach((id) => {
      const grid = document.getElementById(id);
      if (!grid) return;
      const dots = document.createElement("div");
      dots.className = "swipe-dots";
      dots.setAttribute("aria-hidden", "true");
      grid.after(dots);
      const refresh = () => {
        const cards = [...grid.children];
        if (dots.children.length !== cards.length) dots.innerHTML = cards.map(() => "<i></i>").join("");
        if (!mqMobile.matches) return;
        const gr = grid.getBoundingClientRect();
        const center = gr.left + grid.clientWidth / 2;
        let best = 0, bestD = Infinity;
        cards.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - center);
          if (d < bestD) { bestD = d; best = i; }
        });
        [...dots.children].forEach((d, i) => d.classList.toggle("on", i === best));
      };
      grid.addEventListener("scroll", refresh, { passive: true });
      new MutationObserver(refresh).observe(grid, { childList: true });
      window.addEventListener("resize", refresh);
      refresh();
    });

    // Handy: Woche/Monat/Jahr per Wischen wechseln (Habits; der Zeittracker bringt sein eigenes Wischen mit)
    const swipeViews = (panelSel, toggleSel) => {
      const panel = document.querySelector(panelSel);
      const btns = [...document.querySelectorAll(`${toggleSel} button`)];
      if (!panel || !btns.length) return;
      const step = (d) => {
        const i = btns.findIndex((b) => b.classList.contains("active")) + d;
        if (i >= 0 && i < btns.length) btns[i].click();
      };
      PX.attachSwipe(panel, { onLeft: () => step(1), onRight: () => step(-1), ignore: "input, textarea" });
    };
    swipeViews(".habit-panel", "#habitViewToggle");

    // Handy: Aufgaben nach rechts wischen = abhaken (wie ein Klick auf das Kaestchen)
    PX.attachRowSwipe(taskList, ".todo-item", (row) => {
      const cb = row.querySelector('input[type="checkbox"]');
      if (cb) cb.click();
    });
  })();

})();
