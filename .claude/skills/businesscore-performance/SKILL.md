---
name: businesscore-performance
description: Règles de performance et de rapidité d'exécution pour le front Next.js de BusinessCore (Fintech ESF) — Server Components par défaut, données chargées côté serveur, taille des bundles, cache, images, imports dynamiques, mesure avant/après. À utiliser quand une page est lente, avant d'ajouter une dépendance, un "use client", un import de JSON ou de bibliothèque de graphiques, et pour vérifier qu'une modification ne dégrade pas les performances.
---

# Performance — front BusinessCore

Objectif ESF : API p95 < 2 s ; côté front viser **LCP < 2,5 s, INP < 200 ms, CLS < 0,1** sur mobile milieu de gamme en 4G, et **First Load JS ≤ 130 kB** par route (sortie de `next build`).

## Mesures de référence (build du 09/12/2026, Next 15.1)

- JS partagé : 106 kB ; la plupart des routes 109–135 kB.
- `/dashboard` : **262 kB** (Recharts ~450 Ko non minifié chargé d'emblée) ; `/dashboard/profile` : 164 kB.
- Toutes les pages passent par un layout client (`MainLayout`, `AuthProvider`, `ArticleProvider`) qui lit `localStorage` au montage → rien de personnalisé n'apparaît avant hydratation, et l'espace connecté affiche un spinner plein écran.
- `ArticleProvider` (articles, commentaires, notifications) est monté sur **toutes** les pages, même publiques.
- `next dev` sans Turbopack : compilation lente des pages qui importent les gros JSON (`formations-cameroun.json` 321 Ko).

## Règles

1. **Server Components par défaut.** `"use client"` uniquement sur les feuilles interactives (bouton épingler, formulaire, chat), jamais sur une page entière ni sur le layout. Le shell (Sidebar/Navbar) est serveur ; seuls le bouton menu mobile, la recherche et le menu avatar sont des îlots client.
2. **Données côté serveur.** Les JSON (puis l'API `fintech-service`) sont lus dans des Server Components / fonctions `lib/server/*` marquées `import "server-only"` → ils ne finissent jamais dans le bundle client. Passer aux composants client uniquement les champs affichés.
3. **Session lue côté serveur** (cookie HttpOnly + `middleware.ts` pour rediriger) au lieu d'un `useEffect` + spinner. Le rôle détermine la navigation dès le HTML initial.
4. **Contextes ciblés** : un provider n'enveloppe que le segment qui en a besoin (ex. `ArticleProvider` seulement sous `/dashboard/blogueur` et `/dashboard/admin`).
5. **Statique d'abord** : pages de contenu en SSG/ISR (`generateStaticParams`, `export const revalidate = 3600`) ; une seule route dynamique `app/decryptages/[categorie]/page.tsx` au lieu de 5 copies.
6. **Lourds en différé** : `next/dynamic` pour Recharts, le chat Adja, les éditeurs ; Recharts uniquement dans le composant graphique (`ssr: false` si nécessaire) avec un `Skeleton` de même taille (pas de CLS).
7. **Images** : `next/image` avec `sizes` et dimensions ; `priority` seulement pour l'image LCP ; pas de `<img>` brut ; domaines déclarés dans `next.config.ts`.
8. **Polices** : `next/font` (déjà en place) ; limiter les graisses Poppins à celles utilisées.
9. **Recherche globale** : ne pas importer tout `mock-data` dans le client ; appeler un endpoint de recherche (`/api/search` → Elasticsearch du `fintech-service`) avec debounce 250 ms et `AbortController`.
10. **Listes longues** : pagination serveur ou « charger plus » ; virtualiser au-delà de ~200 éléments.
11. **Streaming** : `loading.tsx` + `<Suspense>` autour des blocs lents pour afficher le shell immédiatement.
12. **Pas de travail inutile au rendu** : pas de `JSON.parse(localStorage…)` répété à chaque rendu, `useMemo` pour les filtres coûteux, éviter `backdrop-blur` sur de grandes surfaces fixes (coûteux au scroll sur mobile).
13. **Dev** : `next dev --turbopack`.

## Côté back-end (`fintech-service`)

Lectures fréquentes (liste d'articles publiés, formations, métiers) en cache Redis cache-aside avec TTL et invalidation par événement `esf.fintech.content-published.v1` ; recherche dans Elasticsearch, pas de `LIKE '%…%'` sur PostgreSQL ; pagination par curseur ; réponses compressées (gzip/br) ; en-têtes `Cache-Control`/`ETag` sur les contenus publics.

## Protocole de mesure (avant/après chaque PR de refonte)

```bash
npm run build            # relever la colonne "First Load JS" des routes touchées
npx @next/bundle-analyzer # (ou ANALYZE=true avec le plugin) pour identifier un gros module
```
Puis Lighthouse mobile (Chrome DevTools) sur `/`, `/formations`, `/decryptages`, `/dashboard`. Reporter les chiffres avant/après dans la description de la PR. Une PR qui augmente le First Load JS d'une route de plus de 10 kB doit le justifier.
