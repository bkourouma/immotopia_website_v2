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
  ["/fonctionnalites/:slug", "/"],
  ["/fonctionnalites", "/"],
  ["/la-solution/:slug", "/"],
  ["/la-solution", "/"],
  ["/pour-qui/:slug", "/"],
  ["/pour-qui", "/"],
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
