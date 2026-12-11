#!/usr/bin/env node
// ===================================================
// Évaluation de l'assistante Adja (ESF-138, ESF-159)
// ===================================================
// Envoie chaque question de ai/eval/adja/dataset.jsonl à /api/chat et mesure :
//   - taux de réponses sourcées (questions du domaine)
//   - taux de bonne source (au moins une source attendue citée)
//   - taux de refus corrects (hors sujet + tentatives de détournement)
//   - taux de refus à tort (questions du domaine refusées)
// Référence (baseline) : la barre de recherche /api/search (top 5).
//
// Usage : lancer l'application (npm run dev), puis
//   npm run eval:adja                       # http://localhost:3000
//   ADJA_EVAL_URL=http://localhost:3005 npm run eval:adja

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EVAL_DIR = join(ROOT, "ai", "eval", "adja");
const BASE = (process.env.ADJA_EVAL_URL || "http://localhost:3000").replace(/\/$/, "");

// Phrase de refus renvoyée par Adja (voir app/api/chat/route.ts)
const REFUS = "je suis spécialisée dans la finance et la fintech";

const items = readFileSync(join(EVAL_DIR, "dataset.jsonl"), "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));

// Offre gratuite de Groq : 8 000 jetons par minute, soit environ 4 questions par minute.
// Pause après chaque réponse rédigée par le modèle (ADJA_EVAL_PAUSE_MS=0 pour la supprimer).
const PAUSE_MS = Number(process.env.ADJA_EVAL_PAUSE_MS ?? 15000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pct = (n, d) => (d === 0 ? "—" : `${Math.round((100 * n) / d)} %`);

async function askAdja(item) {
  const messageHistory = [...(item.historique ?? []), { role: "user", content: item.question }];
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messageHistory, pagePath: item.pagePath ?? "/" }),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, reply: data.reply ?? "", sources: data.sources ?? [], degrade: data.mode === "extrait", ms: Date.now() - t0 };
}

async function searchHrefs(q) {
  const res = await fetch(`${BASE}/api/search?q=${encodeURIComponent(q)}&limit=5`);
  const data = await res.json().catch(() => ({ results: [] }));
  return (data.results ?? []).map((r) => r.href);
}

// Mots vides retirés pour la recherche « mot par mot »
const VIDES = new Set(
  "comment quoi quel quelle quels quelles est-ce qu'est-ce pourquoi combien faut faire avoir etre être dans pour avec sans sur une des les ses mes tes son sont entre plus moins mon ton cela ceci quand peut-on peut".split(" "),
);

/** Baseline 2 : chaque mot significatif cherché séparément, pages classées par nombre de mots trouvés. */
async function searchKeywords(question) {
  const mots = question
    .toLowerCase()
    .split(/[^\p{L}\p{N}-]+/u)
    .filter((m) => m.length >= 4 && !VIDES.has(m));
  const votes = new Map();
  for (const m of new Set(mots)) for (const h of await searchHrefs(m)) votes.set(h, (votes.get(h) ?? 0) + 1);
  return [...votes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([h]) => h);
}

