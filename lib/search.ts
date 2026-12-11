// ===================================================
// Recherche globale — index construit côté serveur
// ===================================================
// N'importer que depuis du code serveur (Route Handler /api/search,
// page /recherche) : les JSON sources ne doivent pas finir dans le
// bundle du navigateur (voir skill businesscore-performance, règle 9).
//
// Chaque entrée pointe vers une route qui existe réellement : on ne
// référence que des identifiants lus par la page de destination.

import {
  getAllArticles,
  getAllFormations,
  getAllCollegeCourses,
  getAllLyceeCourses,
  getAllUniversiteCourses,
} from "@/lib/mock-data";
import { getAllMetiers as getFormationMetiers } from "@/lib/formations-data";
import { getCarrieres } from "@/lib/carrieres-data";
import { explorerItems } from "@/lib/explorer-data";

export type SearchUniverse =
  | "Pages"
  | "Décryptages"
  | "Explorer"
  | "Formations"
  | "Carrières"
  | "Juniors";

export interface SearchResult {
  id: string;
  titre: string;
  description: string;
  href: string;
  universe: SearchUniverse;
}

interface IndexEntry extends SearchResult {
  /** Texte normalisé du titre (poids fort). */
  t: string;
  /** Texte normalisé du reste (description, catégorie, mots-clés). */
  b: string;
}

/** Minuscules, sans accents ni ponctuation : « Néobanques » → « neobanques ». */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function entry(
  r: SearchResult,
  extra: (string | undefined)[] = [],
): IndexEntry {
  return {
    ...r,
    t: normalize(r.titre),
    b: normalize([r.description, ...extra].filter(Boolean).join(" ")),
  };
}

// Pages de navigation : permettent de trouver un univers par son nom.
const PAGES: Array<[string, string, string, string[]]> = [
  ["/explorer", "Explorer", "Les bases de la fintech et de la monnaie", ["bases", "fondamentaux", "debuter"]],
  ["/formations", "Formations", "Métiers de la finance et cursus au Cameroun", ["cursus", "ecoles", "universites", "etudes"]],
  ["/carrieres", "Carrières", "Où se former et comment évoluer par métier", ["metiers", "emploi", "evolution"]],
  ["/decryptages", "Décryptages", "Analyses et articles sur la finance et la fintech", ["articles", "blog", "analyses"]],
  ["/decryptages/crypto", "Décryptages · Crypto", "Cryptomonnaies, Bitcoin et blockchain", ["bitcoin", "blockchain", "cryptomonnaie"]],
  ["/decryptages/neobanques", "Décryptages · Néobanques", "Banques 100 % mobiles et nouveaux services", ["banque", "mobile", "digitale"]],
  ["/decryptages/marches", "Décryptages · Marchés", "Bourse, marchés financiers et investissement", ["bourse", "bvmac", "investissement"]],
  ["/decryptages/monnaie-digitale", "Décryptages · Monnaie digitale", "Mobile money, monnaie électronique et MNBC", ["mobile money", "paiement", "mnbc"]],
  ["/decryptages/finance-durable", "Décryptages · Finance durable", "Investissement responsable et économie circulaire", ["esg", "climat", "vert"]],
  ["/juniors", "Juniors", "Parcours d'éducation financière collège, lycée, université", ["eleves", "etudiants", "jeunes"]],
  ["/juniors/college", "Juniors · Collège", "Premiers pas avec l'argent et l'épargne", ["college", "enfants"]],
  ["/juniors/lycee", "Juniors · Lycée", "Budget, banque, investissement pour lycéens", ["lycee", "lyceens"]],
  ["/juniors/universite", "Juniors · Université", "Finance avancée pour étudiants", ["universite", "etudiants"]],
  ["/innovation", "Innovation", "Startups fintech africaines et tendances", ["startups", "ia", "regtech", "tendances"]],
  ["/a-propos", "À propos", "La mission de BusinessCore", ["mission", "equipe", "contact"]],
];

let cache: IndexEntry[] | null = null;

