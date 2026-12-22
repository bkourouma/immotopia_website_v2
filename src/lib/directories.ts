/**
 * Badges d'annuaires affichés dans le pied de page (« Reconnu sur »).
 * Pour en ajouter un (G2, Capterra…), ajouter une entrée ici : l'URL du lien et
 * celle de l'image sont reprises telles que fournies par l'annuaire, et
 * `width` / `height` sont les dimensions affichées (proportions de l'image).
 */
export type DirectoryBadge = {
  name: string;
  href: string;
  imgSrc: string;
  alt: { fr: string; en: string };
  width: number;
  height: number;
};

export const directoryBadges: DirectoryBadge[] = [
  {
    name: "SaaSHub",
    href: "https://www.saashub.com/immotopia?utm_source=badge&utm_campaign=badge&utm_content=immotopia&badge_variant=color&badge_kind=approved",
    imgSrc: "https://cdn-b.saashub.com/img/badges/approved-color.png?v=1",
    alt: { fr: "ImmoTopia – approuvé sur SaaSHub", en: "ImmoTopia – approved on SaaSHub" },
    width: 150,
    height: 50,
  },
];
