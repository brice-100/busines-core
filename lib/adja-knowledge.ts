// ===================================================
// Base de connaissances de l'assistante Adja (RAG)
// ===================================================
// Découpe les contenus de la plateforme en passages courts, puis retrouve
// les plus pertinents pour une question (score type BM25 simplifié).
// Usage serveur uniquement (route /api/chat) : rien n'est envoyé au navigateur.
//
// Quand les contenus viendront du Kernel-Core, seule `buildPassages()` change :
// la recherche et la route /api/chat restent identiques.

import { getAllArticles, getAllFormations, getAllCollegeCourses, getAllLyceeCourses, getAllUniversiteCourses } from "@/lib/mock-data";
import { getAllMetiers as getFormationMetiers } from "@/lib/formations-data";
import { getCarrieres } from "@/lib/carrieres-data";
import { explorerItems } from "@/lib/explorer-data";
import { normalize } from "@/lib/search";

export interface Passage {
  /** Titre de la page d'origine (affiché comme source). */
  titre: string;
  /** Lien vers la page de la plateforme. */
  href: string;
  /** Texte brut envoyé au modèle. */
  texte: string;
}

interface IndexedPassage extends Passage {
  titleTerms: Set<string>;
  /** Nombre de mots porteurs de sens du titre (sans « différents types », « cours »…). */
  titleSize: number;
  terms: Set<string>;
}

const MAX_PASSAGE_CHARS = 1200;

// Mots vides français (et formules de question) ignorés par la recherche
const STOPWORDS = new Set(
  (
    "a au aux avec ce ces cet cette c ca dans de des du d elle elles en et est etre il ils je j la le les leur leurs l lui ma mais me mes moi mon ne ni nos notre nous on ou par pas pour qu que qui quoi quel quelle quels quelles sa se ses si son sont sur ta te tes toi ton tu un une vos votre vous y " +
    "comment pourquoi quand combien explique expliquer explique moi dis donne donner peux peut puis faire fait faut veux voudrais aimerais savoir sais connais " +
    "bonjour salut merci stp svp please adja plus tres bien quoi cela ceci"
  ).split(" "),
);

/** Normalise puis réduit au radical simple (pluriels) : « banques » → « banque ». */
function tokenize(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
    .map((t) => (t.length > 4 && /[sx]$/.test(t) ? t.slice(0, -1) : t));
}

function clip(text: string, max = MAX_PASSAGE_CHARS): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max).replace(/\s\S*$/, "") + "…" : clean;
}

function buildPassages(): Passage[] {
  const out: Passage[] = [];

  for (const a of getAllArticles()) {
    out.push({
      titre: a.titre,
      href: `/decryptages/${a.id}`,
      texte: clip(`Article « ${a.titre} » (${a.categorie}). ${a.resume} ${a.contenu}`),
    });
  }

  for (const x of explorerItems) {
    out.push({
      titre: x.title,
      href: `/explorer/${x.id}`,
      texte: clip(`${x.title} — ${x.desc}. ${x.details.overview} Points clés : ${x.details.keyPoints.join(" ")} Impact : ${x.details.impact}`),
    });
  }

  for (const c of getCarrieres()) {
    const ecoles = c.ouSeFormer.map((l) => `${l.etablissement} (${l.diplome}, ${l.niveau})`).join(" ; ");
    const evolution = c.evolution.map((e) => `${e.niveau} : ${e.poste} (${e.experience})`).join(" ; ");
    out.push({
      titre: `Métier : ${c.nom}`,
      href: `/carrieres/metier/${c.id}`,
      texte: clip(`Métier « ${c.nom} » (filière ${c.filiereTitre}). ${c.accroche} ${c.mission} Où se former au Cameroun : ${ecoles}. Évolution de carrière : ${evolution}.`),
    });
  }

  for (const m of getFormationMetiers()) {
    const cursus = m.formations.map((f) => `${f.etablissement} — ${f.parcours}`).join(" ; ");
    out.push({
      titre: `Formations : ${m.nom}`,
      href: `/formations/metier/${m.id}`,
      texte: clip(`Formations pour devenir ${m.nom} (filière ${m.filiereTitre}). ${m.description} Cursus disponibles : ${cursus}`),
    });
  }

  for (const f of getAllFormations()) {
    out.push({
      titre: `Formation : ${f.titre}`,
      href: `/formations/${f.id}`,
      texte: clip(`Formation en ligne « ${f.titre} » (${f.categorie}, niveau ${f.niveau}, ${f.duree}). ${f.description}`),
    });
  }

  type Section = { titre: string; contenu: string; exemple?: string };
  const juniors: Array<[string, string, { id: string; titre: string; description: string; sections?: Section[] }[]]> = [
    ["college", "Collège", getAllCollegeCourses()],
    ["lycee", "Lycée", getAllLyceeCourses()],
    ["universite", "Université", getAllUniversiteCourses()],
  ];
  for (const [segment, niveau, courses] of juniors) {
    for (const c of courses) {
      const href = `/juniors/${segment}/${c.id}`;
      out.push({ titre: `Cours ${niveau} : ${c.titre}`, href, texte: clip(`Cours Juniors (${niveau}) « ${c.titre} ». ${c.description}`) });
      for (const s of c.sections ?? []) {
        out.push({
          titre: `Cours ${niveau} : ${c.titre}`,
          href,
          texte: clip(`Cours « ${c.titre} », partie « ${s.titre} ». ${s.contenu} ${s.exemple ? `Exemple : ${s.exemple}` : ""}`),
        });
      }
    }
  }

  return out;
}

