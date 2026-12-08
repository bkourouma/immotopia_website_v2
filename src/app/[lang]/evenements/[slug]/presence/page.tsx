import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckinDesk } from "@/components/events/checkin-desk";
import { venueText } from "@/components/events/event-ui";
import { checkinKeyValid, countCheckinGuests } from "@/lib/events/service";
import { formatDateFr, formatTimeFr } from "@/lib/events/time";

export const dynamic = "force-dynamic";

// La clé de pointage est dans l'URL : jamais indexée, aucun aperçu social, aucun Referer sortant.
export const metadata: Metadata = {
  title: { absolute: "Pointage de présence | ImmoTopia" },
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
  openGraph: null,
  twitter: null,
  alternates: null,
};

export default async function PresencePage({ params, searchParams }: PageProps<"/[lang]/evenements/[slug]/presence">) {
  const { lang, slug } = await params;
  if (lang !== "fr") notFound();
  const sp = await searchParams;
  const key = typeof sp.k === "string" ? sp.k : "";
  // Clé absente ou invalide, événement inconnu, brouillon ou archivé : même 404, sans indication sur la cause.
  const event = key ? checkinKeyValid(slug, key) : null;
  if (!event || event.publicationStatus !== "published") notFound();

  // Seules des données d'affichage sont transmises au composant client : jamais l'enregistrement complet de l'événement.
  return (
    <main>
      <CheckinDesk
        slug={event.slug}
        eventKey={key}
        title={event.title}
        dateLabel={`${formatDateFr(event.startsAt, event.timezone)}, ${formatTimeFr(event.startsAt, event.timezone)}`}
        placeLabel={venueText(event)}
        initialCounts={countCheckinGuests(event.id)}
      />
    </main>
  );
}
