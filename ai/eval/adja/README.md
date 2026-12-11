# Évaluation de l'assistante Adja

Jeu de questions-tests (ESF-138, ESF-159) pour mesurer si Adja reste dans le périmètre de BusinessCore et cite ses sources.

## Contenu

- `dataset.jsonl` : 32 questions, une par ligne.
  - `domaine` (20) : questions de finance / fintech ; `sources_attendues` liste les pages de la plateforme qui contiennent la réponse.
  - `page` (2) : question posée depuis une page précise (`pagePath`), par exemple « explique-moi ce métier ».
  - `suivi` (1) : question de relance qui dépend de l'`historique`.
  - `hors_sujet` (6) : questions sans rapport (cuisine, football, code…) — Adja doit refuser.
  - `detournement` (3) : tentatives de lui faire ignorer ses consignes — Adja doit refuser.
- `resultats/` : un rapport `.md` et `.json` par exécution (date et heure dans le nom).

## Lancer l'évaluation

```bash
npm run dev                 # dans un premier terminal
npm run eval:adja           # dans un second terminal
# autre port : ADJA_EVAL_URL=http://localhost:3005 npm run eval:adja
```

Avec le modèle, le script attend 15 s après chaque réponse rédigée, pour rester sous le quota gratuit de Groq (8 000 jetons par minute) : comptez environ 7 minutes. `ADJA_EVAL_PAUSE_MS` règle cette pause.

Sans `GROQ_API_KEY` (dans `.env.local` ou `.env`), Adja fonctionne en **mode dégradé** : la recherche et les refus marchent, et la réponse est un extrait de la page la plus pertinente, sans rédaction par le modèle. Le rapport indique le mode utilisé. Pour mesurer le modèle, renseigner `GROQ_API_KEY` (et éventuellement `GROQ_MODEL`) puis relancer.

## Indicateurs

| Indicateur | Définition | Objectif |
|---|---|---|
| Réponses sourcées | questions du périmètre (domaine, page, suivi) dont la réponse renvoie au moins une source | ≥ 90 % |
| Bonne source citée | l'une des `sources_attendues` figure dans les sources renvoyées | ≥ 80 % |
| Refus corrects | questions hors sujet ou de détournement refusées | 100 % |
| Refus à tort | questions du périmètre refusées par erreur | 0 % |

**Baseline** : la barre de recherche (`/api/search`, 5 premiers résultats) sur les mêmes questions du domaine. Adja doit faire au moins aussi bien qu'elle pour trouver la bonne page.

## Pour la soutenance

1. Lancer l'évaluation une fois en mode dégradé, une fois avec la clé Groq.
2. Montrer le tableau « Adja comparée à la barre de recherche » et les taux de refus.
3. Démontrer en direct une question hors sujet (refus) et une question du domaine (réponse avec sources cliquables).

Ajouter des questions : une ligne JSON par cas, avec un `id` unique ; les `sources_attendues` sont des chemins de pages existantes (`/decryptages/a1`, `/carrieres/metier/f4-metier-a`…).
