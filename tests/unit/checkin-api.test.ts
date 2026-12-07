import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it, beforeEach } from "node:test";

process.env.EVENTS_DB_PATH = ":memory:";

const load = (rel: string) => import(new URL(`../../${rel}`, import.meta.url).href);
const dbm = await load("src/lib/events/db.ts");
const rl = await load("src/lib/events/rate-limit.ts");
const svc = await load("src/lib/events/service.ts");
const { matinales } = await load("src/lib/events/seed-data.ts");
const route = await load("src/app/api/events/checkin/route.ts");

const SLUG = "matinales-immobilier-digital-2026";
const online = (n: number) => ({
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
});
const walk = (extra: Record<string, unknown> = {}) => ({
  action: "walkin",
  fullName: "Kofi Mensah",
  company: "Agence Cocody",
  jobTitle: "Gérant",
  phone: "+225 07 08 09 10 11",
  consentProcessing: true,
  ...extra,
});

function seed(overrides: Record<string, unknown> = {}) {
  return svc.upsertEventBySlug({ ...matinales, directSeats: 0, publicationStatus: "published", ...overrides }, true).event;
}
const count = () => Number((dbm.getDb().prepare("SELECT COUNT(*) AS n FROM event_registrations").get() as { n: number }).n);

let ipN = 0;
async function call(payload: unknown, opts: { ip?: string; origin?: string; raw?: string } = {}) {
  const ip = opts.ip ?? `10.0.0.${++ipN}`;
  const res: Response = await route.POST(
    new Request("http://localhost/api/events/checkin", {
      method: "POST",
      headers: { origin: opts.origin ?? "http://localhost", "x-forwarded-host": "localhost", "content-type": "application/json", "x-forwarded-for": ip },
      body: opts.raw ?? JSON.stringify(payload),
    }),
  );
  const text = await res.text();
  assert.equal(res.headers.get("cache-control"), "no-store");
  return { status: res.status, text, json: JSON.parse(text) };
}

let key = "";
beforeEach(() => {
  dbm.closeDb();
  rl.resetRateLimits();
  key = svc.ensureCheckinKey(seed().id);
});
const ok = (extra: Record<string, unknown>) => ({ slug: SLUG, key, ...extra });

describe("accès et validation de la requête", () => {
  it("répond de façon strictement identique pour clé fausse, slug inconnu, événement sans clé et brouillon", async () => {
    const wrongKey = await call({ slug: SLUG, key: "mauvaise", action: "list" });
    const unknownSlug = await call({ slug: "inconnu", key, action: "list" });
    const emptyKey = await call({ slug: SLUG, key: "", action: "list" });
    seed({ slug: "sans-cle", title: "Sans clé" });
    const noKey = await call({ slug: "sans-cle", key: "", action: "list" });
    seed({ publicationStatus: "draft" });
    const draft = await call(ok({ action: "list" }));
    for (const r of [wrongKey, unknownSlug, emptyKey, noKey, draft]) {
      assert.equal(r.status, 404);
      assert.equal(r.text, wrongKey.text);
    }
    assert.deepEqual(wrongKey.json, { error: "Lien de pointage invalide ou expiré.", code: "invalid_link" });
  });

  it("refuse une mauvaise origine (403) et un corps invalide (400)", async () => {
    assert.equal((await call(ok({ action: "list" }), { origin: "http://evil.example" })).status, 403);
    assert.equal((await call(null, { raw: "pas du json" })).status, 400);
    assert.equal((await call([1, 2])).status, 400);
    assert.equal((await call({ key, action: "list" })).status, 400);
    assert.equal((await call({ slug: SLUG, action: "list" })).status, 400);
    assert.equal((await call({ slug: 1, key, action: "list" })).status, 400);
    const r = await call(ok({ action: "?" }));
    assert.deepEqual([r.status, r.json.error], [400, "Action inconnue."]);
    assert.equal((await call(ok({}))).status, 400);
  });
});

describe("list", () => {
  it("ne renvoie que les 4 champs par invité, sans clé ni coordonnées", async () => {
    svc.registerForEvent(SLUG, online(1));
    svc.registerForEvent(SLUG, online(2));
    const g = (await call(ok({ action: "list" }))).json.guests;
    await call(ok({ action: "checkin", registrationId: g[0].id }));
    const r = await call(ok({ action: "list" }));
    assert.equal(r.status, 200);
    assert.equal(r.json.ok, true);
    assert.equal(r.json.total, 2);
    assert.equal(r.json.present, 1);
    for (const x of r.json.guests) assert.deepEqual(Object.keys(x).sort(), ["checkedIn", "company", "fullName", "id"]);
    assert.deepEqual(Object.keys(r.json).sort(), ["event", "guests", "ok", "present", "total"]);
    assert.deepEqual(Object.keys(r.json.event).sort(), ["startsAt", "startsAtLabel", "title"]);
    assert.equal(r.json.event.startsAtLabel, "Jeudi 10 décembre 2026 à 09h00");
    assert.ok(!r.text.includes(key));
    assert.ok(!r.text.includes("@example.ci"));
    assert.ok(!r.text.includes("+225"));
  });
});

