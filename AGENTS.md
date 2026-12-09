# BusinessCore — consignes pour les agents (Antigravity, Claude Code)

BusinessCore est l'application **Fintech** de la plateforme **ESF** (eShop + SmartExpense + Fintech), projet 4GI ENSPY encadré par le Pr. Djotio Ndié. C'est une plateforme éducative et éditoriale sur la finance et la fintech : formations, décryptages, carrières, juniors, innovation, articles de blogueurs modérés par un administrateur, assistant IA « Adja ».

## Décisions en vigueur

1. **Le Kernel-Core YowYob est le back-end.** Aucun back-end propre (ni base de données, ni service Java) n'est développé dans ce dépôt. Le serveur Next.js sert seulement d'intermédiaire vers le Kernel (skill `businesscore-kernel-bff`).
2. **Front : Next.js (App Router) + React + TypeScript + Tailwind CSS 4.**
3. **Objectif actuel : refonte** de l'ergonomie / IHM et de la rapidité d'exécution, puis remplacement des simulations (localStorage, JSON écrits sur disque) par le Kernel.

## Règles permanentes

- Lire le skill concerné **avant** de coder : `businesscore-overview` (carte du code), `businesscore-ui-ux` (tout écran ou composant), `businesscore-performance` (tout "use client", dépendance, import de données), `businesscore-kernel-bff` (tout appel de données), `esf-kernel-core-integration` (en-têtes et routes du Kernel), `esf-query-based-design` (toute fonctionnalité nouvelle).
- Server Components par défaut ; `"use client"` seulement pour les petites parties interactives.
- Jamais de secret, de jeton ou de mot de passe dans le navigateur, dans `localStorage` ou dans le dépôt. Les clés vont dans `.env.local` (non commité) ; tenir `.env.example` à jour.
- Toute règle métier (droits, publication, modération, validation) est décidée par le Kernel ; le front l'affiche.
- Couleurs uniquement via les tokens de `app/globals.css` ; pas d'`alert()` ; états chargement / vide / erreur sur chaque vue de données.
- Textes de l'interface en français.
- Ne pas implémenter une opération du registre marquée **A (arbitrage)** sans décision écrite.
- Avant chaque PR : `npm run lint` et `npm run build`, en relevant la colonne « First Load JS » des routes touchées (avant/après).

## Où sont les skills

Les mêmes skills existent dans `.agents/skills/` (Antigravity) et `.claude/skills/` (Claude Code). Modifier ceux de `.claude/skills/`, puis lancer `npm run skills:sync` pour recopier vers `.agents/skills/`.

## Documents de référence

- `docs/ESF_analyse_et_plan_refonte.md` : diagnostic et plan de refonte de BusinessCore.
- `docs/ESF_analyse_ksm-eshop.md` : analyse de KSM eShop (utile pour l'intégration au Kernel).
- `.claude/skills/esf-query-based-design/references/registre-qbd.md` : les 209 opérations ESF.
