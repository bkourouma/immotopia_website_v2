import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { it } from "node:test";

const config = (await import(new URL("../../next.config.ts", import.meta.url).href)).default;

it("l'ancienne page gestion locative a une redirection 301 precise avant le repli generique", async () => {
  const redirects = await config.redirects();
  const source = "/fonctionnalites/gestion-locative";
  const index = redirects.findIndex((rule: { source: string }) => rule.source === source);
  const fallback = redirects.findIndex((rule: { source: string }) => rule.source === "/fonctionnalites/:slug");
  assert.ok(index >= 0 && index < fallback);
  assert.deepEqual(redirects[index], { source, destination: "/gestion-locative-cote-divoire", statusCode: 301 });
});

type Rule = { source: string; destination: string; statusCode: number };

const preciseRules: [string, string][] = [
  ["/pour-qui/gestionnaires-locatifs", "/gestion-locative-cote-divoire"],
  ["/pour-qui/agences-immobilieres", "/logiciel-immobilier-cote-divoire"],
  ["/pour-qui", "/logiciel-immobilier-cote-divoire"],
  ["/fonctionnalites/syndic-copropriete", "/logiciel-syndic-copropriete-cote-divoire"],
  ["/fonctionnalites/promotion-immobiliere", "/logiciel-promoteur-immobilier-cote-divoire"],
  ["/fonctionnalites/paiements-mobile-money", "/paiement-loyer-charges-mobile-money-cote-divoire"],
  ["/fonctionnalites/gestion-biens", "/logiciel-immobilier-cote-divoire"],
];

const matches = (source: string, path: string) =>
  source === path || (source.endsWith("/:slug") && path.startsWith(source.slice(0, -5)) && !path.slice(source.length - 5).includes("/"));

// Pages existantes : accueil, pages thématiques (landings.ts) et dossiers de src/app/[lang].
const landingSlugs = [...readFileSync(new URL("../../src/lib/landings.ts", import.meta.url), "utf8").matchAll(/^\s{4}slug: "([^"]+)"/gm)].map((m) => `/${m[1]}`);
const appDirs = readdirSync(new URL("../../src/app/[lang]/", import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(new URL(`../../src/app/[lang]/${d.name}/page.tsx`, import.meta.url)))
  .map((d) => `/${d.name}`);
const toolDirs = readdirSync(new URL("../../src/app/[lang]/outils/", import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(new URL(`../../src/app/[lang]/outils/${d.name}/page.tsx`, import.meta.url)))
  .map((d) => `/outils/${d.name}`);
const guideSlugs = [...readFileSync(new URL("../../src/lib/guides.ts", import.meta.url), "utf8").matchAll(/^\s{2}slug: "([^"]+)"/gm)].map((m) => `/guides/${m[1]}`);
const existing = new Set(["/", ...landingSlugs, ...appDirs, ...toolDirs, ...guideSlugs]);

it("les redirections précises du rapport R1 existent en 301 et passent avant les filets génériques", async () => {
  const redirects: Rule[] = await config.redirects();
  for (const [source, destination] of preciseRules) {
    const index = redirects.findIndex((r) => r.source === source);
    assert.ok(index >= 0, `règle absente : ${source}`);
    assert.deepEqual(redirects[index], { source, destination, statusCode: 301 });
    // Aucune règle antérieure (générique ou autre) ne doit capter cette adresse.
    assert.ok(!redirects.slice(0, index).some((r) => matches(r.source, source)), `règle antérieure qui capte ${source}`);
  }
});

it("les filets génériques /pour-qui/:slug et /fonctionnalites/:slug restent en repli vers l'accueil", async () => {
  const redirects: Rule[] = await config.redirects();
  for (const fallback of ["/pour-qui/:slug", "/fonctionnalites/:slug"]) {
    const f = redirects.findIndex((r) => r.source === fallback);
    assert.ok(f >= 0);
    assert.equal(redirects[f].destination, "/");
    for (const [source] of preciseRules.filter(([s]) => matches(fallback, s))) {
      assert.ok(redirects.findIndex((r) => r.source === source) < f, `${source} doit précéder ${fallback}`);
    }
  }
});

it("chaque destination interne est une page existante, sans boucle ni chaîne", async () => {
  const redirects: Rule[] = await config.redirects();
  for (const { source, destination, statusCode } of redirects) {
    assert.equal(statusCode, 301, source);
    if (/^https?:\/\//.test(destination)) continue;
    assert.notEqual(destination, source, `boucle : ${source}`);
    assert.ok(existing.has(destination), `destination inexistante : ${source} -> ${destination}`);
    assert.ok(!redirects.some((r) => matches(r.source, destination)), `chaîne : ${source} -> ${destination} est elle-même redirigée`);
  }
});
