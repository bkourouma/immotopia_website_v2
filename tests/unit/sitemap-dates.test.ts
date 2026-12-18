import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it, mock, afterEach } from "node:test";
import { datedPaths, pageUpdated } from "../../src/lib/dates.ts";

// Le plan de site (src/app/sitemap.ts) ne doit jamais reprendre la date de la lecture : Google ignore une date qui change à
// chaque passage. Il n'est pas importable tel quel sous `node --test` (alias « @/ », imports sans extension) ; on vérifie
// donc la table de dates avec une horloge simulée, et le code source du plan de site.
afterEach(() => mock.timers.reset());

describe("dates du plan de site", () => {
  it("pageUpdated ne dépend pas de l'horloge", () => {
    const read = () => datedPaths.map((p) => pageUpdated(p)?.toISOString());
    mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-18T10:00:00Z") });
    const first = read();
    mock.timers.reset();
    mock.timers.enable({ apis: ["Date"], now: new Date("2027-03-01T10:00:00Z") });
    assert.deepEqual(read(), first);
  });

  it("chaque date tenue à la main est réelle et jamais dans le futur", () => {
    for (const path of datedPaths) {
      const d = pageUpdated(path);
      assert.ok(d && !Number.isNaN(d.getTime()), `date invalide pour ${path}`);
      // Borne = l'horloge réelle (et non une date figée) : sinon le test casserait à la première vraie mise à jour d'une page.
      assert.ok(d.getTime() <= Date.now(), `date future pour ${path}`);
    }
  });

  it("une page inconnue n'a pas de date inventée", () => {
    assert.equal(pageUpdated("/page-qui-n-existe-pas"), undefined);
    assert.equal(pageUpdated("/wiki"), undefined);
  });

  it("le plan de site n'utilise ni la date courante ni `now`", () => {
    const source = readFileSync(new URL("../../src/app/sitemap.ts", import.meta.url), "utf8")
      .split("\n")
      .filter((line) => !line.trim().startsWith("//"))
      .join("\n");
    assert.doesNotMatch(source, /new Date\(\s*\)/);
    assert.doesNotMatch(source, /Date\.now\(/);
    assert.doesNotMatch(source, /lastModified:\s*now\b/);
  });
});
