// Export CSV compatible Excel (séparateur « ; » des paramètres régionaux français, BOM UTF-8, CRLF).

import type { RegistrationRecord } from "./types.ts";
import { utcToZonedInput } from "./time.ts";

/** Neutralise l'injection de formule : une cellule qui commencerait par = + - @ serait exécutée par Excel. */
export function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  // Un numéro de téléphone (+225 01 02…) ne contient aucune fonction : on le laisse tel quel, sinon l'apostrophe s'afficherait dans Excel
  if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d\s().-]+$/.test(s)) s = "'" + s;
  if (/[";\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

const STATUS = { confirmed: "Confirmée", waitlist: "Liste d'attente", cancelled: "Annulée" } as const;
const ATT = { unknown: "", present: "Présent", absent: "Absent" } as const;

/** « 2026-12-10 09:12 » dans le fuseau de l'événement ; chaîne vide si non pointé ou date invalide. */
function checkedInLabel(iso: string, timeZone: string): string {
  if (!iso) return "";
  return utcToZonedInput(iso, timeZone).replace("T", " ");
}

/** Export des inscriptions : 14 colonnes historiques, puis « Source » et « Pointé à » (pointage jour J). */
export function registrationsCsv(regs: RegistrationRecord[], timeZone: string): string {
  return toCsv(
    [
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
    ],
    regs.map((r) => [
      r.reference,
      r.fullName,
      r.company,
      r.jobTitle,
      r.email,
      r.phone,
      r.activity,
      r.seats,
      STATUS[r.status],
      ATT[r.attendance],
      r.comment,
      r.marketingConsentAt ? "Oui" : "Non",
      r.createdAt,
      r.cancelledAt ?? "",
      r.source === "onsite" ? "Sur place" : "En ligne",
      checkedInLabel(r.checkedInAt, timeZone),
    ]),
  );
}
