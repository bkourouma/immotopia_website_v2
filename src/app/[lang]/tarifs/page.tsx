import type { Metadata } from "next";
import { FinalCta } from "@/components/final-cta";
import { Navbar } from "@/components/navbar";
import { PageHero } from "@/components/page-hero";
import { Pricing } from "@/components/pricing";
import { SoftwareJsonLd } from "@/components/json-ld";
import { SmartLink } from "@/components/smart-link";
import { alternates, hasLocale, translator } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";

export async function generateMetadata({ params }: PageProps<"/[lang]/tarifs">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = translator(lang);
  return {
    title: t("Prix du logiciel immobilier en Côte d'Ivoire : tarifs FCFA", "Pricing: real estate software for Côte d'Ivoire | ImmoTopia"),
    description: t(
      "Prix du logiciel immobilier ImmoTopia en FCFA HT/mois : Patrimoine dès 9 900, Agence dès 29 900, Syndic dès 49 900, Promoteur dès 149 900. Premier mois offert.",
      "ImmoTopia pricing, FCFA excl. VAT/month: Portfolio from 9,900, Agency from 29,900, Condo Management from 49,900, Developer from 149,900. First month free.",
    ),
    alternates: alternates(lang, "/tarifs"),
  };
}

export default async function TarifsPage() {
  const { locale, t } = await getI18n();
  return (
    <>
      <Navbar />
      <SoftwareJsonLd />
      <main>
        <PageHero eyebrow={t("Tarifs", "Pricing")} title={t("Prix du logiciel immobilier en Côte d'Ivoire : des tarifs clairs, en FCFA", "Real estate software pricing for Côte d'Ivoire, in FCFA.")}>
          {t(
            "ImmoTopia est un logiciel immobilier conçu pour la Côte d'Ivoire : tous les prix sont en FCFA, hors taxes. Professionnels de l'immobilier ou particuliers : choisissez votre pack, estimez votre abonnement en quelques secondes, et réservez une démonstration.",
            "ImmoTopia is real estate software built for Côte d'Ivoire: all prices are in FCFA, excluding VAT. Real estate professionals or individuals: pick your pack, estimate your subscription in seconds, and book a demo.",
          )}
          {locale === "fr" && (
            <p className="mt-3 text-base text-white/65">
              Un doute ?{" "}
              <SmartLink href="/meilleur-logiciel-immobilier-cote-divoire" className="underline decoration-white/40 underline-offset-4 hover:text-white">
                Comment choisir son logiciel immobilier
              </SmartLink>
              .
            </p>
          )}
        </PageHero>
        <Pricing comparisonOpen />
      </main>
      <FinalCta />
    </>
  );
}
