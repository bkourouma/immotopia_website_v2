---
type: rapport-seo
site: "immotopia.cloud"
nom: "ImmoTopia"
date: 2026-12-18
source: audit-chantier
auteur: "Claude (Sonnet) — recherche référencement IA du 2026-12-18"
recommandations: 10
priorite_haute: 4
priorite_moyenne: 4
priorite_basse: 2
---

# Rapport SEO · immotopia.cloud · 18 décembre 2026

> Audit du site ImmoTopia pour la visibilité dans les assistants IA (ChatGPT, Gemini, Perplexity, Copilot), fait le 18 décembre 2026 à partir du code du dépôt (vérifié) et d'un relevé externe (recherches web faites depuis les États-Unis, non recoupées). Rapport figé.

## Sommaire

1. Synthèse
2. Chiffres clés
3. Plan d'action
4. Analyse page par page
5. Site entier
6. Concurrence et objectifs
7. Mots-clés proposés
8. Annexes
9. Méthode et limites

## 1. Synthèse

ImmoTopia est le mieux placé des quatre sites de l'éditeur : domaine propre, prix publiés, comparatif, questions fréquentes, version anglaise, blog daté (relevé externe, confirmé par le code). Sa technique est saine : les robots IA sont autorisés et le texte est dans le HTML (code et relevé).

Ce qui limite sa visibilité est hors du site. Sur la recherche « logiciel gestion immobilière Côte d'Ivoire », ImmoTopia ressort par sa fiche Slashdot et non par son propre site (relevé externe). Les fiches tierces n'ont aucun avis client, et deux erreurs y figurent (éditeur « fondé en 2024 », disponibilité aux États-Unis sur Capterra).

Dans le code, trois écarts réels : l'éditeur n'était pas déclaré comme la même entité que sur allianceconsultants.net ; le plan de site donnait la date de lecture à 190 pages sur 207 ; la base de connaissances de l'assistant décrivait CliniquePro comme un logiciel pour cliniques ophtalmologiques. Cette pull request corrige les trois.

Les trois actions les plus rentables restent à la main du propriétaire : corriger les fiches tierces, obtenir de vrais avis clients, obtenir un article de presse. Les données structurées ont peu d'effet mesuré sur les IA : cette pull request vise la cohérence et la recherche classique, pas une promesse de résultat.

## 2. Chiffres clés

Constats chiffrés de l'audit (pas de période Search Console utilisée).

| Constat | Valeur | Origine |
|---|---|---|
| Pages dans le plan de site | 207 | code (vérifié) et relevé externe |
| Pages avec la date de lecture comme `lastModified` | 190 (accueil, tarifs, comparatif, contact, outils, versions, 8 outils, FAQ, 16 pages thématiques, wiki), chiffre du relevé externe | code (vérifié) |
| Pages avec une date réelle avant la correction | guides, blog (FR et EN), événements publiés | code (vérifié) |
| Texte présent sans JavaScript | oui, environ 2 300 mots sur l'accueil | relevé externe |
| Robots IA : réponse réelle | 200 pour GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Bingbot | relevé externe |
| Fiches tierces | Capterra, GetApp, Slashdot, SoftwareFinder, SaaSworthy | relevé externe |
| Avis clients sur ces fiches | 0 | relevé externe |
| Articles de presse | 0 trouvé | relevé externe |

## 3. Plan d'action

| N° | Priorité | Action | Recommandation | Page | Effort | Section |
|---|---|---|---|---|---|---|
| R1 | Haute | Déclarer l'éditeur comme une seule entité | Fait dans cette pull request | toutes les pages (données structurées) | petit | 5 |
| R2 | Haute | Dates réelles dans le plan de site | Fait dans cette pull request | /sitemap.xml | moyen | 5 |
| R3 | Haute | Corriger les fiches tierces | À la main du propriétaire | comparateurs | petit | 6 |
| R4 | Haute | Obtenir de vrais avis clients | À la main du propriétaire | Capterra, Google | moyen | 6 |
| R5 | Moyenne | Montrer la raison sociale dans les mentions légales | Fait dans cette pull request | /mentions-legales | petit | 4.1 |
| R6 | Moyenne | Corriger la description de CliniquePro dans l'assistant | Fait dans cette pull request | assistant | petit | 5 |
| R7 | Moyenne | Vérifier le site dans Bing Webmaster Tools, IndexNow | À la main du propriétaire | site entier | petit | 5 |
| R8 | Moyenne | Chercher une mention de presse | À la main du propriétaire | presse | important | 6 |
| R9 | Basse | Distinguer ImmoTopia des noms proches | À décider | accueil, fiches | moyen | 6 |
| R10 | Basse | Search Console : fonctions IA et rapport « IA générative » | À la main du propriétaire | Search Console | petit | 5 |

