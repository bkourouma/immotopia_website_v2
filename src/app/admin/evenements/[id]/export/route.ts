// Export CSV des inscriptions (compatible Excel). Protégé par le cookie d'administration ; l'export est journalisé.

import { ADMIN_COOKIE, verifySessionToken } from "@/lib/events/auth";
import { registrationsCsv } from "@/lib/events/csv";
import { audit, getEventById, listRegistrations } from "@/lib/events/service";

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const cookie = request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${ADMIN_COOKIE}=`))?.slice(ADMIN_COOKIE.length + 1);
  if (!verifySessionToken(cookie ? decodeURIComponent(cookie) : undefined)) return new Response("Non autorisé", { status: 401, headers: { "Cache-Control": "no-store" } });

  const { id } = await ctx.params;
  const event = getEventById(id);
  if (!event) return new Response("Introuvable", { status: 404 });

  const url = new URL(request.url);
  const regs = listRegistrations(id, { q: url.searchParams.get("q")?.slice(0, 100) || undefined, activity: url.searchParams.get("activity") || undefined, status: url.searchParams.get("status") || undefined });
  const body = registrationsCsv(regs, event.timezone);
  audit("export_csv", event.slug, `${regs.length} ligne(s)`);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inscriptions-${event.slug}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