let cache: { passages: IndexedPassage[]; idf: Map<string, number> } | null = null;

function getIndex() {
  if (cache) return cache;
  const passages: IndexedPassage[] = buildPassages().map((p) => ({
    ...p,
    titleTerms: new Set(tokenize(p.titre)),
    titleSize: Math.max(1, new Set(tokenize(p.titre).filter((t) => !TITLE_FILLER.has(t))).size),
    terms: new Set(tokenize(p.texte)),
  }));
  const df = new Map<string, number>();
  for (const p of passages) for (const t of p.terms) df.set(t, (df.get(t) ?? 0) + 1);
  const n = passages.length;
  const idf = new Map<string, number>();
  for (const [t, d] of df) idf.set(t, Math.log(1 + (n - d + 0.5) / (d + 0.5)));
  cache = { passages, idf };
  return cache;
}

/**
 * Passages les plus pertinents pour une question.
 * Un mot présent dans le titre compte double ; un seul passage par page
 * (le meilleur), pour varier les sources.
 */
// Mots qui désignent un type de page plutôt qu'un sujet (« ce métier », « cet article ») :
// ils ne départagent pas les contenus, on les ignore pour la recherche.
const GENERIC = new Set(tokenize("metier metiers page article cours formation formations exemple question sujet chose"));

function score(question: string) {
  const { passages, idf } = getIndex();
  const terms = [...new Set(tokenize(question))].filter((t) => !GENERIC.has(t));
  const scored: Array<{ p: IndexedPassage; score: number; titleHit: boolean }> = [];
  if (terms.length === 0) return scored;

  for (const p of passages) {
    let score = 0;
    let matched = 0;
    let titleHit = false;
    for (const t of terms) {
      const w = idf.get(t) ?? 0;
      if (p.titleTerms.has(t)) {
        // Bonus pour un titre centré sur le mot : « Les différents types de monnaie »
        // passe avant « La Monnaie-Déchet et l'économie circulaire » pour « la monnaie ».
        score += 2 * w + w / p.titleSize;
        matched++;
        titleHit = true;
      } else if (p.terms.has(t)) {
        score += w;
        matched++;
      }
    }
    // Au moins un mot significatif, et au moins un tiers de la question couvert
    if (matched > 0 && score >= 1.5 && matched / terms.length >= 0.33) scored.push({ p, score, titleHit });
  }
  return scored.sort((a, b) => b.score - a.score);
}

/**
 * Vrai si un mot de la question figure dans le titre d'un contenu de la plateforme.
 * Sert à distinguer une vraie question sur un sujet traité (« les néobanques ») d'une
 * coïncidence de vocabulaire (« raconte-moi une blague » trouvé dans un exemple de cours).
 */
export function matchesTopic(question: string): boolean {
  return score(question).some((s) => s.titleHit);
}