## 4. Analyse page par page

### 4.1 https://immotopia.cloud/mentions-legales (et /en/mentions-legales)

- **Constat (code, vérifié)** : la page ne citait que « Alliance Consultants », nom d'usage. La raison sociale (Alliance Computer Consultants) et l'année de création (2003) n'apparaissaient nulle part sur le site.
- **Diagnostic** : un robot ne pouvait pas relier le nom d'usage à la raison sociale que portent les fiches tierces.

#### R5 · Montrer la raison sociale dans les mentions légales

- **Type** : Priorité moyenne · Ajouter du contenu · effort petit
- **Page** : /mentions-legales et /en/mentions-legales
- **Mots-clés visés** : aucun

Fait dans cette pull request : « édité par Alliance Consultants (raison sociale : Alliance Computer Consultants), éditeur de logiciels depuis 2003, Abidjan, Côte d'Ivoire », et la version anglaise. La date « Dernière mise à jour » passe au 18 décembre 2026, car le contenu change.

### 4.2 https://immotopia.cloud/ (accueil)

- **Constat (code, vérifié)** : le bloc `Organization` d'ImmoTopia déclarait un `parentOrganization` écrit en ligne (nom, site, RCCM, compte contribuable), sans `@id`, sans raison sociale, sans date de création, sans profils.
- **Constat (code)** : ImmoTopia lui-même n'a aucun profil officiel connu : aucun `sameAs` n'est ajouté sur ImmoTopia.

#### R1 · Déclarer l'éditeur comme une seule entité

- **Type** : Priorité haute · Technique · effort petit
- **Page** : toutes les pages (le bloc `Organization` est émis par la mise en page commune)
- **Mots-clés visés** : aucun

Fait dans cette pull request : `parentOrganization` porte désormais `@id` `https://allianceconsultants.net#organization`, `legalName` et `alternateName` « Alliance Computer Consultants », `foundingDate` 2003 et les quatre profils (LinkedIn, Facebook, YouTube, X). Les identifiants RCCM et compte contribuable sont conservés. Les valeurs vivent dans `src/lib/site.ts` (objet `legal`) et reprennent celles publiées par allianceconsultants.net.

Limite : l'identifiant d'entité est celui que le site Alliance émet aujourd'hui, sans barre oblique avant `#`. À garder identique des deux côtés si l'un change.

## 5. Site entier

### Technique

- **Robots et rendu** (relevé externe) : robots IA autorisés, texte présent sans JavaScript, pas de pare-feu bloquant. Rien à débloquer.
- **Plan de site** (code, vérifié) : `src/app/sitemap.ts` mettait `lastModified: now` sur 190 pages sur 207. Les événements, guides et articles du blog avaient déjà des dates réelles.

#### R2 · Dates réelles dans le plan de site

- **Type** : Priorité haute · Technique · effort moyen
- **Page** : nouvelle page ou site entier
- **Mots-clés visés** : aucun

Fait dans cette pull request :

- `src/lib/dates.ts` : table de dates tenues à la main pour les pages fixes (accueil, tarifs, comparatif, contact, outils, FAQ, mentions légales, confidentialité, les 8 outils), avec la règle « changer la date seulement quand le contenu change vraiment ». Valeur de départ : date du dernier commit qui a touché le fichier de la page.
- `/versions` : date de la version la plus récente de `releases.ts`.
- `/evenements` : date de mise à jour la plus récente des événements publiés, rien s'il n'y en a pas.
- Pages thématiques (16) et wiki (plusieurs centaines de pages) : plus de `lastModified`. Aucune date fiable par page, et la tenir à la main serait irréaliste.
- Test `tests/unit/sitemap-dates.test.ts` : la table ne dépend pas de l'horloge (horloge simulée à deux dates), ne contient pas de date future, et le code du plan de site ne contient ni `new Date()` sans argument ni `now`.

Limite : les dates de départ sont celles du dernier commit sur le fichier de la page, pas une relecture du contenu. Une page dont le texte vit dans un fichier partagé (`content.ts`, `tools.ts`) peut avoir changé sans que sa date bouge. À relire.

### Assistant de l'entreprise

#### R6 · Corriger la description de CliniquePro dans l'assistant

- **Type** : Priorité moyenne · Réécrire · effort petit
- **Page** : `src/lib/assistant/knowledge.md` (vers la ligne 518)
- **Mots-clés visés** : aucun

Fait dans cette pull request : « gestion de clinique ophtalmologique » devient « logiciel de gestion pour cliniques, centres de santé privés et cabinets médicaux, toutes spécialités ». Ce n'est plus vrai depuis octobre 2026 (décision du propriétaire). Rien d'autre n'a été modifié dans ce fichier.

### Bing et Google (non contrôlé)

