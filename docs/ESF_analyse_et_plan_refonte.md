# ESF — Analyse du projet et plan de refonte de BusinessCore (Fintech)

*Rédigé le 09/12/2026 à partir du cahier des charges ESF, du registre Query-Based Design (TDN) et du rapport « Étude et intégration de technologies modernes » (4GI).*

## 1. Le projet en bref

**ESF** = **e**Shop + **S**martExpense + **F**intech. Objectif : un écosystème intégré où les trois applications s'appuient sur le **Kernel-Core** (ERP de YowYob) via des API sécurisées, avec :

- multi-locataire (plusieurs organisations isolées) et RBAC centralisé au Kernel-Core ;
- parcours de bout en bout : **boutique → produit → panier multi-boutiques → commande → paiement → dépense → budget** ;
- IA transverse (pas seulement dans la Fintech) ;
- 12 besoins fonctionnels (BF-01..BF-12) déclinés en **209 opérations ESF-nnn** (Q/C/E/J/A) dans le registre du professeur.

| Application | Rôle dans ESF | Techno actuelle |
|---|---|---|
| KSM eShop | Boutiques multi-locataires, catalogue, panier, commandes, E-pay | Next.js + Kernel-Core |
| SmartExpense | Dépenses, pièces justificatives, budgets prévisionnels | (à confirmer avec l'équipe) |
| Fintech = **BusinessCore** (ce dépôt) | Contenus financiers, blogueurs, documents, IA | Next.js 15 front seul, données en localStorage/JSON |
| Kernel-Core | Identité, rôles, catalogues, stocks, facturation | YowYob (REST) |

Point clé du registre : **ce qui compte, ce sont les opérations, les invariants et les preuves**, pas le nombre d'écrans. 25 arbitrages (AR) doivent être décidés par écrit avant implémentation (notamment ESF-143 : « que signifie Fintech dans ESF ? »).

## 2. Technologies imposées (rapport 4GI → cahier des charges §3.1.3)

| Besoin | Technologie | Rôle |
|---|---|---|
| Socle | Java + Spring Boot | Chaque service |
| Non-bloquant | Spring WebFlux + Project Reactor (`Mono`/`Flux`) | Traitement des requêtes |
| Accès BD réactif | R2DBC | **JDBC bloquant interdit** sur le chemin principal |
| Source de vérité | PostgreSQL (ACID, JSONB) | Persistance |
| Cache | Redis (TTL, LRU) | Cache-aside, sessions, rate-limit, idempotence |
| Recherche | Elasticsearch | Produits, articles, dépenses |
| Événements | Apache Kafka | Bus entre modules (ex. achat → dépense) |
| Sécurité | Spring Security + JWT | AuthN/AuthZ, BCrypt |
| Exécution | Docker / Docker Compose | Tout en local, sans coût |
| Front | HTML5/CSS3/JS — framework libre | On garde Next.js |
| Conception | Design patterns (Facade, Strategy, State, Adapter, Observer…), ACID | |

Conséquence : chaque application doit avoir (ou partager) un **back-end Spring WebFlux** ; les fronts Next.js deviennent des clients sans logique métier.

## 3. Diagnostic de BusinessCore (état au 09/12/2026)

**Fonctionnel** : univers Explorer, Formations, Décryptages (5 catégories), Juniors (collège/lycée/université), Carrières, Innovation, espace connecté (profil, historique, épingles), espace blogueur (publier), admin (modération, bannissement, notifications), assistant IA Adja (Groq).

**Bloquants techniques**
1. Authentification simulée dans le navigateur (localStorage, `btoa`, faux JWT, gardes client) ; mots de passe en clair dans `data/utilisateurs.json`.
2. Next.js 15.1.0 touché par la CVE-2025-66478 → mise à jour requise.
3. `npm run build` échoue sans `GROQ_API_KEY` (client IA créé au chargement du module).
4. `package-lock.json` désynchronisé → `npm ci` échoue.
5. Persistance non partagée (localStorage, fichier `data/logs.json`) ; dossier `app/data/` dupliqué et inutilisé.

**Ergonomie / IHM**
- Shell à double scroll (`h-screen overflow-hidden` + panneau flottant), mauvais sur mobile.
- Sidebar surchargée (jusqu'à 11 entrées avec sous-titres, doublons « Tableau de bord »), pas de navigation mobile adaptée.
- Couleur de fond variable selon l'univers, ~115 couleurs codées en dur, `alert()` natifs, spinner plein écran à l'entrée de l'espace connecté, bulle Adja qui masque le contenu.
- 5 pages de décryptage quasi identiques (~215 lignes chacune).

**Rapidité**
- Tout le layout est client et attend `localStorage` → contenu personnalisé affiché seulement après hydratation.
- `/dashboard` : 262 kB de JS au premier chargement (Recharts) ; contextes article/commentaires montés sur toutes les pages.
- Pas de cache serveur ni de recherche indexée ; dev sans Turbopack.

## 4. Plan de refonte proposé

| Phase | Contenu | Résultat vérifiable |
|---|---|---|
| **0. Assainissement** (rapide) | MAJ Next.js corrigée, lockfile régénéré, client IA instancié à la demande, suppression `app/data/`, `.env.example` | `npm ci && npm run build` passent sans clé |
| **1. Shell & design system** | Nouveau `MainLayout` serveur à scroll natif, Sidebar groupée par rôle + barre basse mobile, Navbar compacte avec menu avatar, tokens uniquement, `Skeleton`/`EmptyState`/`Toast`/`Modal` de confirmation | Lighthouse mobile avant/après, checklist IHM |
| **2. Performance front** | Server Components par défaut, données lues côté serveur, route dynamique unique pour les décryptages, Recharts et Adja en `dynamic()`, `loading.tsx`/`error.tsx` | First Load JS ≤ 130 kB par route, `/dashboard` < 150 kB |
| **3. Back-end `fintech-service`** | Spring Boot WebFlux + R2DBC + PostgreSQL, Spring Security JWT, Redis, Elasticsearch, Kafka (outbox), Docker Compose | OpenAPI publiée, tests WebTestClient/Testcontainers |
| **4. Branchement & suppression des mocks** | Front branché sur l'API (cookies HttpOnly, middleware), suppression `auth-context`/`article-context` localStorage | Plus aucun mot de passe/jeton dans le navigateur |
| **5. Intégration ESF** | Événements `fintech.content-published`, `document.available` ; RBAC via Kernel-Core ; Adja en RAG sur Elasticsearch | Recette ESF : isolation A/B, idempotence, mode IA dégradé |

Les phases 1–2 améliorent immédiatement l'ergonomie et la vitesse sans dépendre du back-end ; la phase 3 peut démarrer en parallèle.

## 5. Skills Claude Code fournis (`.claude/skills/`)

| Skill | Portée |
|---|---|
| `businesscore-overview` | Carte du dépôt, dettes, cible |
| `businesscore-ui-ux` | Règles d'IHM, navigation par rôle, design system, accessibilité |
| `businesscore-performance` | Règles de rapidité, budgets, protocole de mesure |
| `businesscore-backend` | `fintech-service` WebFlux/R2DBC : schéma, API, états, branchement du front |
| `esf-query-based-design` | Méthode QBD + registre complet des 209 opérations (`references/registre-qbd.md`) |
| `esf-architecture` | Architecture cible ESF, rôle exact de chaque technologie, patterns, compose |
| `esf-event-integration` | Kafka : topics, enveloppe, outbox, idempotence, flux paiement → dépense |
| `esf-security-multitenancy` | Acteurs, JWT, RBAC Kernel-Core, isolation tenant, audit, tests |
| `esf-ai-transverse` | Un cas IA évalué par application, baselines, métriques, mode dégradé |

Claude les charge automatiquement quand une tâche correspond à leur description ; ils sont versionnés avec le code pour que toute l'équipe en profite.

## 6. Décisions à prendre par l'équipe / la MOA

1. Back-end : un `fintech-service` dans ce dépôt (sous `services/`) ou un dépôt séparé ?
2. Identité : branchement direct au Kernel-Core dès maintenant, ou `auth-service` local adaptateur en attendant l'accès YowYob ?
3. ESF-143/134 : périmètre exact de la « Fintech » et mission des blogueurs.
4. Conserver Next.js pour le front (recommandé, autorisé par le cahier des charges) ?
