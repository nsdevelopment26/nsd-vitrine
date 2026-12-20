/* Écran NSD du PC Medion (20/12/2026), en vitrine jour et nuit.
   Quatre tableaux en rotation : la marque (coulée de peinture, logo, « From unseen to chosen. »), Instagram NSD,
   Instagram ANORA (même style que NSD), le business du mois. En bas, fixe : météo de Luxembourg et heure.
   Chiffres : fonction Pilotage « ecran-vitrine » toutes les 5 min (que des totaux), protégée par le code de l'écran,
   tapé une fois par Nelson et gardé dans le navigateur. Derniers chiffres gardés aussi : sans réseau, l'écran les montre.
   Pas de défilement automatique : la première page reste. On change de page en glissant du doigt (ou flèches),
   retour à la première page une minute après le dernier glissement.
   Alertes (lues chaque minute) : nouvelle demande client, paiement reçu, devis signé, palier de 100 abonnés NSD ou ANORA :
   carte plein écran, petit carillon et confettis. Tableau « meilleur reel de la semaine » pour NSD et ANORA.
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
      donnees = d; localStorage.setItem("ecran-donnees", JSON.stringify(d)); afficher(); traiterEvenements(d.evenements);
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
  // ---- gains de la semaine, tous réseaux : l'écran garde chaque jour son premier relevé (15 jours) et compare à J-7,
  // ou au plus ancien relevé tant qu'il n'a pas une semaine d'historique (« depuis le … »).
  var NOMS = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", x: "X" };
  function historique() {
    var h = {}; try { h = JSON.parse(localStorage.getItem("ecran-histo") || "{}"); } catch (x) {}
    var d = lux(maintenant()), jour = d.an + "-" + deux(d.mois + 1) + "-" + deux(d.jour);
    var n = donnees.nsd || {}, a = donnees.anora || {};
    if (!h[jour] && !DEMO) {
      h[jour] = { nsd: n.total, anora: a.total, tg: a.telegram };
      Object.keys(h).sort().slice(0, -15).forEach(function (k) { delete h[k]; });
      localStorage.setItem("ecran-histo", JSON.stringify(h));
    }
    var il7 = lux(maintenant() - 7 * 864e5), j7 = il7.an + "-" + deux(il7.mois + 1) + "-" + deux(il7.jour);
    var cles = Object.keys(h).filter(function (k) { return k >= j7 && k < jour; }).sort(), ref = cles.length ? h[cles[0]] : null;
    var depuis = ref && cles[0] > j7 ? "depuis le " + Number(cles[0].slice(8)) + " " + MOIS[Number(cles[0].slice(5, 7)) - 1] : "";
    function ecart(v, r) { return v != null && r != null ? v - r : null; }
    n.gagnes_total = ref ? ecart(n.total, ref.nsd) : null;
    a.gagnes_total = ref ? ecart(a.total, ref.anora) : null;
    var tg = ref ? ecart(a.telegram, ref.tg) : null;
    Array.prototype.forEach.call(document.querySelectorAll("[data-depuis]"), function (el) {
      el.textContent = ref ? depuis : "le calcul démarre aujourd'hui";
    });
    $("#tg-nouveaux").textContent = a.telegram == null ? "" : tg == null ? "membres du canal" :
      (tg > 0 ? "+" + nb.format(tg) + " nouveaux membres" : tg < 0 ? nb.format(tg) + " membres" : "aucun nouveau membre") + (depuis ? " " + depuis : " cette semaine");
  }
  function afficherReseaux() {
    ["nsd", "anora"].forEach(function (k) {
      var r = donnees[k] && donnees[k].reseaux, el = document.querySelector('[data-reseaux="' + k + '"]');
      if (!el) return;
      el.innerHTML = r ? Object.keys(r).map(function (n) {
        return '<span class="reseau ' + n + '">' + NOMS[n] + "<b>" + (r[n] == null ? "·" : nb.format(r[n])) + "</b></span>";
      }).join("") : "";
    });
  }
  function afficher() {
    if (!donnees) return;
    historique(); afficherReseaux();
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
      var jours = Math.max(1, Math.ceil((ech - maintenant()) / 864e5)), manque = Math.max(0, cible - c.abonnes);
      j.querySelector(".rempli").style.transform = "scaleX(" + Math.min(1, c.abonnes / cible).toFixed(3) + ")";
      var p = j.querySelectorAll("p span");
      p[0].textContent = "Objectif Instagram " + nb.format(cible) + " au " + ech.getDate() + " " + MOIS[ech.getMonth()];
      p[1].textContent = manque ? "encore " + nb.format(manque) + " · " + nb.format(Math.ceil(manque / jours)) + " par jour" : "objectif atteint";
    });
    var b = $("#barres-nsd"), pj = (donnees.nsd && donnees.nsd.par_jour) || [];
    var max = Math.max.apply(null, pj.map(function (x) { return x.vues || 0; }).concat([1]));
    b.innerHTML = pj.map(function (x) { return '<i style="height:' + Math.max(8, (x.vues || 0) / max * 100) + '%"></i>'; }).join("");
    ["nsd", "anora"].forEach(function (k) {
      var r = donnees[k] && donnees[k].meilleur_reel, el = document.querySelector('[data-reel="' + k + '"]');
      if (!el) return;
      el.querySelector(".vignette").style.backgroundImage = r && r.miniature ? 'url("' + r.miniature + '")' : "none";
      el.querySelector("p").textContent = r ? (r.legende || "(sans légende)") : "Pas encore de reel cette semaine";
      var vb = el.querySelector("b"), vues = r ? r.vues || 0 : 0, fv = function (n) { return nb.format(n) + " vues"; };
      if (!r) vb.textContent = "";
      else if (el.closest(".tableau.actif")) compter(vb, vues, fv);
      else { vb.textContent = fv(vues); vb.setAttribute("data-affiche", vues); }
      el.querySelector("small").textContent = r ? nb.format(r.partages || 0) + " partages · publié le " + jourCourt(r.publie_le) : "";
    });
    var bz = donnees.business || {}, ca = $(".tuile.ca");
    if (ca && bz.ca_ht_mois != null) {
      var obj = bz.objectif_ca || 15000;
      ca.querySelector(".rempli").style.transform = "scaleX(" + Math.min(1, bz.ca_ht_mois / obj).toFixed(3) + ")";
      $("#ca-reste").textContent = bz.ca_ht_mois >= obj ? "objectif " + euro.format(obj) + " atteint" : Math.round(bz.ca_ht_mois / obj * 100) + " % de " + euro.format(obj);
    }
    surveillerPaliers();
    var age = Math.round((maintenant() - new Date(donnees.date)) / 60000);
    $("#maj").textContent = DEMO ? "exemple" : age < 2 ? "chiffres à jour" : "chiffres d'il y a " + (age < 120 ? age + " min" : Math.round(age / 60) + " h");
  }

  // ------------------------------------------------------------ rotation des tableaux
  var tableaux = Array.prototype.slice.call(document.querySelectorAll(".tableau")), courant = 0;
  $("#points").innerHTML = tableaux.map(function () { return "<i></i>"; }).join("");
  var points = document.querySelectorAll("#points i");
  function montrer(n) {
    tableaux[courant].classList.remove("actif"); points[courant].classList.remove("actif");
    courant = n; var t = tableaux[n];
    // la page qui arrive rejoue tout : compteurs depuis zéro, jauge vidée puis remplie (animations CSS relancées par .actif)
    Array.prototype.forEach.call(t.querySelectorAll("[data-v], .reel b"), function (el) { el.setAttribute("data-affiche", 0); });
    Array.prototype.forEach.call(t.querySelectorAll(".rempli"), function (r) {
      r.style.transition = "none"; r.style.transform = "scaleX(0)"; void r.offsetWidth; r.style.transition = "";
    });
    t.classList.add("actif"); points[n].classList.add("actif");
    document.body.className = t.getAttribute("data-classe") || "";
    afficher();
    // pas de défilement automatique (Nelson, 20/12) : la première page reste ; ailleurs, retour à la première page
    // une minute après le dernier glissement.
    clearTimeout(minuteur);
    if (n !== 0) minuteur = setTimeout(function () { montrer(0); }, 60000);
  }
  var minuteur = null;
  window.__ecran = { montrer: montrer };   // contrôle des captures

  // glisser du doigt (écran tactile du Medion) ou flèches du clavier : page suivante / précédente.
  function aLaMain(sens) {
    if ($("#code").classList.contains("ouvert")) return;
    montrer((courant + sens + tableaux.length) % tableaux.length);
  }
  var x0 = null, y0 = null;
  document.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; });
  document.addEventListener("pointerup", function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) aLaMain(dx < 0 ? 1 : -1);
  });
  document.addEventListener("pointercancel", function () { x0 = null; });
  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") aLaMain(1); else if (e.key === "ArrowLeft") aLaMain(-1);
  });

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
  // Heure exacte : l'horloge du Medion peut être fausse (heure ou fuseau). On la recale sur l'en-tête Date
  // du serveur (lu avec version.txt, toutes les 5 min) et on affiche toujours l'heure de Luxembourg.
  var decalage = 0;
  function maintenant() { return Date.now() + decalage; }
  var FMT = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Luxembourg", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", weekday: "short", hourCycle: "h23" });
  var JSEM = { "dim.": 0, "lun.": 1, "mar.": 2, "mer.": 3, "jeu.": 4, "ven.": 5, "sam.": 6 };
  function lux(ms) {
    var o = {}; FMT.formatToParts(new Date(ms)).forEach(function (x) { o[x.type] = x.value; });
    return { an: +o.year, mois: +o.month - 1, jour: +o.day, h: +o.hour % 24, m: +o.minute, sem: JSEM[o.weekday] };
  }
  var demarrage = Date.now();
  function majHeure() {
    var d = lux(maintenant());
    $("#heure").innerHTML = JOURS[d.sem] + " " + d.jour + " " + MOIS[d.mois] + "<b>" + deux(d.h) + ":" + deux(d.m) + "</b>";
    $("#mois").textContent = MOIS[d.mois] + " " + d.an;
    if (d.h === 4 && Date.now() - demarrage > 3600000) location.reload();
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
    nsd: { abonnes: 4183, total: 4233, reseaux: { instagram: 4183, facebook: 13, tiktok: 37 }, gagnes_7j: null, vues_7j: 652, objectif: { cible: 10000, echeance: "2027-01-31" },
           meilleur_reel: { legende: "Comment la lumière transporte-t-elle vos informations dans d…", miniature: null, vues: 89, partages: 0, publie_le: "2026-12-20T07:00:32Z" },
           par_jour: [{ vues: 25 }, { vues: 11 }, { vues: 14 }, { vues: 8 }, { vues: 254 }, { vues: 152 }, { vues: 241 }] },
    anora: { abonnes: 16983, total: 18161, telegram: 3, reseaux: { instagram: 16983, tiktok: 1175, x: 3 }, gagnes_7j: null, objectif: { cible: 25000, echeance: "2027-01-31" } },
    business: { facture_mois: 0, ca_ht_mois: 0, objectif_ca: 15000, encaisse_mois: 0, clients_actifs: 1, devis_attente: 1, demandes_site_7j: 1 } };

  // ------------------------------------------------------------ compte à rebours (choisi par Nelson le 20/12) :
  // Nouvel an 2027, puis les objectifs du 31 janvier (10 000 NSD, 25 000 ANORA). Heures de Luxembourg, en UTC ici.
  var ECHEANCES = [
    { titre: "Nouvel an 2027", texte: "Bonne année 2027 !", quand: Date.UTC(2026, 11, 31, 23, 0) },
    { titre: "objectifs du 31 janvier", texte: "10 000 abonnés NSD · 25 000 ANORA", quand: Date.UTC(2027, 0, 31, 22, 59) }
  ];
  function rebours() {
    var t = maintenant(), a = ECHEANCES.filter(function (e) { return e.quand > t; });
    var e = a[0] || ECHEANCES[ECHEANCES.length - 1], r = Math.max(0, e.quand - t);
    $("#rebours-titre").textContent = e.titre;
    $("#rb-j").textContent = Math.floor(r / 864e5); $("#rb-h").textContent = deux(Math.floor(r / 36e5) % 24);
    $("#rb-m").textContent = deux(Math.floor(r / 6e4) % 60); $("#rb-s").textContent = deux(Math.floor(r / 1e3) % 60);
    var s = a[1], el = $("#rebours-suite");
    el.classList.toggle("vide", !s);
    if (s) { el.querySelector("p").textContent = "Ensuite : " + s.texte; el.querySelector("b").textContent = "dans " + Math.ceil((s.quand - t) / 864e5) + " jours"; }
  }
  setInterval(function () { if (tableaux[courant].classList.contains("rebours-t")) rebours(); }, 1000);
  rebours();

  // ------------------------------------------------------------ alertes : demande, paiement, devis signé, palier
  function jourCourt(iso) { var d = lux(new Date(iso).getTime()); return d.jour + " " + MOIS[d.mois]; }
  function heureDe(iso) { var d = lux(new Date(iso).getTime()); return deux(d.h) + "h" + deux(d.m); }
  var file = [], enCours = false;
  function alerter(sur, titre, texte, couleur) {
    file.push([sur, titre, texte, couleur]);
    if (!enCours) suivante();
  }
  function suivante() {
    var a = file.shift(); if (!a) { enCours = false; return; }
    enCours = true;
    var el = $("#alerte"), c = el.querySelector(".carte-alerte");
    el.querySelector(".sur").textContent = a[0]; el.querySelector("h2").textContent = a[1]; el.querySelector("p").textContent = a[2];
    c.style.background = a[3] || "";
    el.classList.add("ouverte"); carillon(); confettis();
    setTimeout(function () { el.classList.remove("ouverte"); setTimeout(suivante, 900); }, 18000);
  }
  // ce que l'écran a déjà vu (gardé dans le navigateur) : la première fois, on retient sans alerter
  var vu = {}; try { vu = JSON.parse(localStorage.getItem("ecran-vu") || "{}"); } catch (x) {}
  function retenir() { localStorage.setItem("ecran-vu", JSON.stringify(vu)); }
  var SOURCES = { formulaire: "par le formulaire du site", chat: "par le chatbot du site" };
  function traiterEvenements(ev) {
    if (!ev) return;
    var d = ev.demande, p = ev.paiement;
    if (d && vu.demande !== undefined && d.id !== vu.demande)
      alerter("Nouvelle demande client", "Nouvelle demande !", (d.type && d.type !== "Autre" ? d.type + " · " : "") + (SOURCES[d.source] || "par le site") + " · " + heureDe(d.cree_le), "#FFC531");
    if (p && vu.paiement !== undefined && p.id !== vu.paiement)
      alerter("Paiement reçu", euro.format(Number(p.montant || 0)), "encaissé le " + jourCourt(p.date), "#9EE6C8");
    if (vu.devis !== undefined && ev.devis_signes > vu.devis)
      alerter("Devis signé", "Devis signé !", "un client de plus pour NS Development", "#FF7EB9");
    vu.demande = d ? d.id : null; vu.paiement = p ? p.id : null; vu.devis = ev.devis_signes; retenir();
  }
  function surveillerPaliers() {
    if (DEMO) return;
    [["nsd", "NS Development", "#FFB18A"], ["anora", "ANORA", "#CDB8FF"]].forEach(function (k) {
      var c = donnees[k[0]], tot = c ? (c.total != null ? c.total : c.abonnes) : null; if (tot == null) return;
      var palier = Math.floor(tot / 100) * 100, cle = "paliertotal_" + k[0];   // total tous réseaux depuis le 20/12 (nouvelle clé : pas de fausse fête au passage)
      if (vu[cle] !== undefined && palier > vu[cle]) alerter(k[1] + " · tous réseaux", nb.format(palier) + " abonnés !", "nouveau palier franchi", k[2]);
      if (vu[cle] === undefined || palier > vu[cle]) { vu[cle] = palier; retenir(); }
    });
  }
  function lireEvenements() {
    var cle = localStorage.getItem("ecran-cle"); if (!cle || DEMO) return;
    fetch(API + "?evenements=1&cle=" + encodeURIComponent(cle), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d) traiterEvenements(d.evenements); }).catch(function () {});
  }

  // petit carillon (Chrome du Medion lancé avec la lecture automatique autorisée)
  var audio = null;
  function carillon() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.13;
        o.type = "triangle"; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.start(t); o.stop(t + 1);
      });
    } catch (x) {}
  }
  // confettis aux couleurs NSD, 4 s, 140 morceaux
  function confettis() {
    var cv = $("#confettis"), cx = cv.getContext("2d"), w = cv.width = innerWidth, h = cv.height = innerHeight;
    var COUL = ["#FFC531", "#FF4F1F", "#FF7EB9", "#9EE6C8", "#CDB8FF", "#FFB18A"], P = [];
    for (var i = 0; i < 140; i++) P.push({ x: w / 2 + (Math.random() - .5) * w * .3, y: h * .55, vx: (Math.random() - .5) * w * .018,
      vy: -(Math.random() * h * .028 + h * .01), r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, t: 6 + Math.random() * 8, c: COUL[i % 6] });
    var t0 = performance.now();
    (function pas(t) {
      var age = (t - t0) / 1000; cx.clearRect(0, 0, w, h);
      if (age > 4.5) return;
      P.forEach(function (p) {
        p.vy += h * .0009; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.max(0, 1 - Math.max(0, age - 3.5));
        cx.fillStyle = p.c; cx.strokeStyle = "#151515"; cx.lineWidth = 2;
        cx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2); cx.strokeRect(-p.t / 2, -p.t / 4, p.t, p.t / 2); cx.restore();
      });
      requestAnimationFrame(pas);
    })(t0);
  }
  window.__ecran.alerter = alerter;   // contrôle des captures
  window.__ecran.recaler = function () { verifierVersion(); };

  // ------------------------------------------------------------ nouvelle version publiée : l'écran se recharge seul
  // version.txt change à chaque publication ; vérifié toutes les 5 min (GitHub Pages garde ~10 min en cache).
  var version = null;
  function verifierVersion() {
    var t0 = Date.now();
    fetch("version.txt?t=" + t0, { cache: "no-store" }).then(function (r) {
      var srv = Date.parse(r.headers.get("Date") || "");
      if (srv) { decalage = srv + 500 - (t0 + Date.now()) / 2; majHeure(); }
      return r.ok ? r.text() : null;
    }).then(function (v) {
      if (!v) return; v = v.trim();
      if (version === null) version = v; else if (v !== version && !enCours) location.reload();
    }).catch(function () {});
  }

  // ------------------------------------------------------------ départ
  taille(); majHeure(); meteo(); garderAllume();
  setInterval(majHeure, 10000); setInterval(meteo, 15 * 60000); setInterval(charger, 5 * 60000); setInterval(lireEvenements, 60000); setInterval(verifierVersion, 5 * 60000); verifierVersion();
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
