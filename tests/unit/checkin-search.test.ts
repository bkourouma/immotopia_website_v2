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

describe("regroupement", () => {
  const groups = m.groupByCompany(guests);
  it("une entreprise écrite de plusieurs façons forme un seul groupe", () => {
    const alliance = groups.find((x: { key: string }) => x.key === "alliance consultants");
    assert.equal(alliance.guests.length, 3);
    assert.equal(alliance.company, "Alliance Consultants");
  });
  it("entreprises triées sans tenir compte des accents, sans-entreprise en dernier", () => {
    assert.deepEqual(
      groups.map((x: { company: string }) => x.company),
      ["Alliance Consultants", "ÉCOBANK", "Société Générale CI", m.NO_COMPANY_LABEL],
    );
  });
  it("personnes triées par nom dans un groupe", () => {
    const alliance = groups[0];
    assert.deepEqual(alliance.guests.map((x: { id: string }) => x.id), ["6", "2", "3"]);
  });
  it("liste vide", () => assert.deepEqual(m.groupByCompany([]), []));
});

describe("compteurs et mises à jour", () => {
  it("compte les présents", () => assert.equal(m.countPresent(guests), 1));
  it("upsertGuest remplace sans muter, ou ajoute", () => {
    const updated = m.upsertGuest(guests, g("1", "Jean KOUASSI", "Société Générale CI", true));
    assert.equal(updated.length, guests.length);
    assert.equal(m.countPresent(updated), 2);
    assert.equal(guests[0].checkedIn, false);
    assert.equal(m.upsertGuest(guests, g("9", "Nouveau Venu", "X")).length, guests.length + 1);
  });
});

describe("firstNameOf", () => {
  it("ignore le nom de famille en majuscules", () => {
    assert.equal(m.firstNameOf("KOUASSI Jean"), "Jean");
    assert.equal(m.firstNameOf("Jean KOUASSI"), "Jean");
    assert.equal(m.firstNameOf("Aïcha Traoré"), "Aïcha");
    assert.equal(m.firstNameOf("KOUASSI"), "KOUASSI");
    assert.equal(m.firstNameOf("  "), "");
  });
});

describe("validateWalkin", () => {
  const ok = { fullName: "Awa Koné", company: "Immo Plus", jobTitle: "Gérante", phone: "+225 01 02 03 04 05", email: "", consent: true };
  it("accepte un formulaire valide, e-mail facultatif", () => assert.deepEqual(m.validateWalkin(ok), {}));
  it("signale chaque champ obligatoire", () => {
    const e = m.validateWalkin({ fullName: "Awa", company: "", jobTitle: "", phone: "12", email: "", consent: false });
    assert.deepEqual(Object.keys(e).sort(), ["company", "consentProcessing", "fullName", "jobTitle", "phone"]);
  });
  it("e-mail invalide signalé seulement s'il est renseigné", () => {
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

describe("mergePending / findCheckedIn", () => {
  const server = [g("1", "Jean KOUASSI", "SG"), g("2", "Awa Koné", "X", true)];
  it("réapplique un pointage que le serveur n'a pas encore et le conserve", () => {
    const r = m.mergePending(server, new Map([["1", g("1", "Jean KOUASSI", "SG", true)]]));
    assert.equal(m.countPresent(r.guests), 2);
    assert.equal(r.pending.size, 1);
  });
  it("abandonne le pointage quand le serveur le montre", () => {
    const r = m.mergePending(server, new Map([["2", g("2", "Awa Koné", "X", true)]]));
    assert.equal(r.pending.size, 0);
    assert.equal(r.guests.length, 2);
  });
  it("ajoute une personne absente de la liste serveur, ignore l'id vide", () => {
    const r = m.mergePending(server, new Map([["9", g("9", "Nouveau Venu", "Y", true)], ["", g("", "Fantôme", "", true)]]));
    assert.equal(r.guests.length, 3);
    assert.equal(r.pending.size, 1);
  });
  it("ne modifie pas ses arguments", () => {
    const pending = new Map([["1", g("1", "Jean KOUASSI", "SG", true)]]);
    m.mergePending(server, pending);
    assert.equal(server[0].checkedIn, false);
    assert.equal(pending.size, 1);
  });
  it("findCheckedIn : nom + entreprise, présent seulement", () => {
    assert.equal(m.findCheckedIn(server, "awa kone", "x")?.id, "2");
    assert.equal(m.findCheckedIn(server, "Jean Kouassi", "SG"), null);
    assert.equal(m.findCheckedIn(server, "Awa Koné", "Autre"), null);
  });
});
