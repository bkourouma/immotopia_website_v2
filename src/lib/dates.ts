// Dates de dernière mise à jour des pages fixes, tenues à la main, pour le plan de site (lastModified).
//
// Changer la date d'une page SEULEMENT quand son contenu change vraiment (texte, prix, tableau, réponse), jamais pour
// « rafraîchir » : Google ignore les dates qui bougent sans changement de fond, et finit par ignorer toutes celles du site.
// Une page absente de cette table n'a pas de date dans le plan de site (mieux que d'en inventer une).
//
// Ne sont pas ici : les articles du blog, les guides, les événements et les versions, qui portent leur propre date réelle
// (blog.ts, guides.ts, base d'événements, releases.ts). Les pages thématiques (landings) et le wiki n'ont aucune date par
// page : elles n'ont donc pas de lastModified.
//
// Valeurs de départ : date (AAAA-MM-JJ) du dernier commit qui a touché le fichier source de la page, au 18 décembre 2026.

const pageDates: Record<string, string> = {
  "/": "2026-12-12",
  "/tarifs": "2026-10-13",
  "/comparatif": "2026-10-13",
  "/contact": "2026-12-06",
  "/outils": "2026-12-12",
  "/faq": "2026-10-13",
  "/mentions-legales": "2026-12-18", // raison sociale et année de création de l'éditeur ajoutées
  "/confidentialite": "2026-11-20",
  "/outils/quittance-de-loyer": "2026-11-17",
  "/outils/bail-habitation": "2026-12-12",
  "/outils/bail-commercial": "2026-11-04",
  "/outils/etat-des-lieux": "2026-10-13",
  "/outils/caution-et-avance": "2026-09-24",
  "/outils/rendement-locatif": "2026-09-24",
  "/outils/commission-agence": "2026-09-24",
  "/outils/repartition-charges-copropriete": "2026-09-24",
};

/** Date de dernière mise à jour réelle d'une page fixe (chemin français sans préfixe de langue), ou `undefined` si inconnue. */
export function pageUpdated(path: string): Date | undefined {
  const iso = pageDates[path];
  return iso ? new Date(`${iso}T00:00:00Z`) : undefined;
}

/** Chemins qui ont une date tenue à la main (pour les tests). */
export const datedPaths = Object.keys(pageDates);