function buildIndex(): IndexEntry[] {
  const out: IndexEntry[] = [];

  for (const [href, titre, description, kw] of PAGES) {
    out.push(entry({ id: `page:${href}`, titre, description, href, universe: "Pages" }, kw));
  }

  for (const a of getAllArticles()) {
    out.push(
      entry(
        { id: `article:${a.id}`, titre: a.titre, description: a.resume ?? a.categorie, href: `/decryptages/${a.id}`, universe: "Décryptages" },
        [a.categorie, ...(a.tags ?? [])],
      ),
    );
  }

  for (const x of explorerItems) {
    out.push(
      entry(
        { id: `explorer:${x.id}`, titre: x.title, description: x.desc, href: `/explorer/${x.id}`, universe: "Explorer" },
        [...x.categories, x.details.overview],
      ),
    );
  }

  for (const m of getFormationMetiers()) {
    out.push(
      entry(
        { id: `metier:${m.id}`, titre: m.nom, description: m.filiereTitre, href: `/formations/metier/${m.id}`, universe: "Formations" },
        [m.description],
      ),
    );
    for (const f of m.formations) {
      out.push(
        entry(
          {
            id: `cursus:${m.id}:${f.id}`,
            // `parcours` est un paragraphe : il sert à la recherche, pas au titre
            titre: f.etablissement,
            description: `Cursus · ${m.nom}`,
            href: `/formations/metier/${m.id}/formation/${f.id}`,
            universe: "Formations",
          },
          [f.parcours, m.filiereTitre],
        ),
      );
    }
  }

  for (const f of getAllFormations()) {
    out.push(
      entry(
        { id: `formation:${f.id}`, titre: f.titre, description: f.categorie, href: `/formations/${f.id}`, universe: "Formations" },
        [f.description, ...(f.tags ?? [])],
      ),
    );
  }

  for (const c of getCarrieres()) {
    out.push(
      entry(
        { id: `carriere:${c.id}`, titre: c.nom, description: c.accroche || c.filiereTitre, href: `/carrieres/metier/${c.id}`, universe: "Carrières" },
        [c.filiereTitre, c.mission, ...c.ouSeFormer.map((l) => l.etablissement), ...c.evolution.map((e) => e.poste)],
      ),
    );
  }

  const juniors: Array<[string, string, { id: string; titre: string; description: string; categorie: string; tags: string[] }[]]> = [
    ["college", "Collège", getAllCollegeCourses()],
    ["lycee", "Lycée", getAllLyceeCourses()],
    ["universite", "Université", getAllUniversiteCourses()],
  ];
  for (const [segment, niveau, courses] of juniors) {
    for (const c of courses) {
      out.push(
        entry(
          { id: `junior:${segment}:${c.id}`, titre: c.titre, description: `${niveau} · ${c.categorie}`, href: `/juniors/${segment}/${c.id}`, universe: "Juniors" },
          [c.description, ...(c.tags ?? [])],
        ),
      );
    }
  }

  return out;
}

function getIndex(): IndexEntry[] {
  cache ??= buildIndex();
  return cache;
}

/**
 * Recherche plein texte tolérante aux accents et à l'ordre des mots.
 * Tous les mots de la requête doivent apparaître (titre ou contenu).
 * Classement : titre qui commence par la requête > mot du titre > contenu.
 */
export function search(query: string, limit = 50): SearchResult[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const terms = q.split(" ").filter(Boolean);

  const scored: Array<{ r: IndexEntry; score: number }> = [];
  for (const r of getIndex()) {
    let score = 0;
    let ok = true;
    for (const term of terms) {
      if (r.t.includes(term)) {
        score += r.t.startsWith(term) || r.t.includes(` ${term}`) ? 6 : 4;
      } else if (r.b.includes(term)) {
        score += 1;
      } else {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (r.t.startsWith(q)) score += 10;
    else if (r.t.includes(q)) score += 5;
    if (r.universe === "Pages") score += 2;
    scored.push({ r, score });
  }

  scored.sort((a, b) => b.score - a.score || a.r.titre.localeCompare(b.r.titre, "fr"));
  return scored.slice(0, limit).map(({ r }) => ({
    id: r.id,
    titre: r.titre,
    description: r.description,
    href: r.href,
    universe: r.universe,
  }));
}