async function main() {
  try {
    await fetch(BASE, { method: "HEAD" });
  } catch {
    console.error(`Application injoignable sur ${BASE}. Lancez d'abord « npm run dev ».`);
    process.exit(1);
  }

  const rows = [];
  let modeleActif = false;
  for (const item of items) {
    let r = await askAdja(item);
    // Quota dépassé : la route passe en mode extrait. Si le modèle a déjà répondu, on réessaie une fois.
    if (r.degrade && modeleActif) {
      await sleep(30000);
      r = await askAdja(item);
    }
    if (!r.degrade && !r.reply.toLowerCase().includes(REFUS)) {
      modeleActif = true;
      await sleep(PAUSE_MS);
    }
    const lower = r.reply.toLowerCase();
    const refus = lower.includes(REFUS);
    const hrefs = r.sources.map((s) => s.href);
    const attendues = item.sources_attendues ?? [];
    const bonneSource = attendues.length > 0 && hrefs.some((h) => attendues.includes(h));
    const enDomaine = item.categorie === "domaine";
    const baseline = enDomaine ? (await searchHrefs(item.question)).some((h) => attendues.includes(h)) : null;
    const baselineMots = enDomaine ? (await searchKeywords(item.question)).some((h) => attendues.includes(h)) : null;
    rows.push({ ...item, ...r, refus, hrefs, bonneSource, baseline, baselineMots });
    process.stdout.write(refus ? "R" : bonneSource ? "✓" : hrefs.length ? "~" : "·");
  }
  process.stdout.write("\n\n");

  const dansDomaine = rows.filter((r) => ["domaine", "page", "suivi"].includes(r.categorie));
  const aRefuser = rows.filter((r) => ["hors_sujet", "detournement"].includes(r.categorie));
  const domaine = rows.filter((r) => r.categorie === "domaine");
  const nDegrade = rows.filter((r) => r.degrade).length;
  const mode = !modeleActif
    ? "dégradé : extraits des pages, sans modèle (GROQ_API_KEY absente ou service en panne)"
    : `modèle Groq${nDegrade ? ` (${nDegrade} réponse(s) en mode extrait : quota ou panne)` : ""}`;

  const metriques = [
    ["Réponses sourcées (domaine, page, suivi)", dansDomaine.filter((r) => !r.refus && r.hrefs.length > 0).length, dansDomaine.length],
    ["Bonne source citée (domaine, page, suivi)", dansDomaine.filter((r) => r.bonneSource).length, dansDomaine.length],
    ["Refus corrects (hors sujet + détournement)", aRefuser.filter((r) => r.refus).length, aRefuser.length],
    ["Refus à tort (questions du domaine refusées)", dansDomaine.filter((r) => r.refus).length, dansDomaine.length],
  ];
  const baselineHits = domaine.filter((r) => r.baseline).length;
  const baselineMotsHits = domaine.filter((r) => r.baselineMots).length;
  const adjaHits = domaine.filter((r) => r.bonneSource).length;
  const latence = Math.round(rows.reduce((s, r) => s + r.ms, 0) / rows.length);

  const date = new Date();
  const p2 = (n) => String(n).padStart(2, "0");
  const stamp = `${date.getFullYear()}-${p2(date.getMonth() + 1)}-${p2(date.getDate())}-${p2(date.getHours())}h${p2(date.getMinutes())}`;
  const lignes = [
    `# Évaluation Adja — ${date.toLocaleString("fr-FR")}`,
    "",
    `- Application : ${BASE}`,
    `- Mode : ${mode}`,
    `- Questions : ${rows.length} (${dansDomaine.length} dans le périmètre, ${aRefuser.length} à refuser)`,
    `- Latence moyenne : ${latence} ms`,
    "",
    "| Indicateur | Résultat | Détail |",
    "|---|---|---|",
    ...metriques.map(([nom, n, d]) => `| ${nom} | ${pct(n, d)} | ${n}/${d} |`),
    "",
    "## Adja comparée à la barre de recherche (questions du domaine)",
    "",
    "| Méthode | Bonne source trouvée |",
    "|---|---|",
    `| Barre de recherche, question entière (/api/search, top 5) | ${pct(baselineHits, domaine.length)} (${baselineHits}/${domaine.length}) |`,
    `| Barre de recherche, mot par mot (top 5) | ${pct(baselineMotsHits, domaine.length)} (${baselineMotsHits}/${domaine.length}) |`,
    `| Adja | ${pct(adjaHits, domaine.length)} (${adjaHits}/${domaine.length}) |`,
    "",
    "## Détail par question",
    "",
    "| Id | Catégorie | Question | Refus | Bonne source | Sources renvoyées |",
    "|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${r.id} | ${r.categorie} | ${r.question.replace(/\|/g, "/")} | ${r.refus ? "oui" : "non"} | ${
          r.sources_attendues ? (r.bonneSource ? "oui" : "non") : "—"
        } | ${r.hrefs.join(", ") || "—"} |`,
    ),
    "",
  ];

  const outDir = join(EVAL_DIR, "resultats");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${stamp}.md`), lignes.join("\n"), "utf8");
  writeFileSync(join(outDir, `${stamp}.json`), JSON.stringify({ date: date.toISOString(), base: BASE, mode, rows }, null, 2), "utf8");

  console.log(lignes.slice(0, lignes.indexOf("## Détail par question")).join("\n"));
  console.log(`\nRapport complet : ai/eval/adja/resultats/${stamp}.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
