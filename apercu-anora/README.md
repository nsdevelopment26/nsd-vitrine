# ANORA AGENCY · site one-page

Site de l'agence ANORA AGENCY (management de créatrices), lien en bio d'Instagram et TikTok @anora.lu.
Créé le 17/12/2026. Contenu en anglais, DA de la grille Instagram (`marketing/anora-agency/instagram-3x1/construire-grille.py`).

- `index.html` : one-page (hero plein écran, services, éventail de couvertures, process, discrétion, appel).
- `apply.html` : candidature en 4 étapes, 10 langues (`i18n.js`), envoyée directement dans le Google Forms
  « ENVIE DE DEVENIR CRÉATRICE DE CONTENU ? » (id public `1FAIpQLSeBm1EmQGHxyCij71jIV6C6Oo8cg5Fvvi3m8SyyZS5wNvLaQA`).
  Les réponses arrivent dans l'onglet Réponses du formulaire, réponses à choix en français, avec la langue utilisée
  en tête du dernier champ. **Si une question du Google Forms change, recopier les `entry.` dans `apply.js`**
  (les relire dans `FB_PUBLIC_LOAD_DATA_` de la page viewform) : un choix qui ne correspond plus fait échouer l'envoi
  sans message (envoi `no-cors`).
- Images : versions WebP des rendus IA Higgsfield (jamais les `mains-*` ni `cov-mains`, jamais VOGUE).

## En ligne

Provisoire : https://nsdevelopment26.github.io/nsd-vitrine/apercu-anora/ (dossier `apercu-*` épargné par
`publier-vitrine.command`). Republier : `rsync -a --delete sites-web/anora-agency/ ~/.nsd-vitrine-publication/apercu-anora/`
puis commit + push dans `~/.nsd-vitrine-publication`. Cache GitHub 10 min, monter les `?v=` des CSS/JS.

Le jour où anora.lu est acheté : remettre `<link rel="canonical" href="https://anora.lu/">`, l'URL dans le JSON-LD,
et passer les `og:image` sur le domaine.
