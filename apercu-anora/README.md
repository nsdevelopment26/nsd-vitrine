# ANORA AGENCY · site one-page

Site de l'agence ANORA AGENCY (management de créatrices), lien en bio d'Instagram et TikTok @anora.lu.
Créé le 17/12/2026. Contenu en anglais, DA de la grille Instagram (`marketing/anora-agency/instagram-3x1/construire-grille.py`).

- `index.html` : one-page (hero plein écran, services, éventail de couvertures, process, discrétion, appel).
- `apply.html` : candidature en 4 étapes, 10 langues (`i18n.js`). **Aucun service tiers** (décision de Nelson, 17/12/2026,
  Google Forms écarté) : sur anora.lu, la page envoie en JSON à `candidature.php` (même dossier), qui contrôle les réponses
  (18 ans minimum, champs obligatoires, pot de miel, 5 envois par heure et par IP), garde une copie dans
  `../anora-candidatures/candidatures.jsonl` (hors du dossier public) puis envoie un mail à hello@anora.lu
  via `inc/smtp.php` (SMTP Visual Online, sans bibliothèque).
  Ailleurs (GitHub Pages, pas de PHP), la dernière étape copie les réponses et ouvre un message privé Instagram @anora.lu.
- Mail : hello@anora.lu = alias VO vers anoraagenccylu@gmail.com ; envoi@anora.lu = boîte VO d'envoi (SMTP).
  Réglages dans `anora-config.php`, un niveau AU-DESSUS de httpdocs (modèle : `anora-config.exemple.php`, sans secret).
- Images : versions WebP des rendus IA Higgsfield (jamais les `mains-*` ni `cov-mains`, jamais VOGUE).

## En ligne

Provisoire : https://nsdevelopment26.github.io/nsd-vitrine/apercu-anora/ (dossier `apercu-*` épargné par
`publier-vitrine.command`). Republier : `rsync -a --delete sites-web/anora-agency/ ~/.nsd-vitrine-publication/apercu-anora/`
puis commit + push dans `~/.nsd-vitrine-publication`. Cache GitHub 10 min, monter les `?v=` des CSS/JS.

Le jour où anora.lu est acheté (Visual Online, hébergé sur le Plesk comme nsdevelopment.lu) :
1. alias hello@ → anoraagenccylu@gmail.com et boîte envoi@ ; 2. déposer le dossier dans httpdocs, `anora-config.php` au-dessus ;
3. tester une vraie candidature de bout en bout ; 4. remettre `<link rel="canonical" href="https://anora.lu/">`, l'URL dans le JSON-LD,
et passer les `og:image` sur le domaine.
