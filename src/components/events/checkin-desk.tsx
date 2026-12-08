"use client";

import { ArrowLeft, Check, CheckCircle2, Loader2, Search, UserPlus, WifiOff, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  findCheckedIn,
  parseCounts,
  parseGuest,
  parseSearch,
  queryLongEnough,
  validateWalkin,
  type CheckinGuestView as Guest,
  type WalkinField,
} from "@/lib/events/checkin-search";

type Props = {
  slug: string;
  /** Clé secrète du lien : sert uniquement aux appels à /api/events/checkin (jamais affichée, jamais journalisée). */
  eventKey: string;
  title: string;
  dateLabel: string;
  placeLabel: string;
  initialCounts: Counts;
};

// --- Petit client typé de /api/events/checkin (contrat du lot 2) ---

type Counts = { present: number; total: number };
type SearchResponse = { guests: Guest[]; more: boolean };
type ArrivalResponse = { alreadyCheckedIn: boolean; guest: Guest };
type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; fields?: Record<string, string> };

const parseArrival = (d: Record<string, unknown>): ArrivalResponse | null => {
  const guest = parseGuest(d.guest);
  return guest ? { alreadyCheckedIn: d.alreadyCheckedIn === true, guest } : null;
};

/** Appel POST typé. Une réponse mal formée devient une erreur (statut 502), jamais une exception. */
async function post<T>(body: Record<string, unknown>, parse: (d: Record<string, unknown>) => T | null, outer?: AbortSignal): Promise<ApiResult<T>> {
  // AbortController + setTimeout plutôt qu'AbortSignal.timeout : absent des anciens iPad.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  const onOuterAbort = () => ctrl.abort();
  if (outer) {
    if (outer.aborted) ctrl.abort();
    else outer.addEventListener("abort", onOuterAbort);
  }
  try {
    const res = await fetch("/api/events/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: ctrl.signal,
    });
    const raw: unknown = await res.json().catch(() => null);
    const data = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
    if (res.ok && data && data.ok === true) {
      const parsed = parse(data);
      if (parsed) return { ok: true, data: parsed };
      return { ok: false, status: 502, error: "Réponse inattendue du serveur. Réessayez, ou adressez-vous à l'accueil." };
    }
    const fields = data && data.fields && typeof data.fields === "object" ? (data.fields as Record<string, string>) : undefined;
    return { ok: false, status: res.status, error: typeof data?.error === "string" ? data.error : "", fields };
  } catch {
    return { ok: false, status: 0, error: "" };
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", onOuterAbort);
  }
}

function friendlyError(status: number, error: string): string {
  if (status === 0) return "Connexion perdue. Vérifiez votre réseau puis réessayez.";
  if (status === 429) return "Trop de demandes en même temps. Patientez quelques secondes puis réessayez.";
  if (status === 404) return error || "Cette inscription est introuvable. Adressez-vous à l'accueil.";
  return error || "Une erreur est survenue. Réessayez, ou adressez-vous à l'accueil.";
}

// --- Styles ---

const focusRing = "outline-none focus-visible:ring-4 focus-visible:ring-brand-500/50";
const inputCls = `mt-2 block min-h-14 w-full rounded-2xl border-2 border-ink-900/25 bg-white px-4 py-3 text-lg text-ink-900 placeholder:text-ink-900/50 aria-[invalid=true]:border-red-600 ${focusRing} focus:border-brand-600`;
const primaryBtn = `inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-brand-600 px-6 py-4 text-xl font-bold text-white motion-safe:transition hover:bg-brand-500 disabled:opacity-60 ${focusRing}`;
const secondaryBtn = `inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-ink-900/25 bg-white px-5 py-3 text-lg font-semibold text-ink-900 motion-safe:transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-60 ${focusRing}`;

