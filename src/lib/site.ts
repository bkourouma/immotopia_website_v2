// Coordonnées et identité légale, centralisées ici (pied de page, contact, WhatsApp, mentions légales).

import { defaultLocale, type Locale } from "./i18n";

export const SITE_URL = "https://immotopia.cloud";
export const APP_LOGIN_URL = "https://app.immotopia.cloud/login";

// Mesure d'audience : Umami, hébergé par Alliance Consultants (sans cookie, sans adresse IP conservée). L'identifiant du site
// est public (il figure dans le HTML servi) ; `domains` limite le comptage au vrai site : ni le développement local ni un aperçu
// ne gonflent les chiffres.
export const analytics = {
  scriptUrl: "https://analytics.allianceconsultants.net/script.js",
  websiteId: "7dfaaa70-7960-4239-a862-2196b6a0e099",
  domains: "immotopia.cloud,www.immotopia.cloud",
};

export const contact = {
  phone: "+225 01 01 51 01 36",
  phoneHref: "tel:+2250101510136",
  whatsapp: "https://wa.me/2250101510136",
  whatsappMessage: {
    fr: "Bonjour ImmoTopia, je souhaite en savoir plus sur votre ERP immobilier.",
    en: "Hello ImmoTopia, I would like to know more about your real estate ERP.",
  } satisfies Record<Locale, string>,
  email: "support@immotopia.cloud",
  city: "Abidjan, Côte d'Ivoire",
};

// Adresse postale d'ImmoTopia (boîte postale). Pas de code postal : il n'est pas connu, ne jamais en inventer un.
export const postalAddress = {
  streetAddress: "23 BP 880 Abidjan 23",
  postOfficeBoxNumber: "23 BP 880",
  addressLocality: "Abidjan",
  addressCountry: "CI",
};
export const postalAddressLine = `${postalAddress.streetAddress}, Côte d'Ivoire`;

// Profils officiels d'ImmoTopia (sameAs de l'entité ImmoTopia). Les profils d'Alliance ci-dessous restent ceux de l'éditeur.
export const immotopiaProfiles = ["https://www.facebook.com/immotopia225/"];

export const legal = {
  publisher: "Alliance Consultants",
  rccm: "CI-ABJ-2014-B-20956",
  taxId: "1438224 S", // numéro de compte contribuable (CC)
  publicationDirector: "Baba KOUROUMA",
  publisherSite: "https://allianceconsultants.net",
  // Même identité que sur allianceconsultants.net (site-settings et mentions légales) : un robot doit comprendre que l'éditeur
  // d'ImmoTopia est la société qui publie ce site, connue sous deux noms. Ne changer ces valeurs qu'avec celles du site Alliance.
  publisherLegalName: "Alliance Computer Consultants", // raison sociale ; « Alliance Consultants » est le nom d'usage
  publisherFoundingYear: "2003",
  publisherEntityId: "https://allianceconsultants.net#organization",
  publisherProfiles: [
    "https://www.linkedin.com/company/alliance-consultants-rci/",
    "https://www.facebook.com/ACC225",
    "https://www.youtube.com/@Envol_IA",
    "https://x.com/acc_225",
  ],
  host: "Hostinger International Ltd.",
  hostAddress: "61 Lordou Vironos Street, 6023 Larnaca, Chypre",
  hostSite: "https://www.hostinger.com",
};

export function whatsappLink(locale: Locale = defaultLocale, message = contact.whatsappMessage[locale]) {
  return `${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}
