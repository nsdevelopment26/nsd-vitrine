/* Écran NSD, version navigateur pour le PC Medion en vitrine (20/12/2026).
   Même rendu que l'Écran NSD de la TV (coulée de peinture animée, logo, « From unseen to chosen. », heure),
   en crème en permanence. Pensé pour tourner jour et nuit sur un petit Pentium :
   - 30 images par seconde au plus (la peinture bouge lentement, 60 ne se voit pas et chauffe le PC) ;
   - l'écran ne s'éteint pas tant que la page est ouverte (Wake Lock, en plus des réglages Windows) ;
   - la page marche sans réseau (sw.js garde une copie), et se recharge chaque nuit à 4 h pour prendre
     les mises à jour et repartir propre. */
(function () {
  "use strict";
  var W = 1920, H = 1080;
  var THEME = { fond: "#FFF4E4", encre: "#151515", ombre: "#151515", filet: "#151515",
                couleurs: ["#CDB8FF", "#FFC531", "#FF4F1F", "#FF7EB9", "#9EE6C8", "#FFB18A", "#CDB8FF"] };
  var canvas = document.getElementById("peinture");
  var scene = document.getElementById("scene");
  var heure = document.getElementById("heure");
  var echelle = 1;
  var moteur = NSDPeinture.creer({ canvas: canvas, W: W, H: H, nappe: 105, longueur: [H * 0.17, H * 0.27],
                                    gouttes: true, graine: 12, trait: 6, ombre: [8, 9], filet: 6 });

  // ------------------------------------------------------------ heure
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function deux(n) { return (n < 10 ? "0" : "") + n; }
  var demarrage = Date.now();
  function majHeure() {
    var d = new Date();
    heure.textContent = JOURS[d.getDay()] + " " + d.getDate() + " " + MOIS[d.getMonth()] + " · " + deux(d.getHours()) + ":" + deux(d.getMinutes());
    // rechargement de nuit : à 4 h, si la page tourne depuis plus d'une heure
    if (d.getHours() === 4 && Date.now() - demarrage > 3600000) { location.reload(); }
  }

  // ------------------------------------------------------------ taille : la scène 1920 x 1080 remplit l'écran
  function taille() {
    var w = window.innerWidth, h = window.innerHeight, r = window.devicePixelRatio || 1;
    echelle = Math.min(w / W, h / H) * r;
    canvas.width = Math.round(W * echelle); canvas.height = Math.round(H * echelle);
    var cw = canvas.width / r, ch = canvas.height / r;
    canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
    // écran pas en 16:9 : centré en largeur, collé en haut (la peinture coule du bord), le crème remplit le reste
    var x = Math.round((w - cw) / 2), y = 0;
    canvas.style.left = x + "px"; canvas.style.top = y + "px";
    scene.style.transform = "translate(" + x + "px," + y + "px) scale(" + (echelle / r) + ")";
  }
  window.addEventListener("resize", taille);

  // ------------------------------------------------------------ écran toujours allumé
  var verrou = null;
  function garderAllume() {
    if (!("wakeLock" in navigator) || verrou) return;
    navigator.wakeLock.request("screen").then(function (v) {
      verrou = v; v.addEventListener("release", function () { verrou = null; });
    }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) garderAllume(); });

  // ------------------------------------------------------------ copie hors ligne
  if ("serviceWorker" in navigator) { navigator.serviceWorker.register("sw.js").catch(function () {}); }

  // ------------------------------------------------------------ animation, 30 images par seconde au plus
  taille(); majHeure(); setInterval(majHeure, 10000); garderAllume();
  var debut = null, dernier = null;
  function boucle(ms) {
    requestAnimationFrame(boucle);
    if (debut === null) { debut = dernier = ms; }
    if (ms - dernier < 30) return;
    var dt = Math.min(0.05, (ms - dernier) / 1000); dernier = ms;
    moteur.peindre((ms - debut) / 1000, dt, THEME, echelle);
  }
  requestAnimationFrame(boucle);
})();
