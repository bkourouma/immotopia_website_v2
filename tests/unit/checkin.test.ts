import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, it, beforeEach, after, mock } from "node:test";

process.env.EVENTS_DB_PATH = ":memory:";

const load = (rel: string) => import(new URL(`../../${rel}`, import.meta.url).href);
const dbm = await load("src/lib/events/db.ts");
const svc = await load("src/lib/events/service.ts");
const val = await load("src/lib/events/validation.ts");
const { matinales } = await load("src/lib/events/seed-data.ts");

const SLUG = "matinales-immobilier-digital-2026";
const online = (n: number, extra: Record<string, unknown> = {}) => ({
  fullName: `Invité Numéro${n}`,
  company: `Société ${n}`,
  jobTitle: "Directeur",
  email: `p${n}@example.ci`,
  phone: "+225 01 02 03 04 05",
  activity: "Syndic de copropriété",
  seats: 1,
  comment: "",
  consentProcessing: true,
  consentMarketing: false,
  ...extra,
});
// L'e-mail est obligatoire à l'inscription sur place : par défaut il est dérivé du nom, donc distinct d'une personne à l'autre.
const walk = (extra: Record<string, unknown> = {}) => {
  const fullName = String(extra.fullName ?? "Kofi Mensah");
  return {
    fullName,
    company: "Agence Cocody",
    jobTitle: "Gérant",
    email: `${fullName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.ci`,
    phone: "+225 07 08 09 10 11",
    ...extra,
  };
};

function seed(overrides: Record<string, unknown> = {}) {
  return svc.upsertEventBySlug({ ...matinales, directSeats: 0, publicationStatus: "published", ...overrides }, true).event;
}
const count = (sql: string, ...args: unknown[]) => Number((dbm.getDb().prepare(sql).get(...args) as { n: number }).n);

/** Inscription sur place SANS e-mail, insérée directement en base : la saisie l'interdit désormais, mais des données existantes ou historiques peuvent en contenir. */
function insertWalkInNoEmail(eventId: string, fullName: string) {
  const id = randomUUID();
  const ts = new Date().toISOString();
  const reference = `SP-${id.slice(0, 8)}`;
  dbm.getDb().prepare(
    `INSERT INTO event_registrations (id, reference, event_id, full_name, company, job_title, email, phone, activity, seats, comment, status, attendance, source, checked_in_at, waitlist_reason, company_key, cancel_token, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,1,'','confirmed','present','onsite',?,'',?,?,?,?)`,
  ).run(id, reference, eventId, fullName, "Agence Cocody", "Gérant", "", "+225 07 08 09 10 11", "Autre", ts, "agence cocody", randomBytes(18).toString("base64url"), ts, ts);
  return id;
}

// Horloge figée avant l'événement du seed (10 décembre 2026) : les tests ne dépendent pas de la date du jour.
mock.timers.enable({ apis: ["Date"], now: new Date("2026-11-15T09:00:00Z") });
after(() => mock.timers.reset());

beforeEach(() => {
  dbm.closeDb();
});

