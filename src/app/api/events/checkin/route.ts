// Pointage de présence le jour J : POST { slug, key, action, … }. Sans compte : l'accès est protégé par la clé secrète de l'événement.
// Actions : « list » (titre et compteurs), « search » (recherche d'invités par saisie, côté serveur), « checkin » (pointer un invité), « walkin » (inscription sur place).
// Protections : même origine, limites de débit par IP (générale et sur les clés invalides), réponse d'erreur identique pour
// toute clé ou tout lien invalide, champ piège, aucune donnée personnelle superflue, aucun e-mail, aucune clé journalisée.
// Imports relatifs avec extension : le test charge cette route sans l'alias « @/ ».

import { allow, clientIp } from "../../../../lib/events/rate-limit.ts";
import { jsonNoStore, readJson, sameOrigin } from "../../../../lib/events/request.ts";
import { checkIn, checkinKeyValid, countCheckinGuests, searchCheckinGuests, walkInCheckin } from "../../../../lib/events/service.ts";
import { formatDateFr, formatTimeFr } from "../../../../lib/events/time.ts";
import { clean, validateWalkIn } from "../../../../lib/events/validation.ts";

const WINDOW = 10 * 60 * 1000;
const MAX_QUERY = 80;
const TOO_MANY = "Trop de requêtes. Réessayez dans quelques instants.";
const FIELDS_ERROR = "Certains champs sont à corriger.";

const invalidLink = () => jsonNoStore({ error: "Lien de pointage invalide ou expiré.", code: "invalid_link" }, 404);

export async function POST(request: Request) {
  if (!sameOrigin(request.headers)) return jsonNoStore({ error: "Requête refusée." }, 403);
  const raw = await readJson(request);
  const body = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
  if (!body || typeof body.slug !== "string" || typeof body.key !== "string") return jsonNoStore({ error: "Requête invalide." }, 400);

  const ip = clientIp(request.headers);
  if (!allow(`checkin:ip:${ip}`, 2000, WINDOW)) return jsonNoStore({ error: TOO_MANY }, 429);

  try {
    const event = checkinKeyValid(body.slug, body.key);
    if (!event || event.publicationStatus !== "published") {
      // Même réponse (corps et statut) pour une clé fausse, un événement inconnu, sans clé ou en brouillon.
      if (!allow(`checkin:bad:${ip}`, 20, WINDOW)) return jsonNoStore({ error: TOO_MANY }, 429);
      return invalidLink();
    }

    switch (body.action) {
      case "list": {
        return jsonNoStore({
          ok: true,
          event: {
            title: event.title,
            startsAt: event.startsAt,
            startsAtLabel: `${formatDateFr(event.startsAt, event.timezone)} à ${formatTimeFr(event.startsAt, event.timezone)}`,
          },
          ...countCheckinGuests(event.id),
        });
      }

      case "search": {
        if (typeof body.query !== "string" || body.query.length > MAX_QUERY) return jsonNoStore({ error: "Recherche invalide." }, 400);
        if (!allow(`checkin:search:${ip}`, 600, WINDOW)) return jsonNoStore({ error: TOO_MANY }, 429);
        return jsonNoStore({ ok: true, ...searchCheckinGuests(event.id, body.query) });
      }

      case "checkin": {
        if (typeof body.registrationId !== "string") return jsonNoStore({ error: "Invité non précisé." }, 400);
        const res = checkIn(event.id, body.registrationId);
        if (res.ok) return jsonNoStore({ ok: true, alreadyCheckedIn: res.alreadyCheckedIn, guest: res.guest });
        if (res.code === "cancelled") return jsonNoStore({ error: "Cette inscription a été annulée.", code: "cancelled" }, 409);
        return jsonNoStore({ error: "Invité introuvable.", code: "not_found" }, 404);
      }

      case "walkin": {
        // Champ piège rempli : réponse factice, rien n'est enregistré.
        if (typeof body.website === "string" && body.website.trim() !== "") {
          return jsonNoStore({ ok: true, matched: false, guest: { id: "", fullName: clean(body.fullName, 120), company: clean(body.company, 120), checkedIn: true } });
        }
        const parsed = validateWalkIn(body);
        const consent = body.consentProcessing === true;
        if (!parsed.ok || !consent) {
          const fields: Record<string, string> = { ...(parsed.ok ? {} : parsed.errors) };
          if (!consent) fields.consentProcessing = "Ce consentement est nécessaire pour enregistrer votre présence.";
          return jsonNoStore({ error: FIELDS_ERROR, fields }, 400);
        }
        const res = walkInCheckin(event.id, parsed.data);
        if (res.ok) return jsonNoStore({ ok: true, matched: res.matched, guest: res.guest });
        if (res.code === "invalid") return jsonNoStore({ error: FIELDS_ERROR, fields: res.errors ?? {} }, 400);
        return invalidLink();
      }

      default:
        return jsonNoStore({ error: "Action inconnue." }, 400);
    }
  } catch {
    // Message constant : jamais la clé, un nom, un e-mail, le corps ni le message de l'exception.
    console.error("[evenements] Échec du pointage.");
    return jsonNoStore({ error: "Une erreur est survenue. Réessayez dans un instant." }, 500);
  }
}
