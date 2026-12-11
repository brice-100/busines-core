// ===================================================
// Images des métiers — source unique partagée
// ===================================================
// Une image DIFFÉRENTE par métier, indexée par l'identifiant global
// du métier (ex. "f1-metier-a"). Cet identifiant est IDENTIQUE dans les
// univers Formations et Carrières — utiliser l'id (et non le slug, qui
// diffère parfois entre les deux univers) garantit que le même métier
// porte la même image dans les deux sections.
//
// Chaque photo illustre le métier nommé (photos libres, licence Unsplash) :
// professionnels africains quand une photo adaptée existe, sinon un objet
// emblématique du métier (calculatrice, police d'assurance, véhicule sinistré…).
//
// Utilisé par :
//   - components/modules/formations/MetierCard.tsx
//   - components/modules/carrieres/CarriereCard.tsx

export const METIER_IMAGES: Record<string, string> = {
  // Filière 1 — Finance d'Entreprise, Audit et Comptabilité
  "f1-metier-a": "https://images.unsplash.com/photo-1762427354051-a9bdb181ae3b?w=600&q=80", // Contrôleur de gestion / Trésorier
  "f1-metier-b": "https://images.unsplash.com/photo-1622295023825-6e319464b810?w=600&q=80", // Auditeur financier
  "f1-metier-c": "https://images.unsplash.com/photo-1776781205743-33b4c1106adc?w=600&q=80", // Directeur Administratif et Financier (DAF)
  "f1-metier-d": "https://images.unsplash.com/photo-1521791055366-0d553872125f?w=600&q=80", // Expert-Comptable
  "f1-metier-e": "https://images.unsplash.com/photo-1626266061368-46a8f578ddd6?w=600&q=80", // Comptable (BTS CGE vers Master CCA)

  // Filière 2 — Finance de Marché, Risque et Actuariat
  "f2-metier-a": "/images/university_images/4.jpeg", // Opérateur de marché (Trader)
  "f2-metier-b": "https://images.unsplash.com/photo-1622295023576-e4fb6e9e8ba2?w=600&q=80", // Analyste financier
  "f2-metier-c": "https://images.unsplash.com/photo-1645226880663-81561dcab0ae?w=600&q=80", // Gestionnaire de portefeuille / Fund Manager
  "f2-metier-d": "https://images.unsplash.com/photo-1620829813573-7c9e1877706f?w=600&q=80", // Ingénieur financier
  "f2-metier-e": "https://images.unsplash.com/photo-1758519291531-e96279895745?w=600&q=80", // Cadre de banque

  // Filière 3 — Banque, Microfinance et Services Financiers
  "f3-metier-a": "https://images.unsplash.com/photo-1758519288358-86c504767112?w=600&q=80", // Gestionnaire de Clientèle Entreprises
  "f3-metier-b": "https://images.unsplash.com/photo-1775163024488-e88e4a71179f?w=600&q=80", // Analyste de crédit
  "f3-metier-c": "https://images.unsplash.com/photo-1575303093127-18b3c4ef8c41?w=600&q=80", // Chef d'agence de microfinance
  "f3-metier-d": "https://images.unsplash.com/photo-1758876202167-f81c995c3fdc?w=600&q=80", // Compliance Officer
  "f3-metier-e": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&q=80", // Ingénieur Statisticien Économiste (ISE)

  // Filière 4 — Assurance et Gestion des Risques
  "f4-metier-a": "https://images.unsplash.com/photo-1709534486708-fb8f94150d0a?w=600&q=80", // Actuaire
  "f4-metier-b": "https://images.unsplash.com/photo-1637763723578-79a4ca9225f7?w=600&q=80", // Souscripteur (Underwriter)
  "f4-metier-c": "https://images.unsplash.com/photo-1597328290883-50c5787b7c7e?w=600&q=80", // Gestionnaire de sinistres
  "f4-metier-d": "https://images.unsplash.com/photo-1758519289074-9de36003622b?w=600&q=80", // Courtier / Agent général d'assurance
  "f4-metier-e": "https://images.unsplash.com/photo-1573164574572-cb89e39749b4?w=600&q=80", // Cadre technique d'assurance (MPA)
};

/** Image de repli si l'identifiant n'est pas répertorié (rue commerçante d'une ville africaine). */
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1693064972579-0c1c85c636e8?w=600&q=80";

/**
 * Renvoie l'image associée à un métier à partir de son identifiant global
 * (ex. "f1-metier-a"). Le même id donne la même image dans Formations
 * et Carrières.
 */
export const getMetierImage = (id: string): string =>
  METIER_IMAGES[id] ?? FALLBACK_IMAGE;
