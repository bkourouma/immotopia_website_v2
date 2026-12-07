// Types et constantes partagés entre serveur et client pour le module Événements (aucun code serveur ici).

export const ACTIVITIES = [
  "Syndic de copropriété",
  "Gestion locative",
  "Agence immobilière",
  "Promoteur immobilier",
  "Gestionnaire de patrimoine",
  "Autre",
] as const;
export type Activity = (typeof ACTIVITIES)[number];

export type PublicationStatus = "draft" | "published" | "archived";
export type RegistrationOpenness = "open" | "closed";
export type VenueStatus = "provisional" | "confirmed";
export type RegistrationStatus = "confirmed" | "waitlist" | "cancelled";
export type Attendance = "unknown" | "present" | "absent";
/** Origine d'une inscription : formulaire en ligne ou enregistrement sur place le jour J */
export type RegistrationSource = "online" | "onsite";

export type ProgramItem = { time: string; label: string };
export type Promo = { visible: boolean; title: string; items: string[]; note: string };

export type EventRecord = {
  id: string;
  slug: string;
  title: string;
  theme: string;
  tagline: string;
  description: string;
  organizer: string;
  solution: string;
  startsAt: string; // ISO UTC
  endsAt: string; // ISO UTC
  timezone: string;
  venueName: string;
  venueCity: string;
  venueDistrict: string;
  venueStatus: VenueStatus;
  capacity: number;
  /** Places déjà retenues hors du site (téléphone, invitation directe…) */
  directSeats: number;
  /** Inscriptions actives maximum par entreprise (0 = illimité) */
  maxPerCompany: number;
  waitlistEnabled: boolean;
  showRemaining: boolean;
  feeLabel: string;
  publicationStatus: PublicationStatus;
  registrationStatus: RegistrationOpenness;
  cancelled: boolean;
  image: string;
  audience: string[];
  topics: string[];
  program: ProgramItem[];
  practicalInfo: string;
  promo: Promo;
  retentionMonths: number;
  /** Clé secrète de la page de pointage (vide tant qu'elle n'est pas créée). Serveur uniquement : ne jamais la passer à un composant client public. */
  checkinKey: string;
  createdAt: string;
  updatedAt: string;
};

export type RegistrationRecord = {
  id: string;
  reference: string;
  eventId: string;
  fullName: string;
  company: string;
  jobTitle: string;
  email: string;
  phone: string;
  activity: string;
  seats: number;
  comment: string;
  status: RegistrationStatus;
  /** Pourquoi la demande est en liste d'attente : événement complet ou plafond par entreprise */
  waitlistReason: "" | "capacity" | "company";
  attendance: Attendance;
  /** En ligne ou sur place */
  source: RegistrationSource;
  /** Date ISO du pointage (chaîne vide si la personne n'a pas été pointée) */
  checkedInAt: string;
  cancelToken: string;
  marketingConsentAt: string | null;
  processingConsentAt: string | null;
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
};

export type EventStats = {
  confirmedSeats: number;
  directSeats: number;
  waitlistSeats: number;
  remaining: number;
  registrations: number; // inscriptions actives (hors annulées)
  confirmedRegistrations: number;
  waitlistRegistrations: number;
  cancelledRegistrations: number;
  present: number; // personnes présentes (places)
  absent: number;
  byActivity: { activity: string; count: number }[];
};

/** État d'ouverture calculé pour l'affichage public. */
export type EventPhase = "open" | "full" | "waitlist" | "closed" | "past" | "cancelled";