describe("checkin", () => {
  it("pointe, est idempotent, signale inconnu (404) et annulé (409)", async () => {
    const a = svc.registerForEvent(SLUG, online(1)).registration;
    const b = svc.registerForEvent(SLUG, online(2)).registration;
    const first = await call(ok({ action: "checkin", registrationId: a.id }));
    assert.equal(first.status, 200);
    assert.equal(first.json.alreadyCheckedIn, false);
    assert.deepEqual(first.json.guest, { id: a.id, fullName: a.fullName, company: a.company, checkedIn: true });
    assert.equal((await call(ok({ action: "checkin", registrationId: a.id }))).json.alreadyCheckedIn, true);

    const unknown = await call(ok({ action: "checkin", registrationId: "inconnu" }));
    assert.deepEqual([unknown.status, unknown.json], [404, { error: "Invité introuvable.", code: "not_found" }]);

    dbm.getDb().prepare("UPDATE event_registrations SET status = 'cancelled' WHERE id = ?").run(b.id);
    const cancelled = await call(ok({ action: "checkin", registrationId: b.id }));
    assert.deepEqual([cancelled.status, cancelled.json.code], [409, "cancelled"]);

    const missing = await call(ok({ action: "checkin" }));
    assert.deepEqual([missing.status, missing.json.error], [400, "Invité non précisé."]);
    for (const r of [first, unknown, cancelled]) {
      assert.ok(!r.text.includes(key));
      assert.ok(!r.text.includes("@example.ci"));
    }
  });
});

describe("walkin", () => {
  it("accepte sans e-mail, puis rapproche un inscrit existant par e-mail", async () => {
    const r = await call(ok(walk()));
    assert.equal(r.status, 200);
    assert.equal(r.json.matched, false);
    assert.equal(r.json.guest.checkedIn, true);
    assert.equal(r.json.guest.fullName, "Kofi Mensah");
    assert.deepEqual(Object.keys(r.json.guest).sort(), ["checkedIn", "company", "fullName", "id"]);
    assert.equal(count(), 1);

    svc.registerForEvent(SLUG, online(3));
    const m = await call(ok(walk({ fullName: "Autre Nom", email: "p3@example.ci" })));
    assert.equal(m.status, 200);
    assert.equal(m.json.matched, true);
    assert.equal(count(), 2);
    for (const x of [r, m]) {
      assert.ok(!x.text.includes(key));
      assert.ok(!x.text.includes("@example.ci"));
    }
  });

  it("refuse les champs invalides et l'absence de consentement avec fields", async () => {
    const bad = await call(ok(walk({ fullName: "", phone: "12" })));
    assert.equal(bad.status, 400);
    assert.equal(bad.json.error, "Certains champs sont à corriger.");
    assert.ok(bad.json.fields.fullName && bad.json.fields.phone);
    assert.equal(bad.json.fields.consentProcessing, undefined);

    const noConsent = await call(ok(walk({ consentProcessing: false })));
    assert.equal(noConsent.status, 400);
    assert.equal(noConsent.json.fields.consentProcessing, "Ce consentement est nécessaire pour enregistrer votre présence.");

    const both = await call(ok(walk({ company: "", consentProcessing: undefined })));
    assert.ok(both.json.fields.company && both.json.fields.consentProcessing);
    assert.equal(count(), 0);
  });

  it("champ piège : réponse factice, rien d'enregistré", async () => {
    const before = count();
    const r = await call(ok(walk({ website: "http://spam.example", fullName: "  Robot   Spam " })));
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, { ok: true, matched: false, guest: { id: "", fullName: "Robot Spam", company: "Agence Cocody", checkedIn: true } });
    assert.equal(count(), before);
  });
});

describe("limites de débit", () => {
  it("bloque au-delà de 20 clés invalides depuis une même IP", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 22; i++) statuses.push((await call({ slug: SLUG, key: `faux${i}`, action: "list" }, { ip: "9.9.9.9" })).status);
    assert.equal(statuses.slice(0, 20).every((s) => s === 404), true);
    assert.deepEqual(statuses.slice(20), [429, 429]);
    // Une autre IP n'est pas touchée.
    assert.equal((await call(ok({ action: "list" }), { ip: "8.8.8.8" })).status, 200);
  });

  it("bloque au-delà de 300 requêtes depuis une même IP", async () => {
    let last = 0;
    for (let i = 0; i < 300; i++) last = (await call(ok({ action: "list" }), { ip: "7.7.7.7" })).status;
    assert.equal(last, 200);
    const r = await call(ok({ action: "list" }), { ip: "7.7.7.7" });
    assert.deepEqual([r.status, r.json.error], [429, "Trop de requêtes. Réessayez dans quelques instants."]);
  });
});

describe("hygiène du fichier de route", () => {
  it("n'envoie aucun e-mail et n'utilise pas l'alias @/", () => {
    const src = readFileSync(new URL("../../src/app/api/events/checkin/route.ts", import.meta.url), "utf8");
    assert.ok(!/sendEmail|events\/email/.test(src));
    assert.ok(!/from\s+["']@\//.test(src));
  });
});
