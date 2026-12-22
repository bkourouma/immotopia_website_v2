import type { DirectoryBadge } from "@/lib/directories";

type Props = {
  title: string;
  badges: { name: DirectoryBadge["name"]; href: string; imgSrc: string; alt: string; width: number; height: number }[];
};

/**
 * Rangée de badges d'annuaires. <img> simple volontairement : le badge vient
 * d'un CDN externe et doit rester identique à celui fourni par l'annuaire.
 */
export function DirectoryBadges({ title, badges }: Props) {
  if (badges.length === 0) return null;
  return (
    <div className="mt-12 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
      <p className="text-xs font-semibold tracking-[0.14em] text-ink-900/60 uppercase">{title}</p>
      <ul className="flex flex-wrap items-center gap-4">
        {badges.map((b) => (
          <li key={b.name}>
            <a href={b.href} target="_blank" rel="noopener" className="inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.imgSrc}
                alt={b.alt}
                width={b.width}
                height={b.height}
                loading="lazy"
                className="h-auto w-[150px] max-w-full"
              />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