describe("migration du pointage", () => {
  it("met à niveau une base existante sans perdre de données et accepte les e-mails vides", () => {
    const dir = mkdtempSync(join(tmpdir(), "checkin-mig-"));
    const file = join(dir, "events.db");
    const previous = process.env.EVENTS_DB_PATH;
    try {
      process.env.EVENTS_DB_PATH = file;
      dbm.closeDb();
      const ev = seed();
      const r = svc.registerForEvent(SLUG, online(1));
      assert.equal(r.ok, true);
      dbm.closeDb();

      // On ramène la base à l'état de la version 3 (avant le pointage).
      const raw = new DatabaseSync(file);
      raw.exec(`
        DROP INDEX registrations_unique_active_idx;
        CREATE UNIQUE INDEX registrations_unique_active_idx ON event_registrations (event_id, email) WHERE status <> 'cancelled';
        ALTER TABLE events DROP COLUMN checkin_key;
        ALTER TABLE event_registrations DROP COLUMN source;
        ALTER TABLE event_registrations DROP COLUMN checked_in_at;
        PRAGMA user_version = 3;
      `);
      raw.close();

      const db = dbm.getDb();
      assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 4);
      const migrated = svc.getRegistration(r.registration.id);
      assert.equal(migrated.fullName, "Invité Numéro1");
      assert.equal(migrated.source, "online");
      assert.equal(migrated.checkedInAt, "");
      assert.equal(svc.getEventById(ev.id).checkinKey, "");

      // L'unicité reste appliquée pour un vrai e-mail, mais pas pour les e-mails vides.
      assert.equal(svc.registerForEvent(SLUG, online(1)).code, "duplicate");
      const a = insertWalkInNoEmail(ev.id, "Sans Mail Un");
      const b = insertWalkInNoEmail(ev.id, "Sans Mail Deux");
      assert.notEqual(a, b);
    } finally {
      dbm.closeDb();
      process.env.EVENTS_DB_PATH = previous;
      try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      } catch {
        // Windows peut garder le fichier WAL verrouillé un instant : le dossier est temporaire, on ne fait pas échouer le test.
      }
    }
  });
});

describe("clé d'accès au pointage", () => {
  it("est créée une fois, stable, aléatoire (24 octets en base64url)", () => {
    const ev = seed();
    assert.equal(svc.getEventById(ev.id).checkinKey, "");
    const k = svc.ensureCheckinKey(ev.id);
    assert.match(k, /^[A-Za-z0-9_-]{32}$/);
    assert.equal(svc.ensureCheckinKey(ev.id), k);
    assert.equal(svc.getEventById(ev.id).checkinKey, k);
  });

  it("est refusée sur un événement inconnu", () => {
    seed();
    assert.throws(() => svc.ensureCheckinKey("inconnu"));
    assert.throws(() => svc.rotateCheckinKey("inconnu"));
  });

  it("la rotation invalide l'ancienne clé", () => {
    const ev = seed();
    const old = svc.ensureCheckinKey(ev.id);
    const next = svc.rotateCheckinKey(ev.id);
    assert.notEqual(next, old);
    assert.equal(svc.checkinKeyValid(SLUG, old), null);
    assert.equal(svc.checkinKeyValid(SLUG, next).id, ev.id);
  });

  it("n'est valide qu'avec la bonne clé, jamais si la clé de l'événement est vide", () => {
    const ev = seed();
    assert.equal(svc.checkinKeyValid(SLUG, ""), null, "clé vide et clé d'événement vide");
    assert.equal(svc.checkinKeyValid(SLUG, "n'importe quoi"), null);
    const k = svc.ensureCheckinKey(ev.id);
    assert.equal(svc.checkinKeyValid(SLUG, k).slug, SLUG);
    assert.equal(svc.checkinKeyValid(SLUG, k + "x"), null);
    assert.equal(svc.checkinKeyValid(SLUG, k.slice(0, -1)), null);
    assert.equal(svc.checkinKeyValid(SLUG, ""), null);
    assert.equal(svc.checkinKeyValid("autre-evenement", k), null);
    assert.equal(svc.checkinKeyValid(SLUG, undefined), null);
  });

  it("la mise à jour de l'événement ne touche pas à la clé", () => {
    const ev = seed();
    const k = svc.ensureCheckinKey(ev.id);
    seed({ title: "Titre modifié" });
    assert.equal(svc.getEventById(ev.id).checkinKey, k);
  });
});

