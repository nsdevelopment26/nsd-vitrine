/* Purificateur d'air Govee, carte de la première page (25/12/2026) : indice d'air, filtre, marche/arrêt, modes.
   Passe par la fonction Pilotage « air-nsd » (source : medion/serveur/air-nsd), avec le code de l'écran. La clé Govee n'est jamais ici.
   Tant que la fonction n'est pas en place ou ne trouve pas d'appareil, la carte reste cachée et l'écran ne change pas.
   Tout en POST : sw.js ne garde que les GET, un vieil état ne peut donc pas passer pour l'état actuel. */
(function () {
  "use strict";
  var API = "https://atgykykesntvporvbvuf.supabase.co/functions/v1/air-nsd";
  var DEMO = /[?&]demo/.test(location.search);
  var EXEMPLE = { en_ligne: true, allume: true, air: 6, filtre: 87, mode: "3:0",
    modes: [{ id: "1:1", nom: "Doux" }, { id: "1:2", nom: "Moyen" }, { id: "1:3", nom: "Fort" }, { id: "3:0", nom: "Auto" }, { id: "5:0", nom: "Nuit" }] };
  var carte = document.querySelector("#air"), marche = carte.querySelector(".marche"), boutons = carte.querySelector(".modes"), note = carte.querySelector(".note");
  // Mots et couleurs du manuel du H7124 (vert, bleu, jaune, rouge). ECHELLE dit comment lire l'indice que Govee envoie :
  // "mesure" = particules, classées avec BORNES (probable, pas prouvé : le 26/12, voyant vert à l'indice 1, relevés entre 1 et 3 ; un indice au-dessus de 4 le prouverait ; seuils du capteur Govee H5106, à corriger si l'appli dit autre chose) ; "niveau" = 1 à 4, déjà classé par Govee.
  var ECHELLE = "mesure", BORNES = [35, 75, 115];
  var AVIS = [["Excellent", "vert"], ["Bon", "bleu"], ["Moyen", "jaune"], ["Mauvais", "rouge"]];
  function avis(v) {
    if (v == null || v < 0) return null;
    if (ECHELLE === "niveau") return AVIS[v - 1] || null;
    for (var i = 0; i < BORNES.length; i++) if (v <= BORNES[i]) return AVIS[i];
    return AVIS[3];
  }
  var etat = null, envoi = false, tour = 0, relecture = null;

  function demander(corps) {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 25000);
    return fetch(API, { method: "POST", cache: "no-store", signal: stop.signal,
      headers: { "Content-Type": "application/json", "x-ecran-cle": localStorage.getItem("ecran-cle") || "" }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.erreur || "erreur"); return d; }); })
      .finally(function () { clearTimeout(t); });
  }
  function dessiner(message) {
    if (!etat) return;
    var joignable = etat.en_ligne;
    carte.classList.add("visible");
    carte.classList.toggle("eteint", !etat.allume || !joignable);
    carte.querySelector(".indice b").textContent = etat.air == null || !joignable ? "·" : etat.air;
    var a = joignable && etat.allume ? avis(etat.air) : null, mot = carte.querySelector(".avis");
    mot.textContent = a ? a[0] : ""; mot.className = "avis" + (a ? " " + a[1] : "");
    carte.querySelector(".indice small").textContent = !joignable ? "purificateur hors ligne" : etat.air == null ? "indice non communiqué" : "plus bas = air plus pur";
    marche.textContent = etat.allume ? "Éteindre" : "Allumer";
    marche.disabled = envoi || !joignable;
    boutons.textContent = "";
    etat.modes.forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = m.nom; b.disabled = envoi || !joignable || !etat.allume;
      b.className = etat.allume && m.id === etat.mode ? "choisi" : "";
      b.onclick = function () { ordonner({ action: "mode", id: m.id }, { mode: m.id }); };
      boutons.appendChild(b);
    });
    note.textContent = message || (etat.filtre == null ? "" : "Filtre : " + etat.filtre + " % restant");
  }
  function lire() {
    if (DEMO) { etat = etat || EXEMPLE; dessiner(); return; }
    if (envoi || !localStorage.getItem("ecran-cle")) return;
    var n = ++tour;
    demander({ action: "etat" }).then(function (d) { if (n === tour) { etat = d; dessiner(); } })
      .catch(function () { if (n === tour && etat) { etat.en_ligne = false; dessiner("Connexion perdue, nouvel essai dans une minute"); } });
  }
  // le bouton change tout de suite ; si l'ordre échoue, retour à l'état d'avant. Relecture 5 s après (Govee a un peu de retard).
  function ordonner(ordre, changement) {
    if (envoi) return;
    var avant = etat; tour++;
    etat = Object.assign({}, etat, changement);
    if (DEMO) { dessiner(); return; }
    envoi = true; dessiner("Envoi…");
    demander(ordre).then(function () { envoi = false; dessiner(); }, function (e) {
      envoi = false; etat = avant; dessiner("Pas passé : " + (e.name === "AbortError" || e instanceof TypeError ? "connexion" : e.message));
    }).then(function () { clearTimeout(relecture); relecture = setTimeout(lire, 5000); });
  }
  marche.onclick = function () { ordonner({ action: "marche", valeur: !etat.allume }, { allume: !etat.allume }); };
  lire(); setInterval(lire, 60000);
})();
