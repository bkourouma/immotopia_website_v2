import type { MetadataRoute } from "next";
import { localizeHref, locales } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { blogHref, posts } from "@/lib/blog";
import { guideHref, guides } from "@/lib/guides";
import { landings } from "@/lib/landings";
import { tools } from "@/lib/tools";
import { listPublicEvents } from "@/lib/events/service";
import { pageUpdated } from "@/lib/dates";
import { releases } from "@/lib/releases";
import { allFeatures, wikiDomains, wikiHref } from "@/lib/wiki";

// Domaines du wiki laissés en ligne mais hors sitemap : documentation d'administration de la plateforme (réservée aux équipes
// ImmoTopia), sans intérêt pour une recherche publique. Les pages restent indexables (pas de noindex), seulement non recommandées.
const wikiDomainsOutOfSitemap = ["administration-plateforme"];

// Lecture de la base d'événements : le sitemap est calculé à la demande (un événement publié apparaît sans redéploiement).
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  // Aucune date de lecture (`new Date()`) ici : une date qui change à chaque passage est ignorée par Google.
  // Les dates viennent de la donnée (articles, guides, événements, versions) ou de la table de src/lib/dates.ts ;
  // une page sans date fiable n'a pas de lastModified.
  const dated = (path: string) => ({ lastModified: pageUpdated(path) });
  const latestRelease = new Date(Math.max(...releases.map((r) => Date.parse(r.date))));
  const latestEvent = (events: { updatedAt: string }[]) => (events.length ? new Date(Math.max(...events.map((e) => Date.parse(e.updatedAt)))) : undefined);
  // Événements publiés (jamais les brouillons) : français seulement
  let eventEntries: MetadataRoute.Sitemap = [];
  try {
    const events = listPublicEvents();
    eventEntries = [
      { url: `${SITE_URL}/evenements`, lastModified: latestEvent(events), changeFrequency: "weekly", priority: 0.8 },
      ...events.map((e) => ({ url: `${SITE_URL}/evenements/${e.slug}`, lastModified: new Date(e.updatedAt), changeFrequency: "weekly" as const, priority: 0.7 })),
    ];
  } catch (err) {
    console.error("[sitemap] Événements indisponibles :", err instanceof Error ? err.message : "erreur");
  }
  const url = (href: string) => `${SITE_URL}${href === "/" ? "" : href}`;
  // Chaque page existe en français (sans préfixe) et en anglais (/en), reliées par hreflang
  const page = (path: string, priority: number, changeFrequency: "weekly" | "monthly" | "yearly" = "monthly", lastModified?: Date) =>
    locales.map((locale) => ({
      url: url(localizeHref(locale, path)),
      lastModified: lastModified ?? pageUpdated(path),
      changeFrequency,
      priority,
      // x-default = français, comme dans les balises hreflang de chaque page (src/lib/i18n.ts, alternates())
      alternates: { languages: { ...Object.fromEntries(locales.map((l) => [l, url(localizeHref(l, path))])), "x-default": url(path) } },
    }));
  return [
    ...page("/", 1, "weekly"),
    ...page("/tarifs", 0.9),
    ...page("/comparatif", 0.9),
    ...page("/contact", 0.8),
    ...page("/outils", 0.8),
    ...page("/versions", 0.5, "monthly", latestRelease),
    ...tools.flatMap((t) => page(`/outils/${t.slug}`, 0.7)),
    // Pages thématiques et FAQ : en français seulement
    ...["/faq", ...landings.map((l) => `/${l.slug}`)].map((path) => ({ url: url(path), ...dated(path), changeFrequency: "monthly" as const, priority: 0.8 })),
    // Wiki des fonctionnalités : en français seulement, sans date (aucune date fiable par page)
    ...[
      { path: "/wiki", priority: 0.8 },
      ...wikiDomains.filter((d) => !wikiDomainsOutOfSitemap.includes(d.slug)).map((d) => ({ path: wikiHref(d.slug), priority: 0.7 })),
      ...allFeatures
        .filter(({ domain }) => !wikiDomainsOutOfSitemap.includes(domain.slug))
        .map(({ domain, feature }) => ({ path: wikiHref(domain.slug, feature.slug), priority: 0.6 })),
    ].map(({ path, priority }) => ({ url: url(path), changeFrequency: "monthly" as const, priority })),
    // Guides : en français seulement, datés de la dernière mise à jour réelle de chaque article
    {
      url: url(guideHref()),
      lastModified: new Date(Math.max(...guides.map((g) => Date.parse(g.updated)))),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...guides.map((g) => ({ url: url(guideHref(g.slug)), lastModified: new Date(g.updated), changeFrequency: "monthly" as const, priority: 0.7 })),
    // Blog : français et anglais, chaque article daté de sa dernière mise à jour réelle
    ...locales.map((locale) => ({
      url: url(localizeHref(locale, blogHref())),
      lastModified: new Date(Math.max(...posts.map((p) => Date.parse(p.updated)))),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      alternates: { languages: { ...Object.fromEntries(locales.map((l) => [l, url(localizeHref(l, blogHref()))])), "x-default": url(blogHref()) } },
    })),
    ...posts.flatMap((p) =>
      locales.map((locale) => ({
        url: url(localizeHref(locale, blogHref(p.slug))),
        lastModified: new Date(p.updated),
        changeFrequency: "monthly" as const,
        priority: 0.7,
        alternates: { languages: { ...Object.fromEntries(locales.map((l) => [l, url(localizeHref(l, blogHref(p.slug)))])), "x-default": url(blogHref(p.slug)) } },
      })),
    ),
    ...eventEntries,
    ...page("/mentions-legales", 0.2, "yearly"),
    ...page("/confidentialite", 0.2, "yearly"),
  ];
}