describe("liste de pointage", () => {
  it("expose uniquement id, nom, entreprise et état, triés par entreprise puis nom sans tenir compte de la casse ni des accents", () => {
    const ev = seed();
    const mk = (n: number, fullName: string, company: string) => svc.registerForEvent(SLUG, online(n, { fullName, company }));
    mk(1, "Zoé Bamba", "Émeraude Immo");
    mk(2, "Adama Traoré", "émeraude immo");
    mk(3, "Yao Kouassi", "Agence Zéta");
    mk(4, "Éric Dosso", "Zénith");
    const list = svc.listCheckinGuests(ev.id);
    assert.deepEqual(
      list.map((g: { fullName: string }) => g.fullName),
      ["Yao Kouassi", "Adama Traoré", "Zoé Bamba", "Éric Dosso"],
    );
    for (const g of list) assert.deepEqual(Object.keys(g).sort(), ["checkedIn", "company", "fullName", "id"]);
    assert.ok(list.every((g: { checkedIn: boolean }) => g.checkedIn === false));
  });

  it("inclut la liste d'attente, exclut les annulés et les autres événements", () => {
    const ev = seed({ capacity: 1 });
    const a = svc.registerForEvent(SLUG, online(1));
    const w = svc.registerForEvent(SLUG, online(2));
    const c = svc.registerForEvent(SLUG, online(3));
    assert.equal(w.registration.status, "waitlist");
    svc.cancelRegistration(c.registration.id);
    const other = svc.createEvent({ ...matinales, slug: "autre", directSeats: 0 });
    const list = svc.listCheckinGuests(ev.id);
    assert.deepEqual(list.map((g: { id: string }) => g.id).sort(), [a.registration.id, w.registration.id].sort());
    assert.equal(svc.listCheckinGuests(other.id).length, 0);
  });

  it("reflète l'état pointé", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1));
    svc.checkIn(ev.id, a.registration.id);
    assert.equal(svc.listCheckinGuests(ev.id)[0].checkedIn, true);
  });
});

describe("recherche de pointage côté serveur", () => {
  const reg = (ev: { id: string }, fullName: string, company: string, extra: Record<string, unknown> = {}) =>
    svc.registerForEvent(SLUG, online(Math.floor(Math.random() * 1e6), { fullName, company, ...extra })).registration;

  it("exige 3 caractères et renvoie une liste vide en dessous", () => {
    const ev = seed();
    reg(ev, "Aïcha Traoré", "Alliance Consultants");
    for (const q of ["", "  ", "ai", "a b", "é!"]) assert.deepEqual(svc.searchCheckinGuests(ev.id, q), { guests: [], more: false }, q);
    assert.equal(svc.searchCheckinGuests(ev.id, "aic").guests.length, 1);
  });

  it("insensible aux accents, à la casse et à l'ordre des mots, sur le nom ET l'entreprise", () => {
    const ev = seed();
    const a = reg(ev, "Aïcha Traoré", "Alliance Consultants");
    reg(ev, "Jean Kouassi", "Société Générale");
    const ids = (q: string) => svc.searchCheckinGuests(ev.id, q).guests.map((g: { id: string }) => g.id);
    assert.deepEqual(ids("AICHA"), [a.id]);
    assert.deepEqual(ids("traore aicha"), [a.id]);
    assert.deepEqual(ids("alliance"), [a.id]);
    assert.deepEqual(ids("consultants aïcha"), [a.id]);
    assert.deepEqual(ids("zzzz"), []);
  });

  it("limite les résultats, trie par nom et signale more", () => {
    const ev = seed({ directSeats: 0 });
    for (const n of ["Gamma", "Alpha", "Epsilon", "Beta", "Delta", "Zeta", "Eta", "Theta"]) reg(ev, `${n} Test`, "Groupe");
    const r = svc.searchCheckinGuests(ev.id, "test");
    assert.equal(r.guests.length, 6);
    assert.equal(r.more, true);
    assert.deepEqual(r.guests.map((g: { fullName: string }) => g.fullName.split(" ")[0]), ["Alpha", "Beta", "Delta", "Epsilon", "Eta", "Gamma"]);
    const all = svc.searchCheckinGuests(ev.id, "test", 8);
    assert.deepEqual([all.guests.length, all.more], [8, false]);
  });

  it("exclut les annulés, inclut la liste d'attente, ne renvoie aucune coordonnée", () => {
    const ev = seed();
    const a = reg(ev, "Awa Cancelled", "Zed");
    const b = reg(ev, "Awa Waitlisted", "Zed");
    reg(ev, "Awa Normal", "Zed");
    dbm.getDb().prepare("UPDATE event_registrations SET status = 'cancelled' WHERE id = ?").run(a.id);
    dbm.getDb().prepare("UPDATE event_registrations SET status = 'waitlist' WHERE id = ?").run(b.id);
    const r = svc.searchCheckinGuests(ev.id, "awa");
    assert.deepEqual(r.guests.map((g: { fullName: string }) => g.fullName), ["Awa Normal", "Awa Waitlisted"]);
    for (const g of r.guests) assert.deepEqual(Object.keys(g).sort(), ["checkedIn", "company", "fullName", "id"]);
    assert.ok(!JSON.stringify(r).includes("@example.ci"));
    assert.ok(!JSON.stringify(r).includes("+225"));
  });

  it("n'expose pas les invités d'un autre événement", () => {
    const ev = seed();
    reg(ev, "Awa Normal", "Zed");
    const other = seed({ slug: "autre-evenement", title: "Autre" });
    assert.deepEqual(svc.searchCheckinGuests(other.id, "awa").guests, []);
  });

  it("countCheckinGuests : présents et total, annulés exclus, liste d'attente comprise", () => {
    const ev = seed();
    assert.deepEqual(svc.countCheckinGuests(ev.id), { present: 0, total: 0 });
    const a = reg(ev, "Awa Un", "X");
    const b = reg(ev, "Awa Deux", "X");
    const c = reg(ev, "Awa Trois", "X");
    svc.checkIn(ev.id, a.id);
    dbm.getDb().prepare("UPDATE event_registrations SET status = 'waitlist' WHERE id = ?").run(b.id);
    dbm.getDb().prepare("UPDATE event_registrations SET status = 'cancelled' WHERE id = ?").run(c.id);
    assert.deepEqual(svc.countCheckinGuests(ev.id), { present: 1, total: 2 });
  });
});

