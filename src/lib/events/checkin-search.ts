// Fonctions pures du pointage de présence : recherche, validation d'aide.
// Aucune dépendance (importé tel quel par les tests node) ; la vraie validation reste sur le serveur.

export type CheckinGuestView = { id: string; fullName: string; company: string; checkedIn: boolean };

/** Minuscules, sans accents ni ponctuation, espaces réduits : « N’Guessan-Éric » → « n guessan eric ». */
export function normalize(input: string): string {
  return String(input ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Mots de la recherche, normalisés. */
export function tokenize(query: string): string[] {
  const n = normalize(query);
  return n ? n.split(" ") : [];
}

/** Vrai si chaque mot de la recherche figure dans le nom ou l'entreprise (ordre indifférent). Recherche vide : tout correspond. */
export function matchesQuery(guest: Pick<CheckinGuestView, "fullName" | "company">, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const hay = `${normalize(guest.fullName)} ${normalize(guest.company)}`;
  return tokens.every((t) => hay.includes(t));
}

/** Longueur minimale d'une recherche (lettres et chiffres, espaces non comptés) avant d'interroger le serveur. */
export const MIN_QUERY_LENGTH = 3;

export function queryLongEnough(query: string): boolean {
  return normalize(query).replace(/ /g, "").length >= MIN_QUERY_LENGTH;
}

export function filterGuests<T extends Pick<CheckinGuestView, "fullName" | "company">>(guests: readonly T[], query: string): T[] {
  return guests.filter((g) => matchesQuery(g, query));
}

// --- Inscription sur place : validation d'aide côté client ---

export type WalkinValues = { fullName: string; company: string; jobTitle: string; phone: string; email: string; consent: boolean };
export type WalkinField = "fullName" | "company" | "jobTitle" | "phone" | "email" | "consentProcessing";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateWalkin(v: WalkinValues): Partial<Record<WalkinField, string>> {
  const errors: Partial<Record<WalkinField, string>> = {};
  const name = v.fullName.trim();
  if (name.length < 3 || !/\s/.test(name)) errors.fullName = "Indiquez votre nom et votre prénom.";
  if (v.company.trim().length < 2) errors.company = "Indiquez le nom de votre entreprise.";
  if (v.jobTitle.trim().length < 2) errors.jobTitle = "Indiquez votre fonction.";
  const digits = v.phone.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) errors.phone = "Indiquez un numéro valide (ex. +225 01 02 03 04 05).";
  const email = v.email.trim();
  if (email && !EMAIL.test(email)) errors.email = "Cette adresse e-mail semble incorrecte. Corrigez-la ou laissez le champ vide.";
  if (!v.consent) errors.consentProcessing = "Cochez cette case pour valider votre présence.";
  return errors;
}

// --- Détection de la route de pointage (la clé est dans l'URL : aucun suivi d'audience ni bandeau) ---

/** Vrai pour `/evenements/<slug>/presence`, avec ou sans préfixe de langue (`/fr`, `/en`) et avec ou sans `/` final. */
export function isCheckinPath(pathname: string | null | undefined): boolean {
  if (typeof pathname !== "string") return false;
  return /^(?:\/(?:fr|en))?\/evenements\/[^/]+\/presence\/?$/.test(pathname);
}

// --- Réponses de l'API : validation de la forme ---

/** Invité bien formé (id et nom de type texte), sinon null. L'id peut être vide (faux succès du champ piège). */
export function parseGuest(x: unknown): CheckinGuestView | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.fullName !== "string") return null;
  return { id: o.id, fullName: o.fullName, company: typeof o.company === "string" ? o.company : "", checkedIn: o.checkedIn === true };
}

/** Réponse `search` : invités bien formés (sans id ignorés) et indicateur `more`, sinon null. */
export function parseSearch(d: Record<string, unknown>): { guests: CheckinGuestView[]; more: boolean } | null {
  const guests = parseGuestList(d.guests);
  return guests ? { guests, more: d.more === true } : null;
}

/** Réponse `list` : compteurs entiers positifs et titre, sinon null. */
export function parseCounts(d: Record<string, unknown>): { present: number; total: number } | null {
  const ok = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
  return ok(d.present) && ok(d.total) ? { present: d.present, total: d.total } : null;
}

/** Liste d'invités : null si ce n'est pas un tableau ; les entrées mal formées ou sans id sont ignorées. */
export function parseGuestList(x: unknown): CheckinGuestView[] | null {
  if (!Array.isArray(x)) return null;
  const out: CheckinGuestView[] = [];
  for (const item of x) {
    const g = parseGuest(item);
    if (g && g.id) out.push(g);
  }
  return out;
}

/** Cherche une personne déjà pointée par nom et entreprise (insensible à la casse et aux accents). */
export function findCheckedIn(guests: readonly CheckinGuestView[], fullName: string, company: string): CheckinGuestView | null {
  const n = normalize(fullName);
  const c = normalize(company);
  return guests.find((g) => g.checkedIn && normalize(g.fullName) === n && normalize(g.company) === c) ?? null;
}
