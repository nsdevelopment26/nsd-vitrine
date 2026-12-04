/* =============================================================
   NS Development · fenêtre du concours « Devine le prix » (19/11/2026)
   Demande de Nelson : à la mise en ligne de la refonte, une fenêtre
   façon newsletter qui envoie les visiteurs du site jouer sur Instagram.

   - Visible seulement pendant le concours : du dimanche 29/11/2026 00:00
     au samedi 05/12/2026 23:59, heure de Luxembourg. Hors de ces dates,
     ce fichier ne fait rien (on peut le laisser en place après le 05/12).
   - Une seule fois par visiteur (fermée = plus jamais montrée).
   - Jamais sur les pages légales, la 404 ni la page du règlement.
   - Pour la tester hors période : ajouter ?concours=1 à l'adresse.
   ============================================================= */
(function () {
  var DEBUT = Date.parse('2026-11-29T00:00:00+01:00');
  var FIN = Date.parse('2026-12-05T23:59:59+01:00');
  var CLE = 'nsd-concours-2026-11-vu';
  // Le 29/11, dès la publication : remplacer par le lien direct de la vidéo du concours
  // (https://www.instagram.com/p/XXXX/), pour qu'un clic mène droit au jeu.
  var INSTA = 'https://www.instagram.com/nsdevelopment.lu/';

  var force = /[?&]concours=1\b/.test(location.search);
  var maintenant = Date.now();
  if (!force && (maintenant < DEBUT || maintenant > FIN)) return;
  var page = document.body && document.body.getAttribute('data-page');
  if (page === 'legal' || page === '404') return;
  if (!force) { try { if (localStorage.getItem(CLE)) return; } catch (e) {} }
  if (typeof HTMLDialogElement !== 'function') return;

  var FL = '<svg class="fl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  /* Textes de la fenêtre, selon la langue de la page (26/11/2026 : pages /lb/ /de/ /en/ /pt/).
     Le règlement n'existe qu'en français, qui fait foi : le lien le dit. */
  var TXT = {
    fr: { kick: 'Concours Instagram · jusqu\'au 5 décembre', titre: 'Devinez le prix, <em>gagnez un mois de marketing.</em>',
      lede: '1er prix : un mois de marketing offert (12 vidéos, vos réseaux gérés). 2e : trois vidéos et une heure de conseil. 3e : une vidéo et une heure de conseil. Et pour chaque participant, un mini-audit gratuit de son Instagram. Réservé aux commerces et indépendants du Luxembourg.',
      e1: 'Abonnez-vous à <b>@nsdevelopment.lu</b>', e2: 'Aimez la vidéo du concours', e3: 'Partagez-la en story en nous mentionnant',
      e4: 'Commentez une fois : <b>« Commerce, ville, prix »</b><br><small>ex. « Boulangerie Dupont, Esch, 700 € »</small>',
      go: 'Participer sur Instagram', bas: 'Gratuit, sans obligation d\'achat.', regl: 'Lire le règlement', fermer: 'Fermer' },
    lb: { kick: 'Instagram-Concours · bis de 5. Dezember', titre: 'Rot de Präis, <em>gewannt ee Mount Marketing.</em>',
      lede: '1. Präis: ee Mount Marketing geschenkt (12 Videoen, Är Netzwierker geréiert). 2.: dräi Videoen an eng Stonn Berodung. 3.: eng Video an eng Stonn Berodung. An all Participant kritt e gratis Mini-Audit vu sengem Instagram. Nëmme fir Geschäfter a Selbststänneger zu Lëtzebuerg.',
      e1: 'Abonnéiert <b>@nsdevelopment.lu</b>', e2: 'Gefält d\'Video vum Concours', e3: 'Deelt se an Ärer Story a mentionéiert eis',
      e4: 'Kommentéiert eng Kéier: <b>„Geschäft, Uertschaft, Präis“</b><br><small>z. B. „Bäckerei Dupont, Esch, 700 €“</small>',
      go: 'Op Instagram matmaachen', bas: 'Gratis, ouni Kafflicht.', regl: 'Reglement liesen (op Franséisch)', fermer: 'Zoumaachen' },
    de: { kick: 'Instagram-Gewinnspiel · bis 5. Dezember', titre: 'Raten Sie den Preis, <em>gewinnen Sie einen Monat Marketing.</em>',
      lede: '1. Preis: ein Monat Marketing geschenkt (12 Videos, Ihre Netzwerke betreut). 2.: drei Videos und eine Stunde Beratung. 3.: ein Video und eine Stunde Beratung. Dazu für jeden Teilnehmer ein kostenloses Mini-Audit seines Instagram-Kontos. Nur für Geschäfte und Selbstständige in Luxemburg.',
      e1: 'Folgen Sie <b>@nsdevelopment.lu</b>', e2: 'Liken Sie das Gewinnspiel-Video', e3: 'Teilen Sie es in Ihrer Story und markieren Sie uns',
      e4: 'Kommentieren Sie einmal: <b>„Geschäft, Ort, Preis“</b><br><small>z. B. „Bäckerei Dupont, Esch, 700 €“</small>',
      go: 'Auf Instagram mitmachen', bas: 'Kostenlos, ohne Kaufverpflichtung.', regl: 'Teilnahmebedingungen lesen (auf Französisch)', fermer: 'Schließen' },
    en: { kick: 'Instagram contest · until 5 December', titre: 'Guess the price, <em>win a month of marketing.</em>',
      lede: '1st prize: a free month of marketing (12 videos, your social media managed). 2nd: three videos and one hour of advice. 3rd: one video and one hour of advice. And every participant gets a free mini-audit of their Instagram. For shops and independents in Luxembourg only.',
      e1: 'Follow <b>@nsdevelopment.lu</b>', e2: 'Like the contest video', e3: 'Share it in your story and tag us',
      e4: 'Comment once: <b>“Business, town, price”</b><br><small>e.g. “Boulangerie Dupont, Esch, €700”</small>',
      go: 'Enter on Instagram', bas: 'Free, no purchase necessary.', regl: 'Read the rules (in French)', fermer: 'Close' },
    pt: { kick: 'Passatempo Instagram · até 5 de dezembro', titre: 'Adivinhe o preço, <em>ganhe um mês de marketing.</em>',
      lede: '1.º prémio: um mês de marketing oferecido (12 vídeos, as suas redes geridas). 2.º: três vídeos e uma hora de consultoria. 3.º: um vídeo e uma hora de consultoria. E cada participante recebe uma mini-auditoria gratuita do seu Instagram. Reservado a comércios e independentes do Luxemburgo.',
      e1: 'Siga <b>@nsdevelopment.lu</b>', e2: 'Goste do vídeo do passatempo', e3: 'Partilhe-o na sua story e mencione-nos',
      e4: 'Comente uma vez: <b>«Negócio, localidade, preço»</b><br><small>ex. «Boulangerie Dupont, Esch, 700 €»</small>',
      go: 'Participar no Instagram', bas: 'Grátis, sem obrigação de compra.', regl: 'Ler o regulamento (em francês)', fermer: 'Fechar' }
  };
  var t = TXT[document.documentElement.lang] || TXT.fr;

  function construire() {
    var d = document.createElement('dialog');
    d.className = 'concours-pop';
    d.setAttribute('aria-labelledby', 'ccTitre');
    d.innerHTML =
      '<button type="button" class="cc-fermer" aria-label="' + t.fermer + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<p class="cc-kick">' + t.kick + '</p>' +
      '<h2 id="ccTitre">' + t.titre + '</h2>' +
      '<p class="cc-lede">' + t.lede + '</p>' +
      '<ol class="cc-etapes">' +
        '<li><span>' + t.e1 + '</span></li>' +
        '<li><span>' + t.e2 + '</span></li>' +
        '<li><span>' + t.e3 + '</span></li>' +
        '<li><span>' + t.e4 + '</span></li>' +
      '</ol>' +
      '<a class="btn cc-go" href="' + INSTA + '" target="_blank" rel="noopener">' + t.go + ' ' + FL + '</a>' +
      '<p class="cc-bas">' + t.bas + ' <a href="' + (window.NS_RACINE || '') + 'concours.html">' + t.regl + '</a></p>';
    document.body.appendChild(d);

    function fermer() {
      try { localStorage.setItem(CLE, '1'); } catch (e) {}
      if (d.open) d.close();
    }
    d.querySelector('.cc-fermer').addEventListener('click', fermer);
    d.querySelector('.cc-go').addEventListener('click', function () { try { localStorage.setItem(CLE, '1'); } catch (e) {} });
    d.addEventListener('close', function () { try { localStorage.setItem(CLE, '1'); } catch (e) {} });
    d.addEventListener('click', function (e) { if (e.target === d) fermer(); });   // clic sur le voile
    if (window.nsRetranslate) { try { window.nsRetranslate(); } catch (e) {} }
    return d;
  }

  var montre = false;
  function montrer() {
    if (montre) return;
    // Pas par-dessus une autre fenêtre ouverte (fiche projet, menu mobile).
    if (document.querySelector('dialog[open]') || document.documentElement.classList.contains('menu-ouvert')) {
      setTimeout(montrer, 4000); return;
    }
    montre = true;
    window.removeEventListener('scroll', auDefilement);
    var d = construire();
    d.showModal();
    d.querySelector('.cc-go').focus({ preventScroll: true });
  }
  function auDefilement() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0 && scrollY / h > 0.35) montrer();
  }
  function demarrer() {
    setTimeout(montrer, force ? 600 : 9000);
    window.addEventListener('scroll', auDefilement, { passive: true });
  }
  if (document.readyState === 'complete') demarrer();
  else window.addEventListener('load', demarrer);
})();
