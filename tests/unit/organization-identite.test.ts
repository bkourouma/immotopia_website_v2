import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

// site.ts et json-ld.tsx utilisent l'alias « @/ » et des imports sans extension : impossibles à importer sous `node --test`.
// On vérifie donc les valeurs dans le code source (même approche que sitemap-dates.test.ts).
const site = readFileSync(new URL("../../src/lib/site.ts", import.meta.url), "utf8");
const jsonLd = readFileSync(new URL("../../src/components/json-ld.tsx", import.meta.url), "utf8");

describe("identité d'ImmoTopia dans les données structurées", () => {
  it("le profil officiel ImmoTopia est le seul sameAs de l'Organization ImmoTopia", () => {
    assert.match(site, /immotopiaProfiles = \["https:\/\/www\.facebook\.com\/immotopia225\/"\]/);
    assert.match(jsonLd, /sameAs: immotopiaProfiles,/);
  });

  it("les profils Alliance restent réservés à l'éditeur (parentOrganization)", () => {
    assert.match(jsonLd, /parentOrganization[\s\S]*sameAs: legal\.publisherProfiles,/);
    assert.doesNotMatch(jsonLd, /sameAs: legal\.publisherProfiles,\n\s*parentOrganization/);
  });

  it("l'adresse postale ImmoTopia est publiée telle que fournie, sans code postal inventé", () => {
    assert.match(site, /streetAddress: "23 BP 880 Abidjan 23"/);
    assert.match(site, /postOfficeBoxNumber: "23 BP 880"/);
    assert.match(site, /addressLocality: "Abidjan"/);
    assert.match(site, /addressCountry: "CI"/);
    assert.doesNotMatch(site, /postalCode/);
    assert.doesNotMatch(jsonLd, /postalCode/);
    assert.match(jsonLd, /address: \{ "@type": "PostalAddress", \.\.\.postalAddress \}/);
  });

  it("l'adresse s'affiche sur la page contact et dans le pied de page", () => {
    const contactPage = readFileSync(new URL("../../src/app/[lang]/contact/page.tsx", import.meta.url), "utf8");
    const finalCta = readFileSync(new URL("../../src/components/final-cta.tsx", import.meta.url), "utf8");
    assert.match(contactPage, /title=\{postalAddressLine\}/);
    assert.match(finalCta, /\{postalAddressLine\}/);
  });
});