export function CheckinDesk({ slug, eventKey, title, dateLabel, placeLabel, initialCounts }: Props) {
  const [counts, setCounts] = useState<Counts>(initialCounts);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ guests: Guest[]; more: boolean; query: string } | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchLost, setSearchLost] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [view, setView] = useState<"list" | "walkin">("list");
  const [selected, setSelected] = useState<Guest | null>(null);
  const [welcome, setWelcome] = useState<{ name: string; already: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [conn, setConn] = useState<"ok" | "lost" | "invalid">("ok");
  const [announce, setAnnounce] = useState("");
  const [walkinName, setWalkinName] = useState("");

  const searchRef = useRef<HTMLInputElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const savedScroll = useRef(0);
  const refreshSeq = useRef(0);
  const lock = useRef(false);
  const connRef = useRef<"ok" | "lost" | "invalid">("ok");

  const setConnection = useCallback((next: "ok" | "lost" | "invalid") => {
    connRef.current = next;
    setConn(next);
  }, []);

  /** Change la saisie ; sous 3 caractères, résultats et états de recherche sont remis à zéro. */
  const changeQuery = useCallback((value: string) => {
    setQuery(value);
    if (!queryLongEnough(value)) {
      setResults(null);
      setSearching(false);
      setSearchLost(false);
    }
  }, []);

  /** Compteurs : une réponse plus ancienne que la dernière demande est ignorée. */
  const refresh = useCallback(async () => {
    const seq = ++refreshSeq.current;
    const r = await post({ slug, key: eventKey, action: "list" }, parseCounts);
    if (seq !== refreshSeq.current) return;
    if (r.ok) {
      setCounts(r.data);
      setConnection("ok");
    } else {
      setConnection(r.status === 404 || r.status === 401 || r.status === 403 ? "invalid" : "lost");
    }
  }, [slug, eventKey, setConnection]);

  // Rafraîchissement automatique : toutes les 20 s, plus vite après une coupure ; mis en pause onglet masqué.
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      if (!document.hidden) await refresh();
      // Lien invalide : inutile de réessayer, la boucle s'arrête.
      if (!stopped && connRef.current !== "invalid") timer = setTimeout(loop, connRef.current === "ok" ? 20000 : 8000);
    };
    timer = setTimeout(loop, 20000);
    const onVisible = () => {
      if (!document.hidden && connRef.current !== "invalid") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  // Recherche côté serveur dès 3 caractères : délai de 250 ms, requête précédente annulée, réponses obsolètes ignorées.
  useEffect(() => {
    const q = query.trim();
    if (!queryLongEnough(q)) return;
    const ctrl = new AbortController();
    let retry: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(async () => {
      setSearching(true);
      const r = await post<SearchResponse>({ slug, key: eventKey, action: "search", query: q }, parseSearch, ctrl.signal);
      // Saisie plus récente ou démontage : réponse obsolète, ignorée.
      if (ctrl.signal.aborted) return;
      setSearching(false);
      if (r.ok) {
        setResults({ ...r.data, query: q });
        setSearchLost(false);
        if (connRef.current === "lost") setConnection("ok");
      } else if (r.status === 404 || r.status === 401 || r.status === 403) {
        setConnection("invalid");
        setResults(null);
      } else {
        // Connexion perdue, limite atteinte ou erreur : on garde la saisie et on réessaie.
        setSearchLost(true);
        retry = setTimeout(() => setRetryTick((n) => n + 1), r.status === 429 ? 6000 : 3000);
      }
    }, 250);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
      if (retry) clearTimeout(retry);
    };
  }, [query, retryTick, slug, eventKey, setConnection]);

  // Focus automatique du champ de recherche sur tablette seulement (pas de clavier forcé sur mobile).
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) searchRef.current?.focus();
  }, []);

  // Défilement : haut de page pour le formulaire, position retrouvée au retour à la recherche.
  useEffect(() => {
    window.scrollTo(0, view === "list" ? savedScroll.current : 0);
  }, [view]);

  const overlayOpen = selected !== null || welcome !== null;
  useEffect(() => {
    if (!overlayOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [overlayOpen]);

  useEffect(() => {
    if (selected) primaryRef.current?.focus();
  }, [selected]);

  const finishWelcome = useCallback(() => {
    setWelcome(null);
    setAnnounce("");
    changeQuery("");
    setView("list");
    window.scrollTo(0, 0);
    if (window.matchMedia("(min-width: 768px)").matches) searchRef.current?.focus();
  }, [changeQuery]);

  useEffect(() => {
    if (!welcome) return;
    doneRef.current?.focus();
    const id = setTimeout(finishWelcome, 5000);
    return () => clearTimeout(id);
  }, [welcome, finishWelcome]);

  const present = counts.present;
  const total = counts.total;
  const q = query.trim();
  const longEnough = queryLongEnough(q);
  const shown = longEnough && results ? results : null;

  function recordArrival(guest: Guest, already: boolean, created = false) {
    // Id vide = faux succès du champ piège : aucun compteur modifié.
    if (guest.id && !already) {
      setCounts((c) => ({ present: c.present + 1, total: c.total + (created ? 1 : 0) }));
    }
    setSelected(null);
    changeQuery("");
    setView("list");
    setWelcome({ name: guest.fullName.trim(), already });
    setAnnounce(`Bienvenue, ${guest.fullName.trim()}. Votre présence est enregistrée.`);
    void refresh();
  }

  function openGuest(g: Guest, opener: HTMLElement) {
    openerRef.current = opener;
    setDialogError("");
    setSelected(g);
  }

  function closeGuest() {
    setSelected(null);
    setDialogError("");
    const opener = openerRef.current;
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus();
    });
  }

  async function confirmGuest() {
    if (!selected || lock.current) return;
    lock.current = true;
    setBusy(true);
    setDialogError("");
    const r = await post({ slug, key: eventKey, action: "checkin", registrationId: selected.id }, parseArrival);
    lock.current = false;
    setBusy(false);
    if (r.ok) {
      recordArrival({ ...r.data.guest, checkedIn: true }, r.data.alreadyCheckedIn);
    } else {
      setDialogError(friendlyError(r.status, r.error));
      if (r.status === 404 || r.status === 409) {
        void refresh();
        setRetryTick((n) => n + 1);
      }
    }
  }

  /** Après un délai dépassé : cherche la personne (nom + entreprise) côté serveur pour éviter un doublon. "unknown" = recherche impossible. */
  async function findAfterTimeout(fullName: string, company: string): Promise<Guest | null | "unknown"> {
    const r = await post<SearchResponse>({ slug, key: eventKey, action: "search", query: `${fullName} ${company}`.slice(0, 80) }, parseSearch);
    if (!r.ok) return "unknown";
    return findCheckedIn(r.data.guests, fullName, company);
  }

  function openWalkin() {
    savedScroll.current = window.scrollY;
    setWalkinName(q);
    setView("walkin");
  }

  function backToList() {
    setView("list");
  }

  const walkinCta = (
    <button type="button" onClick={openWalkin} className={secondaryBtn}>
      <UserPlus className="size-6 shrink-0" aria-hidden />
      <span>
        Je ne trouve pas mon nom <span aria-hidden>→</span> M&apos;inscrire sur place
      </span>
    </button>
  );

  return (
    <>
      {/* Annonces pour les lecteurs d'écran : région permanente, hors du bloc inert */}
      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>
      <div inert={overlayOpen} className="min-h-dvh bg-paper text-ink-900">
        <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
          <div hidden={view !== "list"}>
            <header className="pt-6 pb-4 sm:pt-8">
              <h1 className="font-display text-2xl leading-tight font-bold text-balance sm:text-3xl">{title}</h1>
              <p className="mt-1 text-lg text-ink-900/75">
                {dateLabel} · {placeLabel}
              </p>
              <p className="mt-4 text-xl font-semibold">Bienvenue ! Saisissez votre nom ou celui de votre entreprise</p>
              <p className="mt-2 text-lg text-ink-900/70">
                {present} {present > 1 ? "présents" : "présent"} sur {total} {total > 1 ? "invités" : "invité"}
              </p>
            </header>

            <div aria-live="polite" className="empty:hidden">
              {conn === "lost" && (
                <p className="mb-3 flex items-center gap-3 rounded-2xl bg-amber-100 px-4 py-3 text-lg font-medium text-amber-900">
                  <WifiOff className="size-6 shrink-0" aria-hidden />
                  Connexion perdue, nouvel essai…
                </p>
              )}
              {conn === "invalid" && (
                <p role="alert" className="mb-3 rounded-2xl bg-red-100 px-4 py-3 text-lg font-medium text-red-900">
                  Ce lien de pointage n&apos;est plus valide. Demandez à l&apos;accueil.
                </p>
              )}
            </div>

            <div className="sticky top-0 z-10 -mx-4 space-y-3 bg-paper/95 px-4 pt-2 pb-4 backdrop-blur sm:-mx-6 sm:px-6">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 text-ink-900/60" aria-hidden />
                <input
                  ref={searchRef}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-label="Rechercher votre nom ou votre entreprise"
                  placeholder="Votre nom ou entreprise"
                  value={query}
                  onChange={(e) => changeQuery(e.target.value)}
                  className={`block min-h-16 w-full rounded-2xl border-2 border-ink-900/30 bg-white py-3 pr-16 pl-14 text-xl text-ink-900 placeholder:text-ink-900/55 focus:border-brand-600 ${focusRing}`}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Effacer la recherche"
                    onClick={() => {
                      changeQuery("");
                      searchRef.current?.focus();
                    }}
                    className={`absolute top-1/2 right-1.5 grid size-14 -translate-y-1/2 place-items-center rounded-xl text-ink-900/70 hover:text-ink-900 ${focusRing}`}
                  >
                    <X className="size-6" aria-hidden />
                  </button>
                )}
              </div>
              {walkinCta}
            </div>

            <div aria-live="polite" className="sr-only">
              {shown ? (shown.guests.length === 0 ? "Aucun résultat." : `${shown.guests.length} résultat${shown.guests.length > 1 ? "s" : ""}.`) : ""}
            </div>

            <div className="mt-2 min-h-8 px-1 text-lg text-ink-900/65">
              {!longEnough ? (
                "Tapez au moins 3 lettres de votre nom ou de votre entreprise"
              ) : searchLost ? (
                <span className="flex items-center gap-2 font-medium text-amber-900">
                  <WifiOff className="size-5 shrink-0" aria-hidden />
                  Connexion perdue, nouvel essai…
                </span>
              ) : searching ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
                  Recherche…
                </span>
              ) : null}
            </div>

            {longEnough && shown && shown.guests.length === 0 && shown.query === q ? (
              <div className="mt-2 rounded-3xl bg-white p-6 text-center ring-2 ring-ink-900/10 sm:p-8">
                <p className="text-xl font-semibold text-balance">Aucun invité trouvé pour « {shown.query} »</p>
                <p className="mt-2 text-lg text-ink-900/70">Pas de souci, vous pouvez vous inscrire en quelques secondes.</p>
                <button type="button" onClick={openWalkin} className={`${primaryBtn} mt-5`}>
                  <UserPlus className="size-7 shrink-0" aria-hidden />
                  M&apos;inscrire sur place
                </button>
              </div>
            ) : (
              longEnough &&
              shown &&
              shown.guests.length > 0 && (
                <div className="mt-2 space-y-4">
                  <ul className="space-y-3">
                    {shown.guests.map((g) => (
                      <li key={g.id}>
                        {g.checkedIn ? (
                          <div className="flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-emerald-100 px-5 py-3 text-emerald-950 ring-2 ring-emerald-700/40">
                            <span>
                              <span className="block text-xl font-semibold">{g.fullName}</span>
                              {g.company && <span className="block text-lg text-emerald-900/80">{g.company}</span>}
                            </span>
                            <span className="flex shrink-0 items-center gap-2 text-lg font-bold text-emerald-800">
                              <Check className="size-6" aria-hidden />
                              Présent(e)
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => openGuest(g, e.currentTarget)}
                            className={`flex min-h-16 w-full flex-col items-start justify-center rounded-2xl bg-white px-5 py-3 text-left text-ink-900 ring-2 ring-ink-900/20 motion-safe:transition hover:ring-brand-500 active:bg-brand-50 ${focusRing}`}
                          >
                            <span className="text-xl font-semibold">{g.fullName}</span>
                            {g.company && <span className="text-lg text-ink-900/70">{g.company}</span>}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  {shown.more && <p className="px-1 text-lg font-medium text-ink-900/75">Précisez votre saisie pour voir les autres résultats</p>}
                </div>
              )
            )}
          </div>

          {view === "walkin" && (
            <WalkinForm
              slug={slug}
              eventKey={eventKey}
              initialName={walkinName}
              onBack={backToList}
              onDone={(guest) => recordArrival(guest, false, true)}
              findAfterTimeout={findAfterTimeout}
            />
          )}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/70 md:items-center md:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            onKeyDown={(e) => {
              if (e.key === "Escape" && !busy) closeGuest();
            }}
            className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl motion-safe:transition motion-safe:duration-200 starting:translate-y-8 starting:opacity-0 md:rounded-3xl"
          >
            <h2 id="confirm-title" className="text-center text-2xl font-bold">
              C&apos;est bien vous ?
            </h2>
            <div className="mt-5 rounded-2xl bg-brand-600/10 px-4 py-5 text-center">
              <p className="text-2xl font-bold text-balance">{selected.fullName}</p>
              {selected.company && <p className="mt-1 text-lg text-ink-900/75">{selected.company}</p>}
            </div>
            {dialogError && (
              <p role="alert" className="mt-4 rounded-2xl bg-red-100 px-4 py-3 text-lg font-medium text-red-900">
                {dialogError}
              </p>
            )}
            <div className="mt-6 space-y-3">
              <button ref={primaryRef} type="button" onClick={confirmGuest} disabled={busy} className={`${primaryBtn} min-h-20 text-2xl`}>
                {busy ? <Loader2 className="size-7 animate-spin motion-reduce:animate-none" aria-hidden /> : <CheckCircle2 className="size-7" aria-hidden />}
                {busy ? "Enregistrement…" : "Oui, je suis présent(e)"}
              </button>
              <button type="button" onClick={closeGuest} disabled={busy} className={secondaryBtn}>
                Ce n&apos;est pas moi
              </button>
            </div>
          </div>
        </div>
      )}

      {welcome && (
        <div role="status" className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-emerald-700 px-6 text-center text-white">
          <CheckCircle2 className="size-24" aria-hidden />
          <h2 className="mt-6 font-display text-4xl font-bold text-balance sm:text-5xl">Bienvenue{welcome.name ? `, ${welcome.name}` : ""} !</h2>
          <p className="mt-4 text-2xl text-balance">{welcome.already ? "Votre présence était déjà enregistrée." : "Votre présence est enregistrée."}</p>
          <button
            ref={doneRef}
            type="button"
            onClick={finishWelcome}
            className="mt-10 inline-flex min-h-16 min-w-56 items-center justify-center rounded-2xl bg-white px-8 py-4 text-2xl font-bold text-emerald-800 outline-none hover:bg-emerald-50 focus-visible:ring-4 focus-visible:ring-white/70"
          >
            Terminé
          </button>
          <p className="mt-4 text-lg text-white/90">Retour automatique à l&apos;accueil dans quelques secondes.</p>
        </div>
      )}
    </>
  );
}

