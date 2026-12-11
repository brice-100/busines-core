---
name: businesscore-overview
description: Carte du dépôt BusinessCore (le module Fintech d'ESF) — ce que fait la plateforme, ses univers (Explorer, Formations, Décryptages, Juniors, Carrières, Innovation, espace Blogueur/Admin, assistant IA Adja), sa structure Next.js, ses dettes techniques connues et sa place dans ESF. À lire en premier avant toute modification de ce dépôt, toute refonte, ou pour savoir où se trouve un écran, une donnée ou une règle.
---

# BusinessCore — module Fintech de la plateforme ESF

## Ce que c'est

Plateforme **éducative et éditoriale** sur la fintech et la finance au Cameroun/Afrique : formations et établissements, décryptages (crypto, néobanques, marchés, monnaie digitale, finance durable), parcours Juniors (collège, lycée, université), carrières/métiers, startups & innovation, articles publiés par des **blogueurs** et modérés par un **administrateur**, assistant IA **Adja** (Groq, Llama 3.1).

Dans ESF, c'est l'application « Fintech » : le cahier des charges lui attribue le rôle **Blogueur** (« renseigne des informations sur la section Fintech ») et la collecte de documents (BF-10). Le registre QBD la couvre par ESF-134 (mission des blogueurs, *arbitrage*), ESF-136..142 (tableaux financiers autorisés, preuves de transaction, contenus publiés, workflow de validation, provenance des documents) et ESF-157..162 (IA documentaire). **ESF-143 (que signifie « Fintech » ?) et ESF-144 (crédit/épargne hors MVP) restent à trancher** : ne pas ajouter de fonctions financières réglementées.

## Stack actuelle

Next.js 15.1 (App Router) · React 19 · TypeScript strict · Tailwind CSS 4 (`@theme` dans `app/globals.css`) · lucide-react · recharts · react-hook-form + zod · `openai` SDK pointé sur Groq (`app/api/chat/route.ts`).

## Carte du code

| Chemin | Contenu |
|---|---|
| `app/layout.tsx` | Layout racine : `AuthProvider` → `ArticleProvider` → `MainLayout` (client) |
| `components/layout/` | `MainLayout` (shell), `Sidebar` (navigation), `Navbar` (recherche, épingles, avatar), `Footer` |
| `components/ui/` | Primitives : `Button`, `Card`, `Badge`, `Input`, `Modal`, `GlobalSearch`, `PinButton`, `RoleBadge` |
| `components/modules/<univers>/` | Composants propres à un univers |
| `components/AdjaBubble.tsx` | Assistant IA Adja (bulle flottante) ; route `app/api/chat` + base de connaissances `lib/adja-knowledge.ts` (RAG sur les contenus de la plateforme) |
| `app/<univers>/` | Pages : `explorer`, `formations`, `decryptages`, `juniors`, `carrieres`, `innovation`, `a-propos` |
| `app/dashboard/` | Espace connecté : accueil, `profile`, `history`, `epingles`, `blogueur` (+`publier`), `admin` |
| `app/(auth)/` | `login`, `register` |
| `app/api/` | `chat` (Groq), `logs` (écrit `data/logs.json`), `user/profile` |
| `lib/` | `auth-context` (auth simulée en localStorage), `article-context` (articles/commentaires/notifications en localStorage), `mock-data`, `*-data.ts`, hooks |
| `data/` | JSON sources (le plus gros : `formations-cameroun.json` 321 Ko) |
| `app/data/` | **Copie obsolète et non importée** de `data/` (à supprimer) |
| `types/index.ts` | Types partagés (`User`, `UserRole`, `Article`, …) |

Rôles actuels (`UserRole`) : `utilisateur`, `blogueur`, `administrateur` (+ mode visiteur). Correspondance ESF : Visiteur, Client/Utilisateur, Blogueur (`FINTECH_AUTHOR`), Administrateur plateforme.

## Dettes connues (diagnostic du 09/12/2026)

1. **Sécurité** : authentification entièrement côté navigateur (mots de passe « hachés » en `btoa` dans `localStorage`, faux JWT, garde de routes côté client) ; `data/utilisateurs.json` contient des mots de passe en clair. Contraire à BF-01/02 et à Spring Security/JWT imposés.
2. **Next.js 15.1.0 vulnérable** (CVE-2025-66478) → monter en version corrigée.
3. **Build cassée sans `GROQ_API_KEY`** : le client OpenAI est instancié au chargement du module dans `app/api/chat/route.ts`.
4. `package-lock.json` désynchronisé de `package.json` (`npm ci` échoue).
5. Persistance de démonstration : `localStorage` + écriture de fichier JSON (`/api/logs`) — non multi-utilisateur, non multi-tenant, perdu en déploiement.
6. Ergonomie / IHM et performance : voir skills `businesscore-ui-ux` et `businesscore-performance`.
7. Duplication : 5 pages `app/decryptages/<categorie>/page.tsx` quasi identiques (~215 lignes chacune) → une route dynamique ; `app/data/` dupliqué.
8. ~115 couleurs hexadécimales codées en dur au lieu des tokens du thème ; `alert()` utilisé pour des messages.

## Cible de la refonte

Décision d'équipe du 09/12/2026 : **aucun back-end propre**. Le **Kernel-Core YowYob est le back-end** des trois plateformes ESF (son module `education` couvre blogs, cours, favoris et candidatures de rédacteur ; `ratings` couvre commentaires et likes ; `auth`/`users` couvrent identité et profil). La refonte porte sur le front Next.js :
1. **IHM / ergonomie** — skill `businesscore-ui-ux` ;
2. **rapidité** — skill `businesscore-performance` ;
3. **branchement au Kernel** à la place du localStorage et des JSON simulés, via un serveur Next.js intermédiaire sans logique métier — skill `businesscore-kernel-bff`.

La refonte se fait dans **Antigravity IDE** : les mêmes skills sont copiés dans `.agents/skills/` (format identique) et résumés dans `AGENTS.md`.

## Commandes

```bash
npm install          # (npm ci une fois le lockfile régénéré)
npm run dev          # http://localhost:3000
npm run build        # nécessite GROQ_API_KEY tant que le bug n°3 n'est pas corrigé
npm run lint
```
Comptes de démo : voir `data/utilisateurs.json` (à supprimer quand l'authentification passera par le Kernel-Core).

## Conventions d'équipe

Branches `feature/<module>`, commits `feat(module): …` (voir `CONTRIBUTING.md`). Les dossiers `components/ui`, `components/layout` et `app/globals.css` sont partagés : toute modification doit être annoncée à l'équipe.
