---
type: rapport-seo
site: "immotopia.cloud"
nom: "ImmoTopia"
date: 2026-12-21
source: audit-chantier
auteur: "Claude (Sonnet) — lot 0, cartographie et diagnostic de la cannibalisation"
recommandations: 12
priorite_haute: 6
priorite_moyenne: 4
priorite_basse: 2
---

# Rapport SEO · immotopia.cloud · 21 décembre 2026 · cannibalisation

> Audit en lecture seule : aucune modification du code. Les constats « code » viennent de `origin/main` (commit 9c37a71, celui qui est en production) ; les constats « site » viennent d'un parcours du site en ligne le 21/12 (219 adresses du plan de site, titres, balises, liens). Les positions viennent du relevé Search Console du 21/12 fourni par le chef de lot : elles n'ont pas pu être vérifiées ici.
>
> **Attention : la copie de travail `seo-lot-0` est en retard de 59 fichiers sur `origin/main`** (elle part de cbdbfc6). Les lots de correction doivent d'abord se mettre à niveau sur `origin/main`, sinon ils éditent d'anciens titres (par exemple l'ancien title du hub ou de la page promoteur).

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

Google alterne les pages classées parce que **les pages cibles sont les moins liées du site** : chaque page thématique reçoit entre 4 et 35 liens internes (hub immobilier : 11, syndic : 15, patrimoine : 5, promoteur : 7, meilleur : 4), alors que les pages « généralistes » reçoivent un lien depuis presque toutes les pages (198 sur 219) via le menu et le pied de page : `/tarifs` 1 093 liens, `/wiki` 687, `/comparatif` 432, `/outils` 211. **Aucune des six pages cibles n'est dans le menu ni dans le pied de page.** Google retient donc les pages d'autorité interne (outils, wiki) au lieu des cibles.

Cinq causes, par ordre d'effet probable :

1. **Maillage** : pas de lien global vers les cibles (R2) ; les pages wiki et outils n'envoient aucun lien vers elles (aucune page hors wiki ne lie `/wiki/maintenance` ni `/wiki/biens-et-patrimoine`, et ces deux pages ne lient aucune cible).
2. **Titles dupliqués** : les cinq pages de domaine du wiki reprennent presque mot pour mot le title d'une page thématique (ex. `/wiki/syndic-copropriete` : « Logiciel de syndic de copropriété en Côte d'Ivoire », contre « Logiciel syndic de copropriété en Côte d'Ivoire » pour la cible). La matrice dit pourtant que le wiki ne vise pas ces mots-clés (R4).
3. **Retitrage du hub le 30/11** (commit 22fcac3) : « gestion immobilière » a été retiré du title et du H1 de `/logiciel-immobilier-cote-divoire` pour viser « logiciel immobilier ». Le mot-clé « logiciel de gestion immobilière côte d'ivoire » était alors 1er-2e ; il est 5e le 14/12, 8e le 21/12 ; « logiciel immobilier côte d'ivoire » n'a gagné que 3 places (14 vers 11). Un seul title ne peut pas viser les deux (R3, R9).
4. **`/en/outils`** : page réellement anglaise, hreflang corrects (voir 4.1) ; elle n'a aucune raison thématique de ressortir sur ces requêtes (zéro mot « logiciel », « syndic », « gestion locative » dans sa page). Elle sert de « page par défaut » parce qu'elle est la mieux liée du site anglais (55 liens, dont 42 du menu et du pied de page) et que son title dit « property management … Côte d'Ivoire ». Même constat pour `/outils` en français dont le title dit « gestion locative en Côte d'Ivoire » (R5).
5. **URL héritées redirigées vers l'accueil** : `/pour-qui/gestionnaires-locatifs` répond 301 vers `/` (vérifié par `curl`). Google la garde en résultats parce qu'une redirection vers une page sans rapport n'est pas retenue. L'ancienne page s'intitulait « Solution pour gestionnaires locatifs en Côte d'Ivoire | ImmoTopia » : sa destination naturelle est la page de gestion locative (R1).

Décisions proposées : une page par mot-clé comme dans la matrice, avec **« logiciel immobilier côte d'ivoire » (générique) confié à l'accueil** et **« gestion immobilière » au hub**, sans nouveau retitrage des pages syndic, promoteur, patrimoine, gestion locative et meilleur (pas de changement de title : les titres ont déjà été changés cinq fois en six semaines, ce qui entretient l'instabilité).

## 2. Chiffres clés

| Indicateur | Valeur | Source |
| --- | --- | --- |
| Adresses du plan de site parcourues | 219 (dont 25 en /en) | site |
| Liens internes entrants (hors lien de la page vers elle-même), nombre de pages sources | | site |
| `/tarifs` | 1 093 · 198 pages | site |
| `/outils` (FR) | 211 · 198 pages (199 du menu ou du pied de page) | site |
| `/en/outils` | 55 · 21 pages (42 du menu ou du pied de page) | site |
| `/gestion-locative-cote-divoire` | 35 · 22 pages | site |
| `/logiciel-syndic-copropriete-cote-divoire` | 15 · 11 pages | site |
| `/logiciel-immobilier-cote-divoire` (hub) | 11 · 9 pages | site |
| `/logiciel-promoteur-immobilier-cote-divoire` | 7 · 4 pages | site |
| `/logiciel-gestion-patrimoine-immobilier-cote-divoire` | 5 · 3 pages | site |
| `/meilleur-logiciel-immobilier-cote-divoire` | 4 · 4 pages | site |
| `/wiki/maintenance` | 25 · 15 pages (toutes dans le wiki) | site |
| `/wiki/biens-et-patrimoine` | 43 · 23 pages (toutes dans le wiki) | site |
| Pages thématiques liées depuis le menu ou le pied de page | 0 sur 15 | code |
| Liens de l'accueil vers une page cible | 1 (gestion locative, par une carte) | site |

## 3. Plan d'action

| N° | Priorité | Action | Recommandation | Page | Effort |
| --- | --- | --- | --- | --- | --- |
| R1 | Haute | technique | Redirections 301 précises des anciennes URL `/pour-qui/*` et `/fonctionnalites/*` | `next.config.ts` (chemin protégé) | petit |
| R2 | Haute | ajouter | Mettre les six pages cibles dans le menu « Produit » et le pied de page | `src/lib/content.ts` | petit |
| R3 | Haute | réécrire | Rendre « gestion immobilière » au title et au H1 du hub | `/logiciel-immobilier-cote-divoire` | petit |
| R4 | Haute | réécrire | Retitrer les six pages de domaine du wiki qui dupliquent les cibles | `src/lib/wiki/*.ts` | moyen |
| R5 | Haute | réécrire | Retitrer et recentrer `/outils` et `/en/outils`, avec liens vers les cibles | `/outils`, `/en/outils` | moyen |
| R6 | Haute | réécrire | Title, H1, description de `/tarifs` sur « prix du logiciel immobilier » | `/tarifs` | petit |
| R7 | Moyenne | ajouter | Liens contextuels avec ancre exacte, du wiki et des pages thématiques vers les cibles | wiki, landings | moyen |
| R8 | Moyenne | ajouter | Renforcer `/meilleur-logiciel-immobilier-cote-divoire` (liens entrants, ancres) | meilleur | petit |
| R9 | Moyenne | décision | Confier « logiciel immobilier côte d'ivoire » à l'accueil | `/` | petit |
| R10 | Moyenne | ajouter | Lien « syndic » depuis l'outil de répartition des charges | `/outils/repartition-charges-copropriete` | petit |
| R11 | Basse | réécrire | Mettre la matrice à jour et suivre la bonne page par mot-clé | `docs/seo/matrice-mots-cles.md` | petit |
| R12 | Basse | technique | Vérifier dans Search Console après déploiement (langue, URL Inspection) | Search Console | petit |

## 4. Analyse page par page

### 4.1 Rôle exact de `/en/outils`

- **Constat (site, vérifié)** : page anglaise réelle. `<html lang="en">`, title « Free property management tools for Côte d'Ivoire » (49 caractères), H1 « The property manager's toolbox. », H2 « Simple tools, ready to use right away », description en anglais, 8 fiches d'outils en anglais, menu et pied de page en anglais. Aucun texte français (hors nom de l'URL des outils).
- **Constat (site, vérifié)** : canonique `https://immotopia.cloud/en/outils` ; hreflang `fr=/outils`, `en=/en/outils`, `x-default=/outils` : corrects et réciproques (fonction `alternates()` de `src/lib/i18n.ts`, pages `src/app/[lang]/outils/page.tsx`). Présente dans le plan de site avec ses alternates.
- **Constat (site)** : la version française `/outils` a le même gabarit ; son title « Outils gratuits de gestion locative en Côte d'Ivoire » **contient le mot-clé de la requête 2** (« gestion locative en Côte d'Ivoire »), et l'anglais « property management … Côte d'Ivoire » en est l'équivalent. C'est la seule page hors cibles dont le title vise ce thème.
- **Diagnostic** : ce n'est pas un défaut technique (langue ou hreflang). La page remonte pour des requêtes françaises parce qu'elle est (a) très liée (menu « Ressources » de toutes les pages anglaises), (b) intitulée « gestion/management … Côte d'Ivoire », (c) en concurrence avec des cibles faiblement liées. Elle n'a pas de contenu qui réponde à « logiciel syndic », « logiciel promoteur » : un internaute francophone y rebondit. Hypothèse non vérifiable ici : Google affiche parfois `/en/outils` à la place de `/outils` malgré hreflang ; à contrôler en R12.
- **Recommandation** : voir R5. Ne pas passer la page en `noindex` (elle porte la découvrabilité des 8 outils en anglais), ne pas la retirer des hreflang.

