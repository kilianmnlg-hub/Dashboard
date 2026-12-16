// data.js lesen, ohne sie auszufuehren: Die Datei liegt im privaten Repo und wird in Laeufen gelesen, die alle Zugangsdaten haben. Zwischen "DASHBOARD_DATA =" und der
// schliessenden Klammer am Zeilenanfang ("\n};") steht reines JSON (so schreiben es sync-all.mjs und sync-brainmap.ps1). Ohne Node-Abhaengigkeiten, damit sie sich im Browser pruefen laesst.
export function parseDataJs(text) {
  const s = String(text), m = /DASHBOARD_DATA\s*=\s*\{/.exec(s), end = s.lastIndexOf("\n};");
  if (!m || end < m.index) throw new Error("data.js: Datenblock fehlt");
  return JSON.parse(s.slice(m.index + m[0].length - 1, end + 2));
}