describe("pointage", () => {
  it("marque présent avec l'horodatage, une seule fois (idempotent)", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1));
    const t1 = new Date("2026-12-10T09:05:00Z");
    const first = svc.checkIn(ev.id, a.registration.id, t1);
    assert.equal(first.ok, true);
    assert.equal(first.alreadyCheckedIn, false);
    assert.deepEqual(first.guest, { id: a.registration.id, fullName: "Invité Numéro1", company: "Société 1", checkedIn: true });
    const stored = svc.getRegistration(a.registration.id);
    assert.equal(stored.attendance, "present");
    assert.equal(stored.checkedInAt, t1.toISOString());
    const second = svc.checkIn(ev.id, a.registration.id, new Date("2026-12-10T10:00:00Z"));
    assert.equal(second.ok, true);
    assert.equal(second.alreadyCheckedIn, true);
    assert.equal(svc.getRegistration(a.registration.id).checkedInAt, t1.toISOString());
    assert.equal(count("SELECT COUNT(*) AS n FROM event_audit_log WHERE action = 'checkin'"), 1);
  });

  it("ne renvoie que id, nom, entreprise et état : ni e-mail, ni téléphone, ni jeton, ni référence", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1));
    const results = [
      svc.checkIn(ev.id, a.registration.id),
      svc.walkInCheckin(ev.id, walk({ email: "x@example.ci" })),
      svc.walkInCheckin(ev.id, walk({ email: "p1@example.ci" })),
    ];
    for (const res of results) {
      assert.equal(res.ok, true);
      assert.deepEqual(Object.keys(res.guest).sort(), ["checkedIn", "company", "fullName", "id"]);
      assert.deepEqual(Object.keys(res).sort(), res.matched === undefined ? ["alreadyCheckedIn", "guest", "ok"] : ["guest", "matched", "ok"]);
      const dump = JSON.stringify(res);
      assert.ok(!dump.includes("@") && !dump.includes("+225") && !dump.includes("EVT-"));
    }
  });

  it("refuse une inscription annulée ou inconnue", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1));
    svc.cancelRegistration(a.registration.id);
    assert.deepEqual(svc.checkIn(ev.id, a.registration.id), { ok: false, code: "cancelled" });
    assert.deepEqual(svc.checkIn(ev.id, "inconnue"), { ok: false, code: "not_found" });
    assert.equal(svc.getRegistration(a.registration.id).attendance, "unknown");
  });

  it("n'agit que dans l'événement donné", () => {
    const ev = seed();
    const other = svc.createEvent({ ...matinales, slug: "autre", directSeats: 0 });
    const a = svc.registerForEvent(SLUG, online(1));
    assert.deepEqual(svc.checkIn(other.id, a.registration.id), { ok: false, code: "not_found" });
    assert.equal(svc.getRegistration(a.registration.id).attendance, "unknown");
    assert.equal(svc.checkIn(ev.id, a.registration.id).ok, true);
    // un pointage sur place avec l'e-mail d'une inscription d'un autre événement ne la touche pas
    const res = svc.walkInCheckin(other.id, walk({ email: "p1@example.ci" }));
    assert.equal(res.matched, false);
    assert.notEqual(res.guest.id, a.registration.id);
  });

  it("confirme une inscription en liste d'attente, hors capacité", () => {
    const ev = seed({ capacity: 1 });
    svc.registerForEvent(SLUG, online(1));
    const w = svc.registerForEvent(SLUG, online(2));
    assert.equal(w.registration.status, "waitlist");
    const res = svc.checkIn(ev.id, w.registration.id);
    assert.equal(res.ok, true);
    const stored = svc.getRegistration(w.registration.id);
    assert.equal(stored.status, "confirmed");
    assert.equal(stored.waitlistReason, "");
    assert.equal(stored.attendance, "present");
    assert.equal(svc.getStats(ev.id).confirmedRegistrations, 2);
  });

  it("une liste d'attente déjà marquée présente est confirmée, avec mise à jour et journal", () => {
    const ev = seed({ capacity: 1 });
    svc.registerForEvent(SLUG, online(1));
    const w = svc.registerForEvent(SLUG, online(2));
    svc.setAttendance(w.registration.id, "present");
    const before = svc.getRegistration(w.registration.id);
    const t = new Date("2030-01-01T00:00:00Z");
    const res = svc.checkIn(ev.id, w.registration.id, t);
    assert.equal(res.alreadyCheckedIn, true);
    const after = svc.getRegistration(w.registration.id);
    assert.equal(after.status, "confirmed");
    assert.equal(after.updatedAt, t.toISOString());
    assert.notEqual(after.updatedAt, before.updatedAt);
    const rows = dbm.getDb().prepare("SELECT * FROM event_audit_log WHERE action = 'checkin'").all();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].target, w.registration.reference);
  });

  it("complète l'horodatage d'une présence déjà marquée par l'administration", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1));
    svc.setAttendance(a.registration.id, "present");
    const t = new Date("2026-12-10T09:30:00Z");
    const res = svc.checkIn(ev.id, a.registration.id, t);
    assert.equal(res.alreadyCheckedIn, true);
    assert.equal(svc.getRegistration(a.registration.id).checkedInAt, t.toISOString());
  });

  it("journalise la référence seulement, sans donnée personnelle", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1));
    svc.checkIn(ev.id, a.registration.id);
    const row = dbm.getDb().prepare("SELECT * FROM event_audit_log WHERE action = 'checkin'").get();
    assert.equal(row.target, a.registration.reference);
    const dump = JSON.stringify(row);
    for (const secret of [a.registration.fullName, a.registration.email, a.registration.phone, a.registration.company]) {
      assert.ok(!dump.includes(secret), `le journal contient ${secret}`);
    }
  });
});