#### R7 · Vérifier le site dans Bing Webmaster Tools et activer IndexNow

- **Type** : Priorité moyenne · Technique · effort petit
- **Page** : site entier
- **Mots-clés visés** : aucun

À la main du propriétaire. Bing alimente Copilot et, selon plusieurs études, une partie de ChatGPT. Non contrôlé par ce relevé.

#### R10 · Search Console : fonctions IA et rapport « IA générative »

- **Type** : Priorité basse · Technique · effort petit
- **Page** : site entier
- **Mots-clés visés** : aucun

À la main du propriétaire : vérifier que le réglage des fonctions IA est sur « inclus » et ouvrir le rapport « IA générative ».

## 6. Concurrence et objectifs

Tout vient du relevé externe, non recoupé.

- **Fiches tierces** : Capterra, GetApp, Slashdot, SoftwareFinder, SaaSworthy. Sur la recherche « logiciel gestion immobilière Côte d'Ivoire », ImmoTopia ressort par sa fiche Slashdot et non par son site. Les IA citent ce que d'autres pages disent de la marque : c'est le levier principal.
- **Erreurs sur les fiches** : l'éditeur y est « fondé en 2024 » alors que tous les sites indiquent 2003 ; la fiche Capterra indique une disponibilité aux États-Unis.
- **Avis clients** : aucun, sur toutes les fiches.
- **Presse** : aucun article trouvé.
- **Noms proches** : Immoko, Izimmo.

#### R3 · Corriger les fiches tierces

- **Type** : Priorité haute · Technique · effort petit
- **Page** : fiches Capterra, GetApp, Slashdot, SoftwareFinder, SaaSworthy
- **Mots-clés visés** : « logiciel gestion immobilière Côte d'Ivoire »

À la main du propriétaire : remplacer « fondée en 2024 » par 2003, la disponibilité « États-Unis » par la Côte d'Ivoire, et reprendre la même description courte partout, avec le nom d'usage et la raison sociale.

#### R4 · Obtenir de vrais avis clients

- **Type** : Priorité haute · Ajouter du contenu · effort moyen
- **Page** : Capterra, Google
- **Mots-clés visés** : aucun

À la main du propriétaire : demander à cinq à dix clients de laisser un avis réel. Aucun avis n'est à écrire ni à acheter. Aucune expérience ne montre qu'un avis fait gagner des recommandations : c'est un signal parmi d'autres.

#### R8 · Chercher une mention de presse

- **Type** : Priorité moyenne · Ajouter du contenu · effort important
- **Page** : presse locale et panafricaine
- **Mots-clés visés** : aucun

À la main du propriétaire : le rapport de recherche cite Agence Ecofin, CIO Mag, Fraternité Matin, Abidjan.net, Financial Afrik. Un article repris pèse plus que plusieurs communiqués.

#### R9 · Distinguer ImmoTopia des noms proches

- **Type** : Priorité basse · Réécrire · effort moyen
- **Page** : accueil, fiches tierces
- **Mots-clés visés** : « ImmoTopia »

Décision du propriétaire : la phrase de description courte qui nomme ImmoTopia, son éditeur et son pays devrait être la même partout. Non fait dans cette pull request : pas de texte validé.

## 7. Mots-clés proposés

Rien à signaler. Cette pull request ne propose aucun nouveau mot-clé.

## 8. Annexes

- Fichiers lus dans le code : `src/lib/site.ts`, `src/components/json-ld.tsx`, `src/app/sitemap.ts`, `src/lib/releases.ts`, `src/lib/blog.ts`, `src/lib/guides.ts`, `src/lib/landings.ts`, `src/lib/tools.ts`, `src/lib/wiki/`, `src/app/[lang]/mentions-legales/page.tsx`, `src/lib/assistant/knowledge.md`.
- Adresse : ville et pays seulement (aucune rue publiée). À fournir par le propriétaire si une adresse complète doit figurer.
- Identité de l'éditeur reprise de allianceconsultants.net : nom d'usage Alliance Consultants, raison sociale Alliance Computer Consultants, création 2003, quatre profils officiels.

## 9. Méthode et limites

- Code : lu sur `origin/main` du 18 décembre 2026. Vérifié par lecture, `npm test` (175 tests réussis) et `eslint`. Le plan de site lui-même n'est pas exécuté par le test : il n'est pas importable sous `node --test` (alias `@/`), il est donc contrôlé par la table de dates et par une lecture de son code source.
- Relevé externe : recherches web faites depuis les États-Unis, non recoupées ; les résultats vus depuis Abidjan peuvent différer.
- Non vérifié : le rendu en production, les données structurées validées par un outil externe, Bing Webmaster Tools, l'état réel de l'indexation.
- Aucune promesse de résultat : les données structurées ont peu d'effet mesuré sur les IA, et le levier principal est hors du site.