// --- Inscription sur place ---

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-lg font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-base text-ink-900/70">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-base font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

const FIELD_KEYS: WalkinField[] = ["fullName", "company", "jobTitle", "phone", "email", "consentProcessing"];

function WalkinForm({
  slug,
  eventKey,
  initialName,
  onBack,
  onDone,
  findAfterTimeout,
}: {
  slug: string;
  eventKey: string;
  initialName: string;
  onBack: () => void;
  onDone: (guest: Guest) => void;
  findAfterTimeout: (fullName: string, company: string) => Promise<Guest | null | "unknown">;
}) {
  const [values, setValues] = useState({ fullName: initialName, company: "", jobTitle: "", phone: "", email: "" });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<WalkinField, string>>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  /** Un envoi a expiré sans réponse : on vérifie dans la liste avant de renvoyer, pour ne pas créer de doublon. */
  const mustVerify = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const set = (k: keyof typeof values) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [k]: e.target.value }));
  const a11y = (k: WalkinField) => ({
    "aria-invalid": errors[k] ? (true as const) : undefined,
    "aria-describedby": [errors[k] ? `${k}-err` : "", k === "email" ? "email-hint" : ""].filter(Boolean).join(" ") || undefined,
  });

  function focusFirstInvalid() {
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const local = validateWalkin({ ...values, consent });
    setErrors(local);
    setFormError("");
    if (Object.keys(local).length > 0) {
      focusFirstInvalid();
      return;
    }
    const honeypot = String(new FormData(e.currentTarget).get("website") ?? "");
    lock.current = true;
    setBusy(true);
    const email = values.email.trim();
    if (mustVerify.current) {
      const found = await findAfterTimeout(values.fullName, values.company);
      if (found === "unknown") {
        lock.current = false;
        setBusy(false);
        setFormError("Connexion perdue. Vérifiez votre réseau puis réessayez : votre présence n'a peut-être pas encore été enregistrée.");
        return;
      }
      mustVerify.current = false;
      if (found) {
        lock.current = false;
        setBusy(false);
        onDone({ ...found, checkedIn: true });
        return;
      }
    }
    const r = await post({
      slug,
      key: eventKey,
      action: "walkin",
      fullName: values.fullName.trim(),
      company: values.company.trim(),
      jobTitle: values.jobTitle.trim(),
      phone: values.phone.trim(),
      ...(email ? { email } : {}),
      consentProcessing: true,
      website: honeypot,
    }, parseArrival);
    lock.current = false;
    setBusy(false);
    if (r.ok) {
      onDone({ ...r.data.guest, checkedIn: true });
      return;
    }
    if (r.status === 0) mustVerify.current = true;
    const fieldErrors: Partial<Record<WalkinField, string>> = {};
    for (const k of FIELD_KEYS) {
      const m = r.fields?.[k];
      if (typeof m === "string" && m) fieldErrors[k] = m;
    }
    setErrors(fieldErrors);
    setFormError(Object.keys(fieldErrors).length > 0 ? "Vérifiez les champs signalés en rouge." : friendlyError(r.status, r.error));
    if (Object.keys(fieldErrors).length > 0) focusFirstInvalid();
  }

  return (
    <div className="pt-4 pb-8 sm:pt-6">
      <button type="button" onClick={onBack} className={`${secondaryBtn} w-auto`}>
        <ArrowLeft className="size-6" aria-hidden />
        Retour à la recherche
      </button>
      <h1 ref={headingRef} tabIndex={-1} className="mt-5 font-display text-3xl font-bold outline-none">
        M&apos;inscrire sur place
      </h1>
      <p className="mt-2 text-lg text-ink-900/75">Quelques informations et c&apos;est terminé. Les champs marqués * sont obligatoires.</p>

      <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Inscription sur place" className="mt-6 space-y-5">
        <Field id="fullName" label="Nom et prénom *" error={errors.fullName}>
          <input id="fullName" name="fullName" type="text" autoComplete="name" required maxLength={120} value={values.fullName} onChange={set("fullName")} className={inputCls} {...a11y("fullName")} />
        </Field>
        <Field id="company" label="Entreprise *" error={errors.company}>
          <input id="company" name="company" type="text" autoComplete="organization" required maxLength={120} value={values.company} onChange={set("company")} className={inputCls} {...a11y("company")} />
        </Field>
        <Field id="jobTitle" label="Fonction *" error={errors.jobTitle}>
          <input id="jobTitle" name="jobTitle" type="text" autoComplete="organization-title" required maxLength={120} value={values.jobTitle} onChange={set("jobTitle")} className={inputCls} {...a11y("jobTitle")} />
        </Field>
        <Field id="phone" label="Téléphone *" error={errors.phone}>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={30} placeholder="+225 …" value={values.phone} onChange={set("phone")} className={inputCls} {...a11y("phone")} />
        </Field>
        <Field id="email" label="E-mail (facultatif)" hint="Pour recevoir les informations de l'événement." error={errors.email}>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} value={values.email} onChange={set("email")} className={inputCls} {...a11y("email")} />
        </Field>

        {/* Champ piège : invisible pour les personnes, rempli par les robots */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Site web
            <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        <div>
          <label className="flex cursor-pointer gap-4 rounded-2xl bg-white p-4 ring-2 ring-ink-900/15">
            <input
              type="checkbox"
              name="consentProcessing"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className={`mt-0.5 size-7 shrink-0 accent-brand-600 ${focusRing}`}
              {...a11y("consentProcessing")}
            />
            <span className="text-lg">
              J&apos;accepte que ImmoTopia (Alliance Consultants RCI) enregistre ces informations pour la gestion de l&apos;événement (
              <a href="/confidentialite" target="_blank" rel="noopener noreferrer" className={`underline ${focusRing}`}>
                politique de confidentialité
              </a>
              ). *
            </span>
          </label>
          {errors.consentProcessing && (
            <p id="consentProcessing-err" className="mt-1.5 text-base font-medium text-red-700">
              {errors.consentProcessing}
            </p>
          )}
        </div>

        <div aria-live="assertive">
          {formError && (
            <p role="alert" className="rounded-2xl bg-red-100 px-4 py-3 text-lg font-medium text-red-900">
              {formError}
            </p>
          )}
        </div>

        <button type="submit" disabled={busy} className={`${primaryBtn} min-h-20 text-2xl`}>
          {busy ? <Loader2 className="size-7 animate-spin motion-reduce:animate-none" aria-hidden /> : <CheckCircle2 className="size-7" aria-hidden />}
          {busy ? "Enregistrement…" : "Valider ma présence"}
        </button>
      </form>
    </div>
  );
}