describe("inscription sur place", () => {
  it("crée une inscription confirmée, présente, source onsite, avec consentement de traitement", () => {
    const ev = seed();
    const t = new Date("2026-12-10T09:10:00Z");
    const res = svc.walkInCheckin(ev.id, walk({ email: "Kofi@Example.ci" }), t);
    assert.equal(res.ok, true);
    assert.equal(res.matched, false);
    assert.deepEqual(Object.keys(res.guest).sort(), ["checkedIn", "company", "fullName", "id"]);
    const r = svc.getRegistration(res.guest.id);
    assert.equal(r.status, "confirmed");
    assert.equal(r.attendance, "present");
    assert.equal(r.source, "onsite");
    assert.equal(r.activity, "Autre");
    assert.equal(r.email, "kofi@example.ci");
    assert.equal(r.checkedInAt, t.toISOString());
    assert.equal(r.processingConsentAt, t.toISOString());
    assert.equal(r.marketingConsentAt, null);
    assert.equal(count("SELECT COUNT(*) AS n FROM event_consents WHERE registration_id = ? AND policy_version = ?", r.id, svc.POLICY_VERSION), 1);
    assert.equal(svc.listCheckinGuests(ev.id)[0].checkedIn, true);
  });

  it("refuse l'absence d'e-mail ou un e-mail invalide, sans rien enregistrer", () => {
    const ev = seed();
    for (const email of [undefined, "", "   ", "pas-un-mail"]) {
      const res = svc.walkInCheckin(ev.id, walk({ email }));
      assert.equal(res.ok, false);
      assert.equal(res.code, "invalid");
      assert.ok(res.errors.email);
    }
    assert.equal(count("SELECT COUNT(*) AS n FROM event_registrations"), 0);
  });

  it("la base tolère plusieurs inscriptions à e-mail vide (données existantes)", () => {
    const ev = seed();
    const a = insertWalkInNoEmail(ev.id, "Personne Un");
    const b = insertWalkInNoEmail(ev.id, "Personne Deux");
    const ra = svc.getRegistration(a);
    const rb = svc.getRegistration(b);
    assert.equal(ra.email, "");
    assert.notEqual(ra.id, rb.id);
    assert.equal(svc.listCheckinGuests(ev.id).length, 2);
  });

  it("rapproche une inscription active portant le même e-mail au lieu de créer un doublon", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1, { email: "awa@example.ci" }));
    const res = svc.walkInCheckin(ev.id, walk({ email: "AWA@example.ci" }));
    assert.equal(res.ok, true);
    assert.equal(res.matched, true);
    assert.equal(res.guest.id, a.registration.id);
    const stored = svc.getRegistration(a.registration.id);
    assert.equal(stored.attendance, "present");
    assert.equal(stored.source, "online");
    assert.equal(count("SELECT COUNT(*) AS n FROM event_registrations WHERE event_id = ?", ev.id), 1);
    // un second passage reste idempotent
    assert.equal(svc.walkInCheckin(ev.id, walk({ email: "awa@example.ci" })).matched, true);
    assert.equal(count("SELECT COUNT(*) AS n FROM event_registrations WHERE event_id = ?", ev.id), 1);
  });

  it("crée une nouvelle inscription si l'inscription de même e-mail est annulée", () => {
    const ev = seed();
    const a = svc.registerForEvent(SLUG, online(1, { email: "awa@example.ci" }));
    svc.cancelRegistration(a.registration.id);
    const res = svc.walkInCheckin(ev.id, walk({ email: "awa@example.ci" }));
    assert.equal(res.matched, false);
    assert.notEqual(res.guest.id, a.registration.id);
  });

  it("rapproche et confirme une inscription en liste d'attente de même e-mail", () => {
    const ev = seed({ capacity: 1 });
    svc.registerForEvent(SLUG, online(1));
    const w = svc.registerForEvent(SLUG, online(2, { email: "attente@example.ci" }));
    assert.equal(w.registration.status, "waitlist");
    const res = svc.walkInCheckin(ev.id, walk({ email: "attente@example.ci" }));
    assert.equal(res.matched, true);
    assert.equal(svc.getRegistration(res.guest.id).status, "confirmed");
  });

  it("n'est bloquée ni par la capacité ni par le plafond par entreprise", () => {
    const ev = seed({ capacity: 1, maxPerCompany: 1 });
    svc.registerForEvent(SLUG, online(1, { company: "Agence Cocody" }));
    const a = svc.walkInCheckin(ev.id, walk({ fullName: "Sur Place Un" }));
    const b = svc.walkInCheckin(ev.id, walk({ fullName: "Sur Place Deux" }));
    assert.equal(a.ok && b.ok, true);
    assert.equal(svc.getRegistration(a.guest.id).status, "confirmed");
    assert.equal(svc.getRegistration(b.guest.id).status, "confirmed");
    assert.equal(svc.getStats(ev.id).confirmedRegistrations, 3);
  });

  it("valide les champs", () => {
    const ev = seed();
    const bad = svc.walkInCheckin(ev.id, { fullName: "A", company: "", jobTitle: "", phone: "12", email: "pas-un-mail" });
    assert.equal(bad.ok, false);
    assert.equal(bad.code, "invalid");
    assert.deepEqual(Object.keys(bad.errors).sort(), ["company", "email", "fullName", "jobTitle", "phone"]);
    const ok = val.validateWalkIn(walk({ fullName: "Li" }));
    assert.equal(ok.ok, true);
    const missing = val.validateWalkIn(walk({ email: undefined }));
    assert.equal(missing.ok, false);
    assert.ok(missing.errors.email);
    assert.equal(val.validateWalkIn(walk({ email: "x@y" })).ok, false);
    assert.equal(count("SELECT COUNT(*) AS n FROM event_registrations"), 0);
  });

  it("refuse un événement inconnu", () => {
    seed();
    assert.deepEqual(svc.walkInCheckin("inconnu", walk()), { ok: false, code: "not_found" });
  });
});