### 4.2 Requête 1 · « logiciel promoteur immobilier côte d'ivoire »

| Page | Rôle | Title | H1 | Liens entrants |
| --- | --- | --- | --- | --- |
| `/logiciel-promoteur-immobilier-cote-divoire` | **cible** | « Logiciel promoteur immobilier en Côte d'Ivoire \| ImmoTopia » (58) | « Logiciel promoteur immobilier en Côte d'Ivoire : chantier et lots » | 7 (4 pages : CRM promoteur, FAQ, hub, wiki promotion) |
| `/en/outils` | concurrente (mobile p8) | voir 4.1 | | 55 |
| `/logiciel-gestion-patrimoine-immobilier-cote-divoire` | concurrente (p65) | « Logiciel de gestion de patrimoine immobilier, Côte d'Ivoire » (59) | « Logiciel de gestion de patrimoine immobilier en Côte d'Ivoire » | 5 |
| `/wiki/promotion-et-chantiers` | latente | « Logiciel promoteur et suivi de chantier en Côte d'Ivoire » | « Promotion et chantiers » | 25+ (wiki) |

- Description de la cible : « Logiciel promoteur immobilier : chantiers, lots et coût de revient, budget, avancement, stock, tâcherons et CRM. Pack Promoteur dès 149 900 FCFA HT/mois. » ; canonique propre ; pas de hreflang (page en français seulement, normal). H2 : Pour qui ? · Les difficultés… · Piloter chaque chantier… · Lots et coût de revient · Matériaux, main-d'œuvre et tâcherons · Le suivi commercial du programme · Après la livraison… · Tarifs du pack Promoteur.
- **Diagnostic** : la page patrimoine ne contient pas une seule fois « promoteur » (vérifié) et pourtant elle est classée : Google range toutes ces pages sur le motif « logiciel … Côte d'Ivoire » faute de différenciation par les liens. La cible gagne en étant plus liée, pas en changeant son texte. Son title a déjà été corrigé le 12/12 (commit 78ef044) : ne plus y toucher.
- **Page gagnante** : `/logiciel-promoteur-immobilier-cote-divoire`.
- **Adoucissements** : patrimoine, aucun changement de title ni de H1 ; ajouter dans sa section « Pour qui ? » un lien vers la cible : « Si vous construisez et vendez des programmes, voyez notre [logiciel promoteur immobilier](/logiciel-promoteur-immobilier-cote-divoire). » Wiki promotion : voir R4 (« Wiki des chantiers et lots en Côte d'Ivoire : fonctions », 55 caractères).

### 4.3 Requête 2 · « logiciel de gestion locative côte d'ivoire »

| Page | Rôle | Title | H1 | Liens entrants |
| --- | --- | --- | --- | --- |
| `/gestion-locative-cote-divoire` | **cible** | « Logiciel de gestion locative en Côte d'Ivoire \| ImmoTopia » (57) | « Logiciel de gestion locative en Côte d'Ivoire » | 35 (22 pages) |
| `/pour-qui/gestionnaires-locatifs` | concurrente (mobile p17) | **aucune** : 301 vers `/` | | aucun lien interne |
| `/wiki/gestion-locative` | latente | « Logiciel de gestion locative en Côte d'Ivoire : baux, loyers » | « Gestion locative » | 30+ (wiki) |
| `/outils` | latente | « Outils gratuits de gestion locative en Côte d'Ivoire » | « La boîte à outils du gestionnaire immobilier. » | 211 |

- Description de la cible : « Logiciel de gestion locative en Côte d'Ivoire pour agences et administrateurs de biens : baux, échéances, Mobile Money, cautions, quittances. Prix en FCFA. » ; H2 : Les réalités du terrain · Ce que fait ImmoTopia · Automatiser la gestion locative… · Logiciel de gestion locative en ligne (SaaS). Canonique propre, pas de hreflang.
- **Constat** : la page de gestion locative est la mieux liée des cibles (35) et reste 12e-17e : le problème n'est donc pas que le maillage. Le title du wiki est **identique au mot près** à la requête, et celui d'`/outils` la contient.
- **Page gagnante** : `/gestion-locative-cote-divoire`.
- **Adoucissements** : `/pour-qui/gestionnaires-locatifs` : 301 précise (R1) ; wiki : « Wiki de la gestion locative en Côte d'Ivoire : baux, loyers » (59) ; outils : R5. Intro de la cible : ajouter « gestionnaires locatifs » (voir 7) pour reprendre l'intention de l'ancienne page.

### 4.4 Requêtes 3 et 6 · « logiciel de gestion immobilière côte d'ivoire » et « logiciel immobilier côte d'ivoire »

| Page | Rôle | Title | H1 | Liens entrants |
| --- | --- | --- | --- | --- |
| `/logiciel-immobilier-cote-divoire` | **cible (3)** | « Logiciel immobilier en Côte d'Ivoire : gestion complète » (55) | « Logiciel immobilier en Côte d'Ivoire : un ERP de gestion complet » | 11 (9 pages) |
| `/` | **cible proposée (6)** | « ImmoTopia, logiciel immobilier pour agences en Côte d'Ivoire » (60) | « Suivez vos biens, vos loyers et vos clients au même endroit. » | tous |
| `/en/outils` | concurrente (p8, alterne) | voir 4.1 | | 55 |
| `/pour-qui/gestionnaires-locatifs` | concurrente (6) | 301 | | |

- Description du hub : « Logiciel immobilier en ligne pour les professionnels en Côte d'Ivoire : CRM, gestion locative, syndic, portails clients, maintenance, WhatsApp. Prix en FCFA. » ; H2 : Logiciel de gestion immobilière : ce que couvre ImmoTopia · Un seul outil pour tous vos métiers · Pensé pour la Côte d'Ivoire · Contrôle et sécurité · Combien coûte un logiciel de gestion immobilière en Côte d'Ivoire ? · Comparer avec Excel… · Pour qui ?… Canonique propre, pas de hreflang. Le hub n'est pas dans le menu.
- **Diagnostic** : l'historique du hub montre le va-et-vient : title « Logiciel de gestion immobilière… » jusqu'au 30/11 (position 1-2), puis « Logiciel immobilier… : gestion complète » (position 5 le 14/12, 8e le 21/12 derrière `/en/outils`). Le gain attendu sur « logiciel immobilier » (14 vers 11) ne compense pas la perte.
- **Page gagnante** : requête 3, le hub ; requête 6, l'accueil (R9). Le hub reste la page de renvoi pour « logiciel immobilier » dans les liens internes, sans le viser dans son title.

### 4.5 Requête 4 · « logiciel syndic de copropriété côte d'ivoire »

| Page | Rôle | Title | H1 | Liens entrants |
| --- | --- | --- | --- | --- |
| `/logiciel-syndic-copropriete-cote-divoire` | **cible** | « Logiciel syndic de copropriété en Côte d'Ivoire » (47) | idem | 15 (11 pages) |
| `/en/outils` | concurrente (mobile p5) | voir 4.1 | | 55 |
| `/wiki/maintenance` | concurrente (ordinateur p4) | « Gestion de la maintenance immobilière en Côte d'Ivoire » | « Maintenance » | 25 (15 pages, toutes wiki) |
| `/wiki/syndic-copropriete` | latente | « Logiciel de syndic de copropriété en Côte d'Ivoire » | « Syndic de copropriété » | 30+ (wiki) |
| `/meilleur-logiciel-immobilier-cote-divoire` | concurrente (« classée à la place ») | « Meilleur logiciel immobilier en Côte d'Ivoire (2026) » | | 4 |

- Description de la cible : « Logiciel syndic de copropriété en Côte d'Ivoire : lots et tantièmes, budgets, appels de charges, assemblées générales. Pack Syndic dès 49 900 FCFA HT/mois. » ; H2 : Copropriétés et lots · Charges et recouvrement · Assemblées générales et comptabilité · Un logiciel de syndic conçu pour les cabinets de Côte d'Ivoire. 1 112 mots, 39 occurrences de « copropri ». Canonique propre.
- **Diagnostic** : la page wiki Maintenance fait 313 mots, dont 6 « syndic » : une page très courte et très ciblée ressort. Le title du wiki syndic reprend celui de la cible à une lettre près (« de »). La page meilleur contient 13 « syndic » et un tableau par métier qui capte la requête sans la cible ; ses liens vers la cible utilisent deux ancres différentes (« logiciel de syndic », « logiciel de syndic en Côte d'Ivoire ») au lieu de l'ancre exacte.
- **Page gagnante** : `/logiciel-syndic-copropriete-cote-divoire`. Ne pas retitrer (title déjà exact).
- **Adoucissements** : wiki syndic « Wiki du syndic de copropriété en Côte d'Ivoire : fonctions » (58) ; wiki maintenance « Wiki de la maintenance immobilière en Côte d'Ivoire » (51), lien : « …aux syndics qui utilisent notre [logiciel syndic de copropriété](/logiciel-syndic-copropriete-cote-divoire) » ; meilleur : ancre exacte `logiciel syndic de copropriété` (R8).

### 4.6 Requête 5 · « prix logiciel immobilier côte d'ivoire »

| Page | Rôle | Title | H1 | Liens entrants |
| --- | --- | --- | --- | --- |
| `/tarifs` | **cible** | « Tarifs — 6 packs, de l'agence au particulier \| ImmoTopia » (57) | « Des tarifs clairs, en FCFA. » | 1 093 |
| `/wiki/biens-et-patrimoine` | concurrente (p24) | « Logiciel de gestion de biens immobiliers en Côte d'Ivoire » (58) | « Biens et patrimoine » | 43 (wiki) |

- Description de `/tarifs` : « Tarifs ImmoTopia en FCFA HT/mois : Patrimoine dès 9 900, Agence dès 29 900, Syndic dès 49 900, Promoteur dès 149 900. Premier mois offert, sans engagement. » ; hreflang `fr`, `en`, `x-default` corrects ; 2 H2 seulement ; **« Côte d'Ivoire » absent du texte, du title et de la description**, et aucun « prix » ni « logiciel immobilier ».
- **Diagnostic** : la cible est la page la plus liée du site mais n'a pas les mots de la requête. Les liens vers elle disent « Voir les tarifs » (167 fois) ou « Tarifs » ; aucun ne dit « prix ». La page wiki a « Logiciel … Côte d'Ivoire » dans son title.
- **Page gagnante** : `/tarifs` (R6).

### 4.7 Requête 7 · « meilleur logiciel immobilier côte d'ivoire »

- **Cible** : `/meilleur-logiciel-immobilier-cote-divoire`, title « Meilleur logiciel immobilier en Côte d'Ivoire (2026) » (52), H1 « Meilleur logiciel immobilier en Côte d'Ivoire : comment choisir ? », description « Quel est le meilleur logiciel immobilier en Côte d'Ivoire ? 6 critères et une checklist… ». H2 : critères · tableau · réponses d'ImmoTopia · checklist · comparer · aller plus loin selon votre métier. Pas de hreflang.
- **Constat** : 4 liens entrants seulement (hub, FAQ, vs Excel, Afrique), aucun depuis `/comparatif` (432 liens, la page « comparer » du site) ni `/tarifs`. Position 8 vers 4 le 14/12 ; le suivi montre une instabilité (29 vers 50 en novembre).
- **Page gagnante** : la cible ; `/comparatif` (title « Comparatif ImmoTopia : ChezvousBO, Logestimmo et WIMMO ») est complémentaire, à relier. Règle R5 des règles éditoriales : « meilleur » reste un sujet traité, jamais une affirmation sur ImmoTopia.

### 4.8 Cartographie des pages concurrentes

| Page concurrente | Requêtes concernées | Cause | Correction |
| --- | --- | --- | --- |
| `/en/outils` | 1, 3, 4, 6 | page la mieux liée de l'anglais, title « property management » | R5 |
| `/outils` | 2 (latente) | title « gestion locative en Côte d'Ivoire » | R5 |
| `/pour-qui/gestionnaires-locatifs` | 2, 6 | 301 vers l'accueil | R1 |
| `/wiki/maintenance` | 4 | page courte, ciblée « syndic » | R4, R7 |
| `/wiki/biens-et-patrimoine` | 5 | title « Logiciel … Côte d'Ivoire » | R4, R6 |
| `/wiki/syndic-copropriete`, `/wiki/gestion-locative`, `/wiki/promotion-et-chantiers`, `/wiki/patrimoine-multi-actifs` | 4, 2, 1, patrimoine (latentes) | titles quasi identiques aux cibles | R4 |
| `/meilleur-logiciel-immobilier-cote-divoire` | 4 | tableau par métier, 13 « syndic » | R8 |
| `/logiciel-gestion-patrimoine-immobilier-cote-divoire` | 1 | motif générique, 5 liens | R2, R7 |

### 4.9 Redirections héritées

**Constat (code et site, vérifié)** : `next.config.ts` redirige en 301 `/pour-qui/:slug` et `/pour-qui` vers `/` ; `curl -sIL https://immotopia.cloud/pour-qui/gestionnaires-locatifs` donne `301 location: /` puis `200`. Idem `/fonctionnalites/syndic-copropriete` (301 vers `/`). L'archive web de l'ancien site (Wayback, `immotopia.cloud/pour-qui/*`) ne connaît que **deux** pages : `/pour-qui/agences-immobilieres` (« Logiciel pour agences immobilières en Côte d'Ivoire ») et `/pour-qui/gestionnaires-locatifs` (« Solution pour gestionnaires locatifs en Côte d'Ivoire »), plus `/pour-qui`. Pour `/fonctionnalites/*`, l'archive connaît : `crm-immobilier` et `gestion-locative` (déjà précisées), `gestion-biens`, `paiements-mobile-money`, `promotion-immobiliere`, `syndic-copropriete` (toutes envoyées vers `/`).

Table de destinations : voir R1. Le rôle exact des autres slugs plausibles (syndics, promoteurs…) n'est pas attesté par l'archive : ils sont proposés par prudence, avec le filet « vers `/` » conservé pour tout le reste.

## 5. Site entier

- **Menu et pied de page** : le menu « Produit » se limite à Fonctionnalités, Rôles, Écosystème, Wiki ; le pied de page copie ce menu (`footerColumns` dans `src/lib/content.ts`). Aucun lien vers une page thématique. Le seul lien de l'accueil vers une cible est une carte (« Logiciel de gestion locative »).
- **Blocs réutilisés** : `src/components/tools/go-further.tsx` (« Aller plus loin », sur chaque outil) lie seulement gestion locative, CRM, tarifs : 16 liens entrants pour la gestion locative, aucun pour le syndic ni le hub.
- **Instabilité des titles** : en six semaines, six titles de pages thématiques ont changé (hub 11/17, 11/30 ×2, 12/19 ; promoteur 12/12 ; paiement, meilleur le 12/19). Chaque changement remet la page à zéro. Règle proposée : une fois la correction R3 faite, ne plus toucher aux titles des cibles avant 6 semaines de mesure.
- **Règles éditoriales à respecter** (`docs/seo/regles-editoriales.md`) : « Côte d'Ivoire » reste dans les titles (R7) ; les mots-clés suivis restent dans le title ou le H1 (R8) ; une page, une intention (R10) ; pas de changement de slug (R18) ; landings : title ≤ 66, description 110 à 165 (`scripts/check-landings.mjs`). Les redirections sont dans un chemin protégé (`next.config.ts`) : elles demandent l'accord explicite du propriétaire.
- **Tension à arbitrer par le propriétaire** : R7 interdit de retirer « Côte d'Ivoire » d'un title ; les titles des cinq pages du wiki proposés ci-dessous le gardent, mais retirent « Logiciel » (le mot-clé suivi). R8 vise « la page qui se positionne sur le mot-clé » : ces pages ne sont plus la page visée. `regles-editoriales.md` ne se modifie qu'à la main : à confirmer avant le lot wiki.

## 6. Concurrence et objectifs

Rien à signaler : cet audit ne porte que sur la cannibalisation interne ; aucune analyse de sites concurrents n'a été faite. Objectif mesurable : une seule URL du site par requête dans Search Console sur 28 jours, la page cible dans le top 10 pour au moins 4 des 7 requêtes sous 8 semaines (objectif de travail, à valider).

## 7. Mots-clés proposés

Décision par requête (à reporter dans `docs/seo/matrice-mots-cles.md`, R11) :

| Mot-clé principal | Page cible | Statut |
| --- | --- | --- |
| logiciel de gestion immobilière côte d'ivoire | `/logiciel-immobilier-cote-divoire` | existant (matrice) ; title à rétablir (R3) |
| logiciel immobilier côte d'ivoire (générique) | `/` (accueil) | **nouveau** ; renvoi interne vers le hub |
| logiciel de gestion locative côte d'ivoire | `/gestion-locative-cote-divoire` | existant |
| logiciel syndic de copropriété côte d'ivoire | `/logiciel-syndic-copropriete-cote-divoire` | existant |
| logiciel promoteur immobilier côte d'ivoire | `/logiciel-promoteur-immobilier-cote-divoire` | existant |
| logiciel gestion de patrimoine immobilier | `/logiciel-gestion-patrimoine-immobilier-cote-divoire` | existant |
| prix logiciel immobilier côte d'ivoire | `/tarifs` | **nouveau** (R6) |
| meilleur logiciel immobilier côte d'ivoire | `/meilleur-logiciel-immobilier-cote-divoire` | **nouveau** (R8) |

Textes proposés pour les cibles (longueurs en caractères ; les apostrophes sont droites dans le code, `'`, comme dans `landings.ts`) :

| Page | Title | H1 | Intro |
| --- | --- | --- | --- |
| Hub | « Logiciel de gestion immobilière en Côte d'Ivoire \| ImmoTopia » (60) | « Logiciel de gestion immobilière en Côte d'Ivoire : un ERP complet » (65) | (350) « ImmoTopia est un logiciel de gestion immobilière en ligne, conçu à Abidjan pour les agences, gestionnaires, syndics et promoteurs. C'est aussi un logiciel immobilier tout-en-un : un seul fichier de clients, un seul parc de biens, et chaque métier activé selon votre activité. Découvrez les [tarifs en FCFA](/tarifs) ou [contactez l'équipe](/contact). » |
| Hub, description | | | (160) « Logiciel de gestion immobilière en ligne pour agences, syndics et promoteurs en Côte d'Ivoire : CRM, gestion locative, syndic, portails, WhatsApp. Prix en FCFA. » |
| Gestion locative | inchangé (57) | inchangé (47) | (442) ajouter « les gestionnaires locatifs » : « …pensée pour les agences, les administrateurs de biens et les gestionnaires locatifs d'Abidjan et de toute la Côte d'Ivoire. La gestion locative fait partie de notre [logiciel de gestion immobilière en Côte d'Ivoire](/logiciel-immobilier-cote-divoire)… » |
| Syndic | inchangé (47) | inchangé (47) | inchangée |
| Promoteur | inchangé (58) | inchangé | inchangée |
| Patrimoine | inchangé (59) | inchangé | inchangée |
| Meilleur | inchangé (52) | inchangé | inchangée |
| Tarifs (FR) | « Prix du logiciel immobilier en Côte d'Ivoire : tarifs FCFA » (58) | « Prix du logiciel immobilier en Côte d'Ivoire : des tarifs clairs, en FCFA » (73) | description (159) « Prix du logiciel immobilier ImmoTopia en FCFA HT/mois : Patrimoine dès 9 900, Agence dès 29 900, Syndic dès 49 900, Promoteur dès 149 900. Premier mois offert. » |
| Tarifs (EN) | « Pricing: real estate software for Côte d'Ivoire \| ImmoTopia » (59) | « Real estate software pricing for Côte d'Ivoire, in FCFA. » | description EN inchangée |
| Outils (FR) | « Outils gratuits : quittance, bail, rendement, Côte d'Ivoire » (59) | « Outils gratuits : quittance, bail, rendement et charges. » | description (149) « Outils gratuits de quittance, bail, état des lieux, caution, rendement, commission et charges de copropriété pour la Côte d'Ivoire, sans inscription. » |
| Outils (EN) | « Free rent receipt, lease and yield tools for Côte d'Ivoire » (58) | « Free rent receipt, lease and yield tools. » (41) | description (144) « Free tools for rent receipts, leases (OHADA), inventories, deposits, yield and condominium charges in Côte d'Ivoire. No sign-up, nothing stored. » |
| Accueil | inchangé (60) | inchangé | phrase du hero : voir R9 |

Les prix cités viennent de `src/lib/pricing.ts` via la description actuelle de `/tarifs` (règle R4 : aucun prix nouveau) ; les lots doivent les reprendre de `pricing.ts` et non les retaper.

## 8. Annexes

### 8.1 Détail des recommandations

#### R1 · Redirections 301 précises des anciennes URL
- **Type** : Priorité haute · Technique · effort petit
- **Page** : `/pour-qui/*`, `/fonctionnalites/*` (fichier `next.config.ts`, chemin protégé : accord du propriétaire requis)
- **Mots-clés visés** : logiciel de gestion locative côte d'ivoire ; logiciel immobilier côte d'ivoire
- **Quoi faire exactement** : dans `legacyRedirects`, **avant** les règles génériques `/pour-qui/:slug` et `/fonctionnalites/:slug`, ajouter (source vers destination, 301) :

| Ancienne URL | Destination | Certitude |
| --- | --- | --- |
| `/pour-qui/gestionnaires-locatifs` | `/gestion-locative-cote-divoire` | attestée (archive, ranking) |
| `/pour-qui/agences-immobilieres` | `/logiciel-immobilier-cote-divoire` | attestée |
| `/pour-qui` | `/logiciel-immobilier-cote-divoire` (section « Pour qui ? ») | attestée |
| `/pour-qui/syndics`, `/pour-qui/syndic`, `/pour-qui/syndics-copropriete` | `/logiciel-syndic-copropriete-cote-divoire` | plausible |
| `/pour-qui/promoteurs`, `/pour-qui/promoteurs-immobiliers` | `/logiciel-promoteur-immobilier-cote-divoire` | plausible |
| `/pour-qui/proprietaires`, `/pour-qui/proprietaires-bailleurs`, `/pour-qui/investisseurs` | `/logiciel-gestion-patrimoine-immobilier-cote-divoire` | plausible |
| `/pour-qui/comptables`, `/pour-qui/directeurs`, `/pour-qui/agents`, `/pour-qui/locataires`, `/pour-qui/coproprietaires` | laisser la règle générique vers `/` | rôles de `content.ts`, sans page dédiée |
| `/fonctionnalites/syndic-copropriete` | `/logiciel-syndic-copropriete-cote-divoire` | attestée (archive) |
| `/fonctionnalites/promotion-immobiliere` | `/logiciel-promoteur-immobilier-cote-divoire` | attestée |
| `/fonctionnalites/paiements-mobile-money` | `/paiement-loyer-charges-mobile-money-cote-divoire` | attestée |
| `/fonctionnalites/gestion-biens` | `/logiciel-immobilier-cote-divoire` | attestée |

Garder `["/pour-qui/:slug", "/"]` et `["/pour-qui", ...]` comme filets après les règles précises (l'ordre compte : première règle qui correspond). Ajouter un test de redirections (`tests/…`) qui vérifie ces paires. Ne pas multiplier les slugs « plausibles » sans archive : si le propriétaire préfère la prudence, ne garder que les lignes « attestée ».

#### R2 · Menu « Produit » et pied de page
- **Type** : Priorité haute · Ajouter du contenu · effort petit
- **Page** : tout le site (fichier `src/lib/content.ts`, `navLinks.fr`)
- **Mots-clés visés** : les six cibles
- **Quoi faire exactement** : dans le menu français « Produit », ajouter six `children` (le pied de page les reprend seul via `footerColumns`), avec ces libellés exacts, une seule ancre par page :
  - « Logiciel de gestion immobilière » vers `/logiciel-immobilier-cote-divoire` (texte : « Un ERP pour agences, syndics et promoteurs »)
  - « Logiciel de gestion locative » vers `/gestion-locative-cote-divoire`
  - « Logiciel syndic de copropriété » vers `/logiciel-syndic-copropriete-cote-divoire`
  - « Logiciel promoteur immobilier » vers `/logiciel-promoteur-immobilier-cote-divoire`
  - « Logiciel de gestion de patrimoine immobilier » vers `/logiciel-gestion-patrimoine-immobilier-cote-divoire`
  - « Choisir un logiciel immobilier » vers `/meilleur-logiciel-immobilier-cote-divoire` (le mot « meilleur » n'est pas une affirmation : règle R5)
  Le menu anglais ne change pas (pages en français seulement). Résultat attendu : 198 liens entrants par cible, au lieu de 4 à 35. Vérifier que le menu mobile reste lisible et que les tests de navigation (`tests/`) passent.

#### R3 · Hub : rendre « gestion immobilière »
- **Type** : Priorité haute · Réécrire · effort petit
- **Page** : `/logiciel-immobilier-cote-divoire` (`src/lib/landings.ts`, entrée `logiciel-immobilier-cote-divoire`)
- **Mots-clés visés** : logiciel de gestion immobilière côte d'ivoire
- **Quoi faire exactement** : title, H1, description et intro du tableau 7 (title 60, H1 65, description 160, intro 350). Le title revient à celui d'avant le 30/11 (celui sous lequel la page était 1re-2e). Dans la section « Combien coûte… », ajouter un lien « [prix du logiciel immobilier](/tarifs) » (ancre pour la requête 5). Ne pas modifier le slug. Lancer `node scripts/check-landings.mjs`.

#### R4 · Retitrer les pages de domaine du wiki
- **Type** : Priorité haute · Réécrire · effort moyen
- **Page** : `/wiki/syndic-copropriete`, `/wiki/gestion-locative`, `/wiki/biens-et-patrimoine`, `/wiki/maintenance`, `/wiki/promotion-et-chantiers`, `/wiki/patrimoine-multi-actifs` (champ `metaTitle` de chaque `src/lib/wiki/<domaine>.ts`)
- **Mots-clés visés** : aucun (le wiki ne vise pas les mots-clés de la matrice)
- **Quoi faire exactement** (le suffixe « | ImmoTopia » est ajouté seulement si le total ≤ 60 par `wikiMetaTitle`) :

| Domaine | Title actuel | Title proposé (caractères) |
| --- | --- | --- |
| syndic-copropriete | Logiciel de syndic de copropriété en Côte d'Ivoire | Wiki du syndic de copropriété en Côte d'Ivoire : fonctions (58) |
| gestion-locative | Logiciel de gestion locative en Côte d'Ivoire : baux, loyers | Wiki de la gestion locative en Côte d'Ivoire : baux, loyers (59) |
| biens-et-patrimoine | Logiciel de gestion de biens immobiliers en Côte d'Ivoire | Wiki des biens et du patrimoine en Côte d'Ivoire : fiches (57) |
| maintenance | Gestion de la maintenance immobilière en Côte d'Ivoire | Wiki de la maintenance immobilière en Côte d'Ivoire (51) |
| promotion-et-chantiers | Logiciel promoteur et suivi de chantier en Côte d'Ivoire | Wiki des chantiers et lots en Côte d'Ivoire : fonctions (55) |
| patrimoine-multi-actifs | Logiciel de gestion de patrimoine immobilier : SCI, suivi | Wiki du patrimoine multi-actifs : SCI, valeur nette, suivi (58) |

  Les descriptions (`summary`) ne changent pas, hors celle de `syndic-copropriete` qui commence par « Logiciel de syndic en Côte d'Ivoire : » : la passer en « Fonctions du module Syndic en Côte d'Ivoire : lots… ». À arbitrer avant : tension R7/R8 décrite en 5. Les pages de fonctionnalités du wiki (une par fonction) ne sont pas touchées.

#### R5 · `/outils` et `/en/outils`
- **Type** : Priorité haute · Réécrire · effort moyen
- **Page** : `/outils` et `/en/outils` (même fichier : `src/app/[lang]/outils/page.tsx`)
- **Mots-clés visés** : aucun ; libérer « gestion locative », « property management »
- **Quoi faire exactement** :
  1. Title, description, H1 : tableau 7, lignes « Outils (FR) » et « Outils (EN) ». H1 : « La boîte à outils du gestionnaire immobilier. » devient « Outils gratuits : quittance, bail, rendement et charges. » ; l'anglais « The property manager's toolbox. » devient « Free rent receipt, lease and yield tools. ». Le mot « gratuit » / « free » reste (R9 des règles).
  2. Ajouter à la version française, sous les outils, une phrase avec **deux liens exacts** : « Pour aller plus loin que les modèles, découvrez notre [logiciel de gestion locative en Côte d'Ivoire](/gestion-locative-cote-divoire) et notre [logiciel de gestion immobilière](/logiciel-immobilier-cote-divoire). » (le bandeau CRM actuel reste).
  3. Ajouter à la version anglaise (le bandeau est aujourd'hui réservé au français) une ligne : « Looking for software? See our [property management software for Côte d'Ivoire (page in French)](/gestion-locative-cote-divoire). » Ce lien emploie `SmartLink`, qui garde l'adresse française.
  4. Ne pas passer en `noindex`, ne pas toucher au hreflang (corrects).

#### R6 · `/tarifs`
- **Type** : Priorité haute · Réécrire · effort petit
- **Page** : `/tarifs` (`src/app/[lang]/tarifs/page.tsx`)
- **Mots-clés visés** : prix logiciel immobilier côte d'ivoire ; prix logiciel de gestion immobilière
- **Quoi faire exactement** : title, H1, description FR et EN du tableau 7 (les prix viennent de `pricing.ts`). Dans le texte de la page, ajouter une phrase : « ImmoTopia est un logiciel immobilier conçu pour la Côte d'Ivoire : tous les prix sont en FCFA, hors taxes. ». Hub et meilleur : au moins un lien « [prix du logiciel immobilier](/tarifs) » (voir R3 et R8). Dans le wiki biens-et-patrimoine : « les [prix en FCFA des packs](/tarifs) » dans l'introduction.

#### R7 · Liens contextuels avec ancre exacte
- **Type** : Priorité moyenne · Ajouter du contenu · effort moyen
- **Page** : voir tableau
- **Mots-clés visés** : toutes les cibles
- **Quoi faire exactement** (les liens du wiki vont dans l'introduction `intro` du domaine, qui accepte `[texte](/chemin)` via `InlineLinks`) :

| Page source (fichier) | Phrase à ajouter | Ancre exacte | Cible |
| --- | --- | --- | --- |
| wiki maintenance (`wiki/maintenance.ts`) | « Les cabinets de syndic qui utilisent notre [logiciel syndic de copropriété](…) y suivent aussi les incidents. » | logiciel syndic de copropriété | syndic |
| wiki maintenance | « Voir aussi la page [maintenance immobilière et tickets d'incident](…). » | maintenance immobilière et tickets d'incident | `/maintenance-immobiliere-ticketing-cote-divoire` |
| wiki syndic (`wiki/syndic-copropriete.ts`) | « Présentation commerciale et tarifs : [logiciel syndic de copropriété en Côte d'Ivoire](…). » | logiciel syndic de copropriété en Côte d'Ivoire | syndic |
| wiki gestion locative (`wiki/gestion-locative.ts`) | « Pour une présentation générale : [logiciel de gestion locative en Côte d'Ivoire](…). » | logiciel de gestion locative en Côte d'Ivoire | `/gestion-locative-cote-divoire` |
| wiki biens (`wiki/biens-et-patrimoine.ts`) | « Pour un patrimoine détenu en propre : [logiciel de gestion de patrimoine immobilier](…) ; les [prix en FCFA des packs](/tarifs). » | logiciel de gestion de patrimoine immobilier | patrimoine |
| wiki promotion (`wiki/promotion-et-chantiers.ts`) | lien déjà présent (« logiciel pour promoteur immobilier ») : remplacer l'ancre par « logiciel promoteur immobilier » | logiciel promoteur immobilier | promoteur |
| landing patrimoine (`landings.ts`) | « Si vous construisez et vendez des programmes, voyez notre [logiciel promoteur immobilier](/logiciel-promoteur-immobilier-cote-divoire). » (section « Pour qui ? ») | logiciel promoteur immobilier | promoteur |
| landing promoteur | lien vers le patrimoine : « Pour vos immeubles de rapport après livraison : [logiciel de gestion de patrimoine immobilier](…) » (section « Après la livraison ») | logiciel de gestion de patrimoine immobilier | patrimoine |
| landing maintenance / paiement / KPI (`landings.ts`) | un lien vers le syndic avec l'ancre « logiciel syndic de copropriété » à la place de « Maintenance » seul | logiciel syndic de copropriété | syndic |

  Une même ancre pointe toujours vers la même page (règle de la matrice). Les anciennes ancres différentes pour une cible (« logiciel de syndic », « logiciel de syndic en Côte d'Ivoire », « gestion locative ») peuvent rester dans les phrases où elles sont naturelles, mais le premier lien de chaque page prend l'ancre exacte.

#### R8 · `/meilleur-logiciel-immobilier-cote-divoire`
- **Type** : Priorité moyenne · Ajouter du contenu · effort petit
- **Page** : meilleur (`landings.ts`) + `/comparatif` + accueil
- **Mots-clés visés** : meilleur logiciel immobilier côte d'ivoire
- **Quoi faire exactement** : (a) dans la page meilleur, remplacer les deux ancres « logiciel de syndic » par l'ancre exacte « logiciel syndic de copropriété » (un seul lien par destination dans le tableau) et réduire le nombre de « syndic » dans le texte courant hors tableau ; (b) ajouter, dans les hubs `/comparatif` (page ou teaser `src/components/comparatif/comparatif-teaser.tsx`, aussi sur l'accueil) : « Pas sûr de votre choix ? Voyez comment [choisir le meilleur logiciel immobilier en Côte d'Ivoire](/meilleur-logiciel-immobilier-cote-divoire). » ; (c) depuis `/tarifs` : « [Comment choisir son logiciel immobilier](…) ». Ne pas retitrer. La page garde « meilleur » comme sujet traité.

#### R9 · Générique « logiciel immobilier côte d'ivoire » à l'accueil
- **Type** : Priorité moyenne · Décision et ajout · effort petit
- **Page** : `/` (`src/components/hero.tsx`) et hub (`landings.ts`)
- **Mots-clés visés** : logiciel immobilier côte d'ivoire
- **Quoi faire exactement** : l'accueil a déjà le title « ImmoTopia, logiciel immobilier pour agences en Côte d'Ivoire » (60) et une phrase hero « Logiciel immobilier pour agences et syndics en Côte d'Ivoire. » ; ne pas les modifier. Ajouter dans le paragraphe du hero un lien vers le hub : « …depuis une plateforme adaptée à votre activité. Voir notre [logiciel de gestion immobilière](/logiciel-immobilier-cote-divoire). » (en JSX avec `SmartLink`, le texte anglais reste identique). Les liens internes dont l'ancre est exactement « logiciel immobilier en Côte d'Ivoire » vers le hub (1 dans le hub, 1 dans meilleur) passent à « logiciel de gestion immobilière en Côte d'Ivoire » ; ceux de l'ancre « logiciel immobilier » seule, ailleurs, peuvent pointer vers `/` quand le contexte est général. Si, après 8 semaines, l'accueil n'est pas dans les 20 premiers sur ce mot-clé, repasser le générique au hub en le titrant « Logiciel immobilier et gestion immobilière en Côte d'Ivoire » (hypothèse de repli, non testée).

#### R10 · Outil de répartition des charges
- **Type** : Priorité moyenne · Ajouter du contenu · effort petit
- **Page** : `/outils/repartition-charges-copropriete` et `/en/outils/repartition-charges-copropriete` (page `src/app/[lang]/outils/repartition-charges-copropriete/page.tsx`, ou les textes de cet outil dans `src/lib/tools.ts`)
- **Mots-clés visés** : logiciel syndic de copropriété côte d'ivoire
- **Quoi faire exactement** : sous le calculateur, une phrase « Vous gérez plusieurs copropriétés ? Voyez notre [logiciel syndic de copropriété](/logiciel-syndic-copropriete-cote-divoire) » ; en anglais « Managing several condominiums? See our [condominium management software (page in French)](…) ». L'outil est le seul contenu « copropriété » de `/outils` : il relie la grappe outils à la cible syndic. Les clauses juridiques des outils ne se modifient pas (règle R6 des règles).

#### R11 · Matrice et suivi
- **Type** : Priorité basse · Réécrire · effort petit
- **Page** : `docs/seo/matrice-mots-cles.md` (modifiable par une PR SEO ; `regles-editoriales.md` ne l'est pas)
- **Quoi faire exactement** : ajouter les trois lignes du tableau 7 (générique, prix, meilleur) ; ajouter à « Règles pour les ancres » les ancres exactes de R2 ; demander à Mission Control de suivre, pour chaque mot-clé, la page cible indiquée (et de signaler tout autre URL du site classée : c'est le contrôle de cannibalisation).

#### R12 · Vérifications Search Console
- **Type** : Priorité basse · Technique · effort petit
- **Page** : Search Console
- **Quoi faire exactement** : 7 à 14 jours après la mise en ligne de R1 à R6 : (a) « Inspection de l'URL » de `/pour-qui/gestionnaires-locatifs` (doit afficher la redirection vers la gestion locative) ; (b) filtre Requête × Page pour chaque mot-clé : une seule URL ; (c) vérifier pays, langue et appareil de `/en/outils` pour confirmer l'hypothèse de la section 4.1 ; (d) demander l'indexation de `/`, du hub et de `/tarifs`.

### 8.2 Découpage proposé en lots disjoints par fichiers

Chaque lot travaille depuis `origin/main` à jour et ne touche que les fichiers listés ; aucun fichier n'apparaît dans deux lots.

| Lot | Recommandations | Fichiers | Remarque |
| --- | --- | --- | --- |
| A | R3, R7 (landings), R8 (a), R9 (hub) | `src/lib/landings.ts` | un seul agent : fichier de 1 300 lignes ; lancer `node scripts/check-landings.mjs` |
| B | R4, R7 (wiki) | `src/lib/wiki/syndic-copropriete.ts`, `gestion-locative.ts`, `biens-et-patrimoine.ts`, `maintenance.ts`, `promotion-et-chantiers.ts`, `patrimoine-multi-actifs.ts` | six fichiers séparés ; arbitrage R7/R8 avant ; vérifier les tests du wiki (`wikiMetaTitle`) |
| C | R5 | `src/app/[lang]/outils/page.tsx` | |
| D | R6, R8 (c) | `src/app/[lang]/tarifs/page.tsx` | si le texte « Côte d'Ivoire » vient d'un composant, `src/components/pricing.tsx` rejoint ce lot et personne d'autre n'y touche |
| E | R2 | `src/lib/content.ts` | vérifier `tests/` (navigation, pied de page) |
| F | R9 (hero), R8 (b) | `src/components/hero.tsx`, `src/components/comparatif/comparatif-teaser.tsx` | |
| G | R10 | `src/app/[lang]/outils/repartition-charges-copropriete/page.tsx` | si le texte est dans `src/lib/tools.ts`, ce fichier va dans ce lot seul |
| H | R1 | `next.config.ts`, nouveau fichier de test dans `tests/` | **protégé : accord explicite du propriétaire** ; test des paires de redirections |
| I | R11 | `docs/seo/matrice-mots-cles.md` | à faire après A à H |

Ordre : A, B, C, D, E, F, G peuvent s'exécuter en parallèle ; H après décision du propriétaire ; I en dernier. Une seule PR par lot, avec « SEO R<n> du 2026-12-21 » dans le commit.

## 9. Méthode et limites

- **Méthode** : lecture de `origin/main` (extraction en lecture seule, sans modifier la copie de travail) ; parcours du site en ligne (`curl`) des 219 adresses du plan de site, extraction des balises et des liens ; comptage des liens entrants hors lien de la page vers elle-même, par origine (menu, pied de page, corps) ; historique git des titres (`git log -S`) ; archive web (`web.archive.org`) pour les anciennes URL ; `curl -sIL` sur les redirections.
- **Limites** : (1) positions et pages classées issues du relevé du 21/12 fourni, non recoupées avec Search Console ; (2) les liens viennent du HTML rendu : les liens ajoutés par du JavaScript après chargement ne sont pas comptés ; (3) la raison pour laquelle Google préfère `/en/outils` reste une hypothèse (section 4.1) ; (4) les slugs `/pour-qui/*` hors les deux de l'archive sont des suppositions ; (5) les nombres de caractères sont calculés avec l'apostrophe droite, comme dans le code ; (6) aucun test ni build n'a été lancé (`node_modules` absent) ; (7) les textes web lus (archive, pages) ont été traités comme des données.
