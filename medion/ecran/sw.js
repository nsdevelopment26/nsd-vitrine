/* Copie hors ligne de l'Écran NSD : réseau d'abord (pour prendre les mises à jour), copie gardée si le Wi-Fi manque. */
var CACHE = "ecran-nsd-v3";
var FICHIERS = ["./", "index.html", "main.js", "air.js", "peinture.js", "style.css", "logo-creme.svg", "logo-noir.svg", "icone.png",
  "polices/BricolageGrotesque-700.ttf", "polices/BricolageGrotesque-800.ttf", "polices/InstrumentSerif-Italic.ttf"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copie = r.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copie); });
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