// Mots de titre qui ne portent pas le sujet : préfixes ajoutés par buildPassages() et tournures
// d'introduction. Ignorés pour mesurer à quel point un titre est centré sur la question.
const TITLE_FILLER = new Set(
  tokenize("cours college lycee universite metier formation formations differents types introduction bases notions comprendre guide"),
);

export function retrieve(question: string, k = 5): Passage[] {
  const seen = new Set<string>();
  const out: Passage[] = [];
  for (const { p } of score(question)) {
    if (seen.has(p.href)) continue;
    seen.add(p.href);
    out.push({ titre: p.titre, href: p.href, texte: p.texte });
    if (out.length >= k) break;
  }
  return out;
}

// En-têtes ajoutés par buildPassages() : utiles à la recherche, pas à la lecture.
const HEADER = /^(Article|Cours|Métier|Formation en ligne) .*«|^Formations pour devenir |^» /;

/**
 * Réponse extractive (sans modèle) : les phrases du passage qui contiennent le plus
 * de mots de la question, dans leur ordre d'origine.
 */
export function extractAnswer(question: string, passage: Passage, maxChars = 450): string {
  const terms = new Set(tokenize(question).filter((t) => !GENERIC.has(t)));
  const sentences = passage.texte
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && !HEADER.test(s));
  if (sentences.length === 0) return "";

  const ranked = sentences
    .map((s, i) => ({ s, i, score: tokenize(s).filter((t) => terms.has(t)).length }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  // Aucune phrase ne reprend la question (« explique ce métier ») : début de la page.
  const picked = ranked[0].score > 0 ? ranked.slice(0, 2) : ranked.filter((r) => r.i < 2);

  let out = "";
  for (const { s } of picked.sort((a, b) => a.i - b.i)) {
    if (out && out.length + s.length > maxChars) break;
    out += (out ? " " : "") + s;
  }
  return clip(out, maxChars);
}

/** Passage principal de la page où se trouve l'utilisateur (contexte « cette page »). */
export function getPagePassage(pathname: string): Passage | null {
  const { passages } = getIndex();
  const p = passages.find((x) => x.href === pathname);
  return p ? { titre: p.titre, href: p.href, texte: p.texte } : null;
}

// Vocabulaire du domaine : une question qui en contient au moins un mot est
// considérée dans le périmètre, même si aucun passage ne correspond.
const DOMAIN = new Set(
  tokenize(
    "argent monnaie banque bancaire compte epargne epargner credit pret emprunt dette endettement interet taux budget depense revenu salaire " +
      "finance financier fintech paiement payer mobile money momo orange mtn wallet portefeuille transfert virement carte " +
      "arnaque escroquerie fraude phishing hameconnage piratage " +
      "tontine njangi microfinance assurance assureur sinistre actuaire risque bourse action obligation marche investir investissement placement " +
      "crypto cryptomonnaie bitcoin blockchain ethereum stablecoin mnbc cbdc neobanque fcfa xaf beac cemac cobac cima bvmac " +
      "comptable comptabilite audit auditeur fiscalite impot tva facture tresorerie gestion controle " +
      "metier carriere emploi stage formation ecole universite master licence bts diplome cursus etude orientation " +
      "entreprise entrepreneur entrepreneuriat startup innovation regtech insurtech economie inflation businesscore",
  ),
);

/** Vrai si la question parle d'un sujet du domaine de la plateforme. */
export function isInDomain(text: string): boolean {
  return tokenize(text).some((t) => DOMAIN.has(t));
}

/** Salutations et remerciements : on laisse Adja y répondre poliment. */
export function isSmallTalk(text: string): boolean {
  const n = normalize(text);
  return n.length <= 40 && /^(bonjour|bonsoir|salut|hello|coucou|merci|ok|d accord|au revoir|bonne (journee|soiree)|qui es tu|tu es qui|que sais tu faire|aide moi|aide)\b/.test(n);
}

/** Vrai si la question désigne la page consultée (« ce métier », « cette page », « ici »). */
export function refersToPage(text: string): boolean {
  return /\b(ce|cet|cette|ces|ici)\b/.test(normalize(text));
}
