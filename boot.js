/* script.js startet erst, wenn die privaten Daten (data.js aus dem privaten Repo) geladen sind, siehe private.js.
   Als eigene Datei (nicht direkt in index.html), damit die Schutzrichtlinie dort keine eingebetteten Skripte erlauben muss. Welche Fassung von script.js geladen wird,
   steht in index.html am Lader (data-main), damit die Anzeige "Neue Version" sie dort findet. */
(function () {
  var me = document.currentScript, main = (me && me.getAttribute("data-main")) || "script.js";
  var P = window.PrivateData;
  function go() { var s = document.createElement("script"); s.src = main; document.body.appendChild(s); }
  if (P && P.ready) P.ready.then(function () { if (P.ok) go(); }); else go();
})();
