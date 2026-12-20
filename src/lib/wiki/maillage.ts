// Maillage interne entrant du wiki (audit technique du 20/12/2026 : « LinkRank interne très faible » sur 41 fiches).
// Table : fiche cible → fiches qui la citent dans leur bloc « À lire aussi ». Chaque cible reçoit 2 à 3 liens entrants,
// depuis des fiches du même thème. Les liens sont rendus côté serveur (HTML initial), avec le titre de la fiche comme ancre.
// Format des clés : « domaine/fonctionnalite ». Vérifié au build par index.ts (adresses existantes, pas d'auto-lien).

export const liensEntrants: Record<string, string[]> = {
  // Administration de la plateforme
  "administration-plateforme/abonnements-des-agences": ["agence-et-abonnement/abonnement-par-pack", "agence-et-abonnement/factures-abonnement"],
  "administration-plateforme/ancien-systeme-abonnement": ["agence-et-abonnement/abonnement-par-pack", "agence-et-abonnement/factures-abonnement"],
  "administration-plateforme/application-installable": ["agence-et-abonnement/connexion-et-mot-de-passe", "portails-clients/portail-locataire"],
  "administration-plateforme/assistant-ia": ["communication-et-documents/assistant-ia-immocopilot", "communication-et-documents/notifications-email-whatsapp"],
  "administration-plateforme/catalogue-et-devis": ["agence-et-abonnement/abonnement-par-pack", "crm-et-ventes/offres-et-compromis-de-vente"],
  "administration-plateforme/factures-plateforme": ["agence-et-abonnement/factures-abonnement", "agence-et-abonnement/abonnement-par-pack"],
  "administration-plateforme/gestion-des-agences": ["agence-et-abonnement/parametres-agence", "agence-et-abonnement/abonnement-par-pack"],
  "administration-plateforme/roles-et-menus": ["agence-et-abonnement/roles-et-permissions", "agence-et-abonnement/collaborateurs"],
  "administration-plateforme/sessions-et-erreurs": ["agence-et-abonnement/connexion-et-mot-de-passe", "portails-clients/portail-proprietaire"],
  "administration-plateforme/sms": ["agence-et-abonnement/reglages-sms-agence", "communication-et-documents/notifications-email-whatsapp"],
  "administration-plateforme/statistiques-et-audit": ["agence-et-abonnement/journal-activite-agence", "biens-et-patrimoine/vue-consolidee-du-patrimoine"],

  // Agence, équipe et abonnement
  "agence-et-abonnement/collaborateurs": ["agence-et-abonnement/parametres-agence", "agence-et-abonnement/connexion-et-mot-de-passe"],
  "agence-et-abonnement/espace-particulier": ["portails-clients/portail-proprietaire", "biens-et-patrimoine/fiche-bien"],
  "agence-et-abonnement/factures-abonnement": ["agence-et-abonnement/abonnement-par-pack", "administration-plateforme/factures-plateforme"],
  "agence-et-abonnement/journal-activite-agence": ["administration-plateforme/statistiques-et-audit", "agence-et-abonnement/parametres-agence"],
  "agence-et-abonnement/parametres-agence": ["gestion-locative/quittances-et-documents-locatifs", "biens-et-patrimoine/fiche-bien"],
  "agence-et-abonnement/parametres-financiers": ["finance-et-comptabilite/tresorerie", "gestion-locative/encaissement-des-loyers"],
  "agence-et-abonnement/reglages-sms-agence": ["administration-plateforme/sms", "communication-et-documents/notifications-email-whatsapp"],

  // Biens et patrimoine
  "biens-et-patrimoine/annonces-immobilieres": ["biens-et-patrimoine/fiche-bien", "crm-et-ventes/contacts-prospects"],
  "biens-et-patrimoine/photos-et-documents-du-bien": ["biens-et-patrimoine/fiche-bien", "biens-et-patrimoine/documents-patrimoniaux"],
  "biens-et-patrimoine/visites-immobilieres": ["crm-et-ventes/contacts-prospects", "biens-et-patrimoine/annonces-immobilieres"],

  // Communication et documents
  "communication-et-documents/campagnes-newsletter": ["communication-et-documents/listes-de-diffusion-newsletter", "communication-et-documents/notifications-email-whatsapp"],
  "communication-et-documents/documents-a-en-tete": ["communication-et-documents/modeles-de-documents-word", "gestion-locative/quittances-et-documents-locatifs"],
  "communication-et-documents/export-des-tableaux": ["finance-et-comptabilite/comptabilite", "biens-et-patrimoine/vue-consolidee-du-patrimoine"],
  "communication-et-documents/generation-baux-quittances": ["gestion-locative/gestion-des-baux", "communication-et-documents/modeles-de-documents-word"],
  "communication-et-documents/listes-de-diffusion-newsletter": ["communication-et-documents/campagnes-newsletter", "crm-et-ventes/contacts-prospects"],
  "communication-et-documents/modeles-de-documents-word": ["communication-et-documents/documents-a-en-tete", "gestion-locative/gestion-des-baux"],

  // CRM et ventes
  "crm-et-ventes/conditions-suspensives-et-echeancier": ["crm-et-ventes/offres-et-compromis-de-vente", "crm-et-ventes/mandats-de-vente"],

  // Finance et comptabilité
  "finance-et-comptabilite/balance-clients": ["gestion-locative/echeancier-des-loyers", "syndic-copropriete/impayes-et-relances"],
  "finance-et-comptabilite/bons-de-commande": ["promotion-et-chantiers/depenses-de-chantier", "promotion-et-chantiers/budget-de-chantier"],
  "finance-et-comptabilite/caisse": ["gestion-locative/encaissement-des-loyers", "promotion-et-chantiers/depenses-de-chantier"],
  "finance-et-comptabilite/comptabilite": ["finance-et-comptabilite/balance-clients", "syndic-copropriete/comptabilite-copropriete"],
  "finance-et-comptabilite/facturation-des-loyers": ["gestion-locative/echeancier-des-loyers", "gestion-locative/honoraires-de-gestion"],
  "finance-et-comptabilite/fournisseurs-et-factures": ["promotion-et-chantiers/depenses-de-chantier", "syndic-copropriete/prestataires-et-contrats"],
  "finance-et-comptabilite/saisie-et-validation": ["finance-et-comptabilite/comptabilite", "finance-et-comptabilite/caisse"],
  "finance-et-comptabilite/tresorerie": ["patrimoine-multi-actifs/tresorerie-previsionnelle", "gestion-locative/encaissement-des-loyers"],

  // Maintenance
  "maintenance/demandes-d-intervention": ["portails-clients/signalement-incidents-locataire", "syndic-copropriete/incidents-copropriete"],
  "maintenance/prestataires-de-maintenance": ["syndic-copropriete/prestataires-et-contrats", "patrimoine-multi-actifs/carnet-d-entretien"],
  "maintenance/tickets-de-maintenance": ["maintenance/demandes-d-intervention", "syndic-copropriete/incidents-copropriete"],

  // Portails clients
  "portails-clients/signalement-incidents-locataire": ["portails-clients/portail-locataire", "maintenance/demandes-d-intervention"],
  "portails-clients/vue-patrimoine-proprietaire": ["portails-clients/portail-proprietaire", "patrimoine-multi-actifs/consolidation-par-entite"],
};
