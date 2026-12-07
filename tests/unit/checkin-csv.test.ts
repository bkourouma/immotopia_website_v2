import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { RegistrationRecord } from "../../src/lib/events/types.ts";

const load = (rel: string) => import(new URL(`../../${rel}`, import.meta.url).href);
const csv = await load("src/lib/events/csv.ts");

type Reg = RegistrationRecord;

const HEADER = [
  "Référence",
  "Nom et prénom",
  "Entreprise",
  "Fonction",
  "E-mail",
  "Téléphone",
  "Activité",
  "Personnes",
  "Statut",
  "Présence",
  "Commentaire",
  "Communications commerciales",
  "Date d'inscription",
  "Date d'annulation",
  "Source",
  "Pointé à",
];

const base: Reg = {
  id: "r1",
  reference: "EVT-AAAAAAAA",
  eventId: "ev1",
  fullName: "Awa Koné",
  company: "Syndic Plateau",
  jobTitle: "Directrice",
  email: "awa@example.ci",
  phone: "+225 01 02 03 04 05",
  activity: "Syndic de copropriété",
  seats: 1,
  comment: "",
  status: "confirmed",
  waitlistReason: "",
  attendance: "unknown",
  source: "online",
  checkedInAt: "",
  cancelToken: "tok",
  marketingConsentAt: null,
  processingConsentAt: "2026-11-20T10:00:00.000Z",
  createdAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-20T10:00:00.000Z",
  cancelledAt: null,
};

const reg = (extra: Partial<Reg> = {}): Reg => ({ ...base, ...extra });

/** Lignes de données (sans BOM ni ligne d'en-tête), découpées en cellules. Les valeurs de test ne contiennent pas de « ; ». */
function dataRows(out: string): string[][] {
  return out
    .replace(/^﻿/, "")
    .split("\r\n")
    .filter((l) => l !== "")
    .slice(1)
    .map((l) => l.split(";"));
}

describe("export CSV des inscriptions (pointage jour J)", () => {
  it("l'en-tête compte 16 colonnes, dont « Source » et « Pointé à » à la fin", () => {
    const out = csv.registrationsCsv([reg()], "Africa/Abidjan");
    const header = out.replace(/^﻿/, "").split("\r\n")[0].split(";");
    assert.equal(header.length, 16);
    assert.deepEqual(header, HEADER);
  });

  it("une inscription en ligne non pointée : « En ligne » et « Pointé à » vide", () => {
    const out = csv.registrationsCsv([reg()], "Africa/Abidjan");
    const [row] = dataRows(out);
    assert.equal(row.length, 16);
    assert.equal(row[14], "En ligne");
    assert.equal(row[15], "");
  });

  it("une inscription sur place pointée à 08:12 UTC (Abidjan) : « Sur place » et « 2026-12-10 08:12 »", () => {
    const out = csv.registrationsCsv(
      [reg({ source: "onsite", attendance: "present", checkedInAt: "2026-12-10T08:12:00.000Z" })],
      "Africa/Abidjan",
    );
    const [row] = dataRows(out);
    assert.equal(row[14], "Sur place");
    assert.equal(row[15], "2026-12-10 08:12");
    assert.equal(row[9], "Présent");
  });

  it("le même pointage est affiché à l'heure locale de Paris (09:12 en décembre)", () => {
    const out = csv.registrationsCsv(
      [reg({ source: "onsite", attendance: "present", checkedInAt: "2026-12-10T08:12:00.000Z" })],
      "Europe/Paris",
    );
    const [row] = dataRows(out);
    assert.equal(row[15], "2026-12-10 09:12");
  });

  it("une date de pointage invalide donne une cellule vide", () => {
    const out = csv.registrationsCsv([reg({ checkedInAt: "pas une date" })], "Africa/Abidjan");
    assert.equal(dataRows(out)[0][15], "");
  });

  it("un nom commençant par « = » est neutralisé par une apostrophe (pas de formule exécutable)", () => {
    const out = csv.registrationsCsv([reg({ fullName: '=HYPERLINK("https://evil.example","clic")' })], "Africa/Abidjan");
    assert.ok(out.includes("\"'=HYPERLINK(\"\"https://evil.example\"\",\"\"clic\"\")\""));
    assert.ok(!out.includes("\r\n=HYPERLINK"));
    assert.ok(!out.includes(";=HYPERLINK"));
  });

  it("conserve les accents, le BOM UTF-8 et les fins de ligne CRLF", () => {
    const out = csv.registrationsCsv([reg({ fullName: "Véronique Êtienne", comment: "Très bien" })], "Africa/Abidjan");
    assert.ok(out.startsWith("﻿"));
    assert.ok(out.endsWith("\r\n"));
    assert.ok(out.includes("Véronique Êtienne"));
    assert.ok(out.includes("Très bien"));
    assert.ok(out.includes("\r\n"));
  });
});
