import type { NextConfig } from "next";

// Next sérialise ces règles dans le serveur standalone pendant le build.
// Ne jamais attribuer une version inconnue ou fournie seulement à l'exécution.
const buildSha = process.env.GIT_COMMIT_SHA;
const commitSha = buildSha?.length === 40 && /^[a-f0-9]{40}$/.test(buildSha) ? buildSha : undefined;

// Redirections 301 des adresses de l'ancien site (Astro) vers leur équivalent le plus proche,
// pour conserver le référencement acquis. Les règles précises passent avant les règles génériques.
const legacyRedirects: [string, string][] = [
  // Modèles de documents → outils gratuits équivalents
  ["/modeles/quittance-loyer-cote-divoire", "/outils/quittance-de-loyer"],
  ["/modeles/contrat-bail-habitation-cote-divoire", "/outils/bail-habitation"],
  ["/modeles/bail-commercial-cote-divoire", "/outils/bail-commercial"],
  ["/modeles/appel-de-charges-copropriete-cote-divoire", "/outils/repartition-charges-copropriete"],
  ["/modeles/:slug", "/outils"],
  ["/modeles", "/outils"],
  // Contenus éditoriaux → hub des outils gratuits
  ["/ressources/faq", "/faq"],
  ["/ressources/:slug", "/outils"],
  ["/ressources", "/outils"],
  // Anciens articles : rediriger seulement les URL ayant un équivalent identifié.
  // /blog et /blog/:slug ne sont plus redirigés : la nouvelle rubrique Blog (src/lib/blog.ts) y répond.
  ["/blog/crm-immobilier-relances", "/guides/crm-immobilier-relances"],
  ["/guides/choisir-logiciel-immobilier-cote-divoire", "/meilleur-logiciel-immobilier-cote-divoire"],
  ["/vision/:slug", "/"],
  // Pages produit et pages métier → accueil (les pages thématiques gardent leur URL : src/lib/landings.ts)
  ["/fonctionnalites/crm-immobilier", "/crm-promoteur-immobilier-cote-divoire"],
  ["/fonctionnalites/gestion-locative", "/gestion-locative-cote-divoire"],
  // Règles précises du rapport docs/seo/rapports/2026-12-21-audit-cannibalisation.md (R1), lignes « attestée »
  // seulement (archive de l'ancien site ou classement Google) : un 301 vers la page la plus proche transfère
  // le signal vers la cible au lieu de l'accueil. Les slugs « plausibles » sans archive ne sont pas ajoutés.
  // Classée par Google (position 17) sur « logiciel de gestion locative côte d'ivoire » : page cible de cette requête.
  ["/pour-qui/gestionnaires-locatifs", "/gestion-locative-cote-divoire"],
  // Ancien « Logiciel pour agences immobilières » : intention générale, couverte par le hub.
  ["/pour-qui/agences-immobilieres", "/logiciel-immobilier-cote-divoire"],
  // Ancien index des rôles (section « Pour qui ? ») : le hub reprend cette section.
  ["/pour-qui", "/logiciel-immobilier-cote-divoire"],
  // Ancienne fonctionnalité syndic : page cible du syndic de copropriété.
  ["/fonctionnalites/syndic-copropriete", "/logiciel-syndic-copropriete-cote-divoire"],
  // Ancienne fonctionnalité promotion : page cible du promoteur immobilier.
  ["/fonctionnalites/promotion-immobiliere", "/logiciel-promoteur-immobilier-cote-divoire"],
  // Ancienne fonctionnalité paiements : page thématique Mobile Money (loyers et charges).
  ["/fonctionnalites/paiements-mobile-money", "/paiement-loyer-charges-mobile-money-cote-divoire"],
  // Ancienne fonctionnalité biens : pas de page dédiée, le hub est la plus proche.
  ["/fonctionnalites/gestion-biens", "/logiciel-immobilier-cote-divoire"],
  // Filets génériques (après les règles précises : la première règle qui correspond s'applique).
  ["/fonctionnalites/:slug", "/"],
  ["/fonctionnalites", "/"],
  ["/la-solution/:slug", "/"],
  ["/la-solution", "/"],
  ["/pour-qui/:slug", "/"],
  ["/pourquoi-immotopia", "/"],
  ["/index.html", "/"],
  // Accès clients : vers l'application
  ["/login", "https://app.immotopia.cloud/login"],
  ["/connexion", "https://app.immotopia.cloud/login"],
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Politique en mode rapport seulement : rien n'est bloqué, les écarts sont seulement signalés par le navigateur.
          // Hôtes listés d'après le code : Umami (analytics.allianceconsultants.net), Google Analytics (après consentement),
          // polices Google, Calendly (prise de rendez-vous). Le reste (images, formulaires, chat) passe par le même site.
          {
            key: "Content-Security-Policy-Report-Only",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://analytics.allianceconsultants.net https://www.googletagmanager.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' data: https://fonts.gstatic.com",
              "img-src 'self' data: blob: https:",
              "connect-src 'self' https://analytics.allianceconsultants.net https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
              "frame-src https://calendly.com",
              "worker-src 'self' blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
          ...(commitSha ? [{ key: "x-commit-sha", value: commitSha }] : []),
        ],
      },
    ];
  },
  async redirects() {
    return legacyRedirects.map(([source, destination]) => ({ source, destination, statusCode: 301 as const }));
  },
};

export default nextConfig;
