// Fonctions pures du pointage de présence : recherche, regroupement, validation d'aide.
// Aucune dépendance (importé tel quel par les tests node) ; la vraie validation reste sur le serveur.

export type CheckinGuestView = { id: string; fullName: string; company: string; checkedIn: boolean };

export type CompanyGroup = { key: string; company: string; guests: CheckinGuestView[] };

/** Libellé du groupe des invités sans entreprise. */
export const NO_COMPANY_LABEL = "Autres invités";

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

export function filterGuests<T extends Pick<CheckinGuestView, "fullName" | "company">>(guests: readonly T[], query: string): T[] {
  return guests.filter((g) => matchesQuery(g, query));
}

const cmp = (a: string, b: string) => normalize(a).localeCompare(normalize(b), "fr");

/** Regroupe par entreprise (insensible à la casse et aux accents), entreprises puis personnes triées ; les sans-entreprise en dernier. */
export function groupByCompany(guests: readonly CheckinGuestView[]): CompanyGroup[] {
  const map = new Map<string, CompanyGroup>();
  for (const g of guests) {
    const label = g.company.trim().replace(/\s+/g, " ");
    const key = normalize(label);
    const k = key || "\u0000";
    let group = map.get(k);
    if (!group) {
      group = { key: k, company: label || NO_COMPANY_LABEL, guests: [] };
      map.set(k, group);
    }
    group.guests.push(g);
  }
  const groups = [...map.values()];
  for (const group of groups) group.guests.sort((a, b) => cmp(a.fullName, b.fullName) || a.id.localeCompare(b.id));
  groups.sort((a, b) => (a.key === "\u0000" ? 1 : b.key === "\u0000" ? -1 : cmp(a.company, b.company)));
  return groups;
}

export function countPresent(guests: readonly CheckinGuestView[]): number {
  return guests.reduce((n, g) => n + (g.checkedIn ? 1 : 0), 0);
}

/** Insère ou remplace un invité (mise à jour immédiate après un pointage, sans attendre le prochain rafraîchissement). */
export function upsertGuest(guests: readonly CheckinGuestView[], guest: CheckinGuestView): CheckinGuestView[] {
  const i = guests.findIndex((g) => g.id === guest.id);
  if (i === -1) return [...guests, guest];
  const next = guests.slice();
  next[i] = guest;
  return next;
}

/**
 * Prénom pour l'accueil : le premier mot qui n'est pas tout en majuscules (« KOUASSI Jean » → « Jean »),
 * sinon le premier mot. Chaîne vide si le nom est vide.
 */
export function firstNameOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const isUpper = (w: string) => /\p{L}/u.test(w) && w === w.toLocaleUpperCase("fr");
  return words.find((w) => !isUpper(w)) ?? words[0];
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

/**
 * Fusionne une liste serveur avec les personnes pointées pendant la session (réponse serveur parfois plus ancienne).
 * Renvoie la liste fusionnée et les pointages encore à conserver (ceux que le serveur ne montre pas encore comme présents).
 */
export function mergePending(
  list: readonly CheckinGuestView[],
  pending: ReadonlyMap<string, CheckinGuestView>,
): { guests: CheckinGuestView[]; pending: Map<string, CheckinGuestView> } {
  let guests = list.slice();
  const remaining = new Map<string, CheckinGuestView>();
  for (const [id, g] of pending) {
    if (!id) continue;
    if (list.find((x) => x.id === id)?.checkedIn) continue;
    guests = upsertGuest(guests, { ...g, checkedIn: true });
    remaining.set(id, g);
  }
  return { guests, pending: remaining };
}

/** Cherche une personne déjà pointée par nom et entreprise (insensible à la casse et aux accents). */
export function findCheckedIn(guests: readonly CheckinGuestView[], fullName: string, company: string): CheckinGuestView | null {
  const n = normalize(fullName);
  const c = normalize(company);
  return guests.find((g) => g.checkedIn && normalize(g.fullName) === n && normalize(g.company) === c) ?? null;
}
