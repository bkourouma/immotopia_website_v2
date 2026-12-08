import assert from "node:assert/strict";
import { describe, it } from "node:test";

const m = await import(new URL("../../src/lib/events/checkin-search.ts", import.meta.url).href);

const g = (id: string, fullName: string, company: string, checkedIn = false) => ({ id, fullName, company, checkedIn });
const guests = [
  g("1", "Jean KOUASSI", "Société Générale CI"),
  g("2", "Aïcha Traoré", "Alliance Consultants"),
  g("3", "Éric N'Guessan", "Alliance Consultants", true),
  g("4", "Marie-Claire Yao", "ÉCOBANK"),
  g("5", "Paul Diallo", ""),
  g("6", "Abel Zadi", "alliance consultants"),
];

describe("normalize / tokenize", () => {
  it("retire accents, casse et ponctuation", () => {
    assert.equal(m.normalize("  N’Guessan-Éric  "), "n guessan eric");
    assert.equal(m.normalize("Œuvre ÇÀ"), "oeuvre ca");
    assert.deepEqual(m.tokenize("  Aïcha   TRAORÉ "), ["aicha", "traore"]);
    assert.deepEqual(m.tokenize("   "), []);
  });
});

describe("recherche", () => {
  const names = (q: string) => m.filterGuests(guests, q).map((x: { id: string }) => x.id);
  it("recherche vide : tout le monde", () => assert.equal(names("").length, guests.length));
  it("insensible à la casse et aux accents", () => {
    assert.deepEqual(names("aicha"), ["2"]);
    assert.deepEqual(names("TRAORE"), ["2"]);
    assert.deepEqual(names("eric"), ["3"]);
    assert.deepEqual(names("ecobank"), ["4"]);
  });
  it("mots dans n'importe quel ordre, nom et entreprise mélangés", () => {
    assert.deepEqual(names("kouassi jean"), ["1"]);
    assert.deepEqual(names("generale jean"), ["1"]);
    assert.deepEqual(names("alliance eric"), ["3"]);
  });
  it("cherche aussi dans l'entreprise", () => assert.deepEqual(names("alliance").sort(), ["2", "3", "6"]));
  it("préfixes et apostrophes", () => {
    assert.deepEqual(names("guess"), ["3"]);
    assert.deepEqual(names("n guessan"), ["3"]);
    assert.deepEqual(names("marie claire"), ["4"]);
  });
  it("aucun résultat", () => {
    assert.deepEqual(names("zzzz"), []);
    assert.deepEqual(names("jean traore"), []);
  });
});

describe("queryLongEnough", () => {
  it("exige 3 lettres ou chiffres, espaces et ponctuation non comptés", () => {
    for (const q of ["", "  ", "ab", "a b", " é-", "!!!"]) assert.equal(m.queryLongEnough(q), false, q);
    for (const q of ["abc", " Aïc ", "a bc", "123"]) assert.equal(m.queryLongEnough(q), true, q);
  });
});

describe("validateWalkin", () => {
  const ok = { fullName: "Awa Koné", company: "Immo Plus", jobTitle: "Gérante", phone: "+225 01 02 03 04 05", email: "awa@exemple.ci", consent: true };
  it("accepte un formulaire valide", () => assert.deepEqual(m.validateWalkin(ok), {}));
  it("signale chaque champ obligatoire", () => {
    const e = m.validateWalkin({ fullName: "Awa", company: "", jobTitle: "", phone: "12", email: "", consent: false });
    assert.deepEqual(Object.keys(e).sort(), ["company", "consentProcessing", "email", "fullName", "jobTitle", "phone"]);
  });
  it("e-mail obligatoire et valide", () => {
    assert.ok(m.validateWalkin({ ...ok, email: "" }).email);
    assert.ok(m.validateWalkin({ ...ok, email: "   " }).email);
    assert.ok(m.validateWalkin({ ...ok, email: "pas-un-mail" }).email);
    assert.equal(m.validateWalkin({ ...ok, email: "awa@exemple.ci" }).email, undefined);
  });
});

describe("isCheckinPath", () => {
  it("détecte la route de pointage, avec ou sans langue", () => {
    for (const p of ["/evenements/x/presence", "/fr/evenements/x/presence", "/en/evenements/x/presence/", "/evenements/matinales-2026/presence"])
      assert.equal(m.isCheckinPath(p), true, p);
  });
  it("ignore les autres routes", () => {
    for (const p of ["/", "/evenements", "/evenements/x", "/evenements/x/presence/autre", "/evenements/annulation", "/tarifs", "/evenements/x/presences", "/de/evenements/x/presence", "", null, undefined])
      assert.equal(m.isCheckinPath(p), false, String(p));
  });
});

describe("parseGuest / parseGuestList", () => {
  it("valide la forme", () => {
    assert.deepEqual(m.parseGuest({ id: "a", fullName: "Awa Koné", company: "X", checkedIn: true }), g("a", "Awa Koné", "X", true));
    assert.equal(m.parseGuest({ id: 1, fullName: "A" }), null);
    assert.equal(m.parseGuest({ id: "a" }), null);
    assert.equal(m.parseGuest(null), null);
    assert.equal(m.parseGuest("x"), null);
    assert.equal(m.parseGuest({ id: "", fullName: "Bot Piège" })?.id, "");
  });
  it("liste : tableau exigé, entrées invalides ou sans id ignorées", () => {
    assert.equal(m.parseGuestList({}), null);
    assert.equal(m.parseGuestList(undefined), null);
    assert.deepEqual(m.parseGuestList([{ id: "a", fullName: "A B" }, { id: 2 }, null, { id: "", fullName: "Z" }]), [g("a", "A B", "")]);
  });
});

describe("parseSearch / parseCounts", () => {
  it("search : guests tableau exigé, more booléen strict", () => {
    assert.deepEqual(m.parseSearch({ guests: [{ id: "a", fullName: "A B" }], more: true }), { guests: [g("a", "A B", "")], more: true });
    assert.deepEqual(m.parseSearch({ guests: [], more: "oui" }), { guests: [], more: false });
    assert.equal(m.parseSearch({ more: false }), null);
  });
  it("list : compteurs numériques positifs exigés", () => {
    assert.deepEqual(m.parseCounts({ present: 2, total: 5 }), { present: 2, total: 5 });
    assert.equal(m.parseCounts({ present: "2", total: 5 }), null);
    assert.equal(m.parseCounts({ present: -1, total: 5 }), null);
    assert.equal(m.parseCounts({}), null);
  });
});

describe("findCheckedIn", () => {
  const server = [g("1", "Jean KOUASSI", "SG"), g("2", "Awa Koné", "X", true)];
  it("nom + entreprise, présent seulement", () => {
    assert.equal(m.findCheckedIn(server, "awa kone", "x")?.id, "2");
    assert.equal(m.findCheckedIn(server, "Jean Kouassi", "SG"), null);
    assert.equal(m.findCheckedIn(server, "Awa Koné", "Autre"), null);
  });
});