describe("annulation et export après inscription sur place sans e-mail", () => {
  it("réactiver un inscrit sur place annulé et sans e-mail réussit", () => {
    const ev = seed();
    const a1 = insertWalkInNoEmail(ev.id, "Sans Mail Un");
    insertWalkInNoEmail(ev.id, "Sans Mail Deux");
    svc.cancelRegistration(a1);
    const res = svc.confirmRegistration(a1);
    assert.equal(res.ok, true);
    assert.equal(res.registration.status, "confirmed");
  });

  it("l'export des données personnelles renvoie [] pour un e-mail vide", () => {
    const ev = seed();
    insertWalkInNoEmail(ev.id, "Sans Mail Un");
    assert.deepEqual(svc.exportPersonalData(""), []);
    assert.deepEqual(svc.exportPersonalData("   "), []);
  });
});

describe("aucun e-mail envoyé", () => {
  it("ni le pointage ni l'inscription sur place n'appellent le réseau", () => {
    const realFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = (() => {
      calls++;
      return Promise.reject(new Error("réseau interdit"));
    }) as typeof fetch;
    try {
      const ev = seed();
      const a = svc.registerForEvent(SLUG, online(1));
      svc.checkIn(ev.id, a.registration.id);
      svc.walkInCheckin(ev.id, walk({ email: "x@example.ci" }));
      svc.walkInCheckin(ev.id, walk({ fullName: "Sans Mail" }));
    } finally {
      globalThis.fetch = realFetch;
    }
    assert.equal(calls, 0);
    const source = readFileSync(new URL("../../src/lib/events/service.ts", import.meta.url), "utf8");
    assert.ok(!/from "\.\/email/.test(source) && !source.includes("sendEmail"));
  });
});
