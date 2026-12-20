/* Écran NSD du PC Medion (20/12/2026), en vitrine jour et nuit.
   Quatre tableaux en rotation : la marque (coulée de peinture, logo, « From unseen to chosen. »), Instagram NSD,
   Instagram ANORA (même style que NSD), le business du mois. En bas, fixe : météo de Luxembourg et heure.
   Chiffres : fonction Pilotage « ecran-vitrine » toutes les 5 min (que des totaux), protégée par le code de l'écran,
   tapé une fois par Nelson et gardé dans le navigateur. Derniers chiffres gardés aussi : sans réseau, l'écran les montre.
   Pensé pour un petit Pentium : 30 images/s au plus, rechargement à 4 h. */
(function () {
  "use strict";
  var W = 1920, H = 1080;
  var API = "https://atgykykesntvporvbvuf.supabase.co/functions/v1/ecran-vitrine";
  var THEME = { fond: "#FFF4E4", encre: "#151515", ombre: "#151515", filet: "#151515",
                couleurs: ["#CDB8FF", "#FFC531", "#FF4F1F", "#FF7EB9", "#9EE6C8", "#FFB18A", "#CDB8FF"] };
  var $ = function (s) { return document.querySelector(s); };
  var canvas = $("#peinture"), scene = $("#scene");
  var echelle = 1;
  var moteur = NSDPeinture.creer({ canvas: canvas, W: W, H: H, nappe: 105, longueur: [H * 0.17, H * 0.27],
                                    gouttes: true, graine: 12, trait: 6, ombre: [8, 9], filet: 6 });
  var nb = new Intl.NumberFormat("fr-FR");
  var euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

  // ------------------------------------------------------------ code de l'écran (une seule fois)
  var m = /[?&]cle=([^&]+)/.exec(location.search);
  if (m) { localStorage.setItem("ecran-cle", decodeURIComponent(m[1])); history.replaceState(null, "", location.pathname); }
  var DEMO = /[?&]demo/.test(location.search);
  function demanderCode(msg) {
    var c = $("#code"); c.classList.add("ouvert");
    if (msg) c.querySelector("small").textContent = msg;
    var i = c.querySelector("input"); i.focus();
    c.querySelector("form").onsubmit = function (e) {
      e.preventDefault();
      if (!i.value.trim()) return;
      localStorage.setItem("ecran-cle", i.value.trim()); c.classList.remove("ouvert"); charger();
    };
  }

  // ------------------------------------------------------------ chiffres
  var donnees = null;
  try { donnees = JSON.parse(localStorage.getItem("ecran-donnees") || "null"); } catch (x) {}
  function lire(chemin) { return chemin.split(".").reduce(function (o, k) { return o == null ? null : o[k]; }, donnees); }
  function charger() {
    if (DEMO) { donnees = EXEMPLE; afficher(); return; }
    var cle = localStorage.getItem("ecran-cle");
    if (!cle) { demanderCode(); return; }
    fetch(API + "?cle=" + encodeURIComponent(cle), { cache: "no-store" }).then(function (r) {
      if (r.status === 401) { localStorage.removeItem("ecran-cle"); demanderCode("Code refusé, réessaie."); throw 0; }
      return r.json();
    }).then(function (d) {
      donnees = d; localStorage.setItem("ecran-donnees", JSON.stringify(d)); afficher();
    }).catch(function () { afficher(); });
  }
  // compteur qui monte jusqu'à la valeur
  function compter(el, cible, format) {
    var depart = Number(el.getAttribute("data-affiche") || 0), t0 = performance.now(), duree = 1600;
    el.setAttribute("data-affiche", cible);
    (function pas(t) {
      var p = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - p, 3);
      el.textContent = format(Math.round(depart + (cible - depart) * e));
      if (p < 1) requestAnimationFrame(pas);
    })(t0);
  }
  function afficher() {
    if (!donnees) return;
    Array.prototype.forEach.call(document.querySelectorAll("[data-v]"), function (el) {
      var v = lire(el.getAttribute("data-v"));
      if (v == null) { el.textContent = "·"; return; }
      var signe = el.hasAttribute("data-signe"), f = el.hasAttribute("data-euro") ? euro.format : nb.format;
      el.className = signe ? (v > 0 ? "plus" : v < 0 ? "moins" : "") : "";
      if (el.closest(".tableau.actif")) compter(el, v, function (n) { return (signe && n > 0 ? "+" : "") + f(n); });
      else { el.textContent = (signe && v > 0 ? "+" : "") + f(v); el.setAttribute("data-affiche", v); }
    });
    ["nsd", "anora"].forEach(function (k) {
      var c = donnees[k], j = document.querySelector('[data-jauge="' + k + '"]');
      if (!c || !c.objectif || c.abonnes == null) return;
      var cible = c.objectif.cible, ech = new Date(c.objectif.echeance + "T23:59:00");
      var jours = Math.max(1, Math.ceil((ech - Date.now()) / 864e5)), manque = Math.max(0, cible - c.abonnes);
      j.querySelector(".rempli").style.transform = "scaleX(" + Math.min(1, c.abonnes / cible).toFixed(3) + ")";
      var p = j.querySelectorAll("p span");
      p[0].textContent = "Objectif " + nb.format(cible) + " au " + ech.getDate() + " " + MOIS[ech.getMonth()];
      p[1].textContent = manque ? "encore " + nb.format(manque) + " · " + nb.format(Math.ceil(manque / jours)) + " par jour" : "objectif atteint";
    });
    var b = $("#barres-nsd"), pj = (donnees.nsd && donnees.nsd.par_jour) || [];
    var max = Math.max.apply(null, pj.map(function (x) { return x.vues || 0; }).concat([1]));
    b.innerHTML = pj.map(function (x) { return '<i style="height:' + Math.max(8, (x.vues || 0) / max * 100) + '%"></i>'; }).join("");
    var age = Math.round((Date.now() - new Date(donnees.date)) / 60000);
    $("#maj").textContent = DEMO ? "exemple" : age < 2 ? "chiffres à jour" : "chiffres d'il y a " + (age < 120 ? age + " min" : Math.round(age / 60) + " h");
  }

  // ------------------------------------------------------------ rotation des tableaux
  var tableaux = Array.prototype.slice.call(document.querySelectorAll(".tableau")), courant = 0;
  $("#points").innerHTML = tableaux.map(function () { return "<i></i>"; }).join("");
  var points = document.querySelectorAll("#points i");
  function montrer(n) {
    tableaux[courant].classList.remove("actif"); points[courant].classList.remove("actif");
    courant = n; var t = tableaux[n];
    t.classList.add("actif"); points[n].classList.add("actif");
    document.body.className = t.getAttribute("data-classe") || "";
    afficher();
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { montrer((courant + 1) % tableaux.length); }, Number(t.getAttribute("data-duree")) * 1000);
  }
  var minuteur = null;
  window.__ecran = { montrer: montrer };   // contrôle des captures

  // ------------------------------------------------------------ météo (Open-Meteo, sans clé) et heure
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function ciel(code) {
    if (code === 0) return ["soleil", "Ensoleillé"];
    if (code <= 2) return ["eclaircie", "Éclaircies"];
    if (code === 3) return ["nuage", "Couvert"];
    if (code === 45 || code === 48) return ["nuage", "Brouillard"];
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ["neige", "Neige"];
    if (code >= 95) return ["pluie", "Orage"];
    return ["pluie", code <= 57 ? "Bruine" : "Pluie"];
  }
  var ICONES = {
    soleil: '<circle cx="24" cy="24" r="10" fill="#FFC531" stroke="currentColor" stroke-width="3"/><g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M24 3v6M24 39v6M3 24h6M39 24h6M9 9l4 4M35 35l4 4M9 39l4-4M35 13l4-4"/></g>',
    eclaircie: '<circle cx="17" cy="17" r="8" fill="#FFC531" stroke="currentColor" stroke-width="3"/><path d="M14 38h22a8 8 0 0 0-1-16 11 11 0 0 0-20 3 7 7 0 0 0-1 13z" fill="#fff" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
    nuage: '<path d="M12 36h24a9 9 0 0 0-1-18 12 12 0 0 0-22 4 7 7 0 0 0-1 14z" fill="#fff" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
    pluie: '<path d="M12 30h24a9 9 0 0 0-1-18 12 12 0 0 0-22 4 7 7 0 0 0-1 14z" fill="#CDB8FF" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M16 36l-2 6M25 36l-2 6M34 36l-2 6"/></g>',
    neige: '<path d="M12 30h24a9 9 0 0 0-1-18 12 12 0 0 0-22 4 7 7 0 0 0-1 14z" fill="#fff" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><g fill="currentColor"><circle cx="16" cy="39" r="2.5"/><circle cx="25" cy="42" r="2.5"/><circle cx="34" cy="39" r="2.5"/></g>'
  };
  function meteo() {
    fetch("https://api.open-meteo.com/v1/forecast?latitude=49.61&longitude=6.13&current=temperature_2m,weather_code" +
          "&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=Europe%2FLuxembourg").then(function (r) { return r.json(); })
      .then(function (d) {
        var c = ciel(d.current.weather_code);
        $("#meteo").innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICONES[c[0]] + "</svg>" +
          "<span>Luxembourg · " + Math.round(d.current.temperature_2m) + "° · " + c[1] + " · " +
          Math.round(d.daily.temperature_2m_min[0]) + "° / " + Math.round(d.daily.temperature_2m_max[0]) + "°</span>";
      }).catch(function () {});
  }
  function deux(n) { return (n < 10 ? "0" : "") + n; }
  var demarrage = Date.now();
  function majHeure() {
    var d = new Date();
    $("#heure").innerHTML = JOURS[d.getDay()] + " " + d.getDate() + " " + MOIS[d.getMonth()] + "<b>" + deux(d.getHours()) + ":" + deux(d.getMinutes()) + "</b>";
    $("#mois").textContent = MOIS[d.getMonth()] + " " + d.getFullYear();
    if (d.getHours() === 4 && Date.now() - demarrage > 3600000) location.reload();
  }

  // ------------------------------------------------------------ taille : la scène 1920 x 1080 remplit l'écran
  function taille() {
    var w = window.innerWidth, h = window.innerHeight, r = window.devicePixelRatio || 1;
    echelle = Math.min(w / W, h / H) * r;
    canvas.width = Math.round(W * echelle); canvas.height = Math.round(H * echelle);
    var cw = canvas.width / r, ch = canvas.height / r, x = Math.round((w - cw) / 2);
    canvas.style.width = cw + "px"; canvas.style.height = ch + "px"; canvas.style.left = x + "px";
    scene.style.transform = "translate(" + x + "px,0) scale(" + (echelle / r) + ")";
  }
  window.addEventListener("resize", taille);

  // ------------------------------------------------------------ écran toujours allumé, copie hors ligne
  var verrou = null;
  function garderAllume() {
    if (!("wakeLock" in navigator) || verrou) return;
    navigator.wakeLock.request("screen").then(function (v) { verrou = v; v.addEventListener("release", function () { verrou = null; }); }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) garderAllume(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});

  // ------------------------------------------------------------ exemple (?demo) : vrais chiffres relevés le 20/12/2026 (gains inconnus : ·)
  var EXEMPLE = { date: new Date().toISOString(),
    nsd: { abonnes: 4183, gagnes_7j: null, vues_7j: 652, objectif: { cible: 10000, echeance: "2027-01-31" },
           par_jour: [{ vues: 25 }, { vues: 11 }, { vues: 14 }, { vues: 8 }, { vues: 254 }, { vues: 152 }, { vues: 241 }] },
    anora: { abonnes: 17065, gagnes_7j: null, objectif: { cible: 25000, echeance: "2027-01-31" } },
    business: { facture_mois: 0, encaisse_mois: 0, clients_actifs: 1, devis_attente: 1, demandes_site_7j: 1 } };

  // ------------------------------------------------------------ départ
  taille(); majHeure(); meteo(); garderAllume();
  setInterval(majHeure, 10000); setInterval(meteo, 15 * 60000); setInterval(charger, 5 * 60000);
  charger(); montrer(0);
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
