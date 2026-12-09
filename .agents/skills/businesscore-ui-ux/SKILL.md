---
name: businesscore-ui-ux
description: Règles d'ergonomie, d'IHM et de design system pour la refonte de BusinessCore (Fintech ESF) — shell applicatif, navigation par rôle, tokens Tailwind, composants, états de chargement/vide/erreur, formulaires, accessibilité, responsive mobile, textes en français. À utiliser pour créer ou modifier tout écran, composant, page, formulaire, tableau de bord, la Sidebar/Navbar, ou l'assistant Adja, et pour relire l'IHM d'une page existante.
---

# IHM et ergonomie — BusinessCore

Exigence ESF (non fonctionnelle n°5) : interfaces **intuitives, responsives et adaptées aux mobiles**, compatibles Chrome/Firefox/Edge/Safari. Public : lycéens, étudiants, professionnels, blogueurs, administrateurs — souvent sur smartphone avec une connexion limitée.

## Problèmes constatés à corriger (ne pas les reproduire)

- Shell en `h-screen overflow-hidden` avec un `<main>` qui scrolle à l'intérieur d'un panneau flottant (`shadow-2xl`, marges) : double scroll, perte du scroll natif mobile, barre d'adresse qui ne se replie pas, restauration du scroll cassée.
- Sidebar surchargée : 8 à 11 entrées avec sous-titres, « Accueil » et « Mon Espace » ont le même sous-titre « Tableau de bord », bouton « Mode visiteur » ambigu, pas de regroupement.
- Fond qui change de couleur selon l'univers, couleurs hex codées en dur (`#2563eb`, `#1e293b`…) au lieu des tokens.
- Navbar `h-20` avec `px-20` : perd de la place utile ; rôle affiché brut (`administrateur`) ; déconnexion en un clic sans confirmation.
- Spinner plein écran à chaque arrivée sur l'espace connecté (garde côté client), `alert()` natifs.
- Bulle Adja toujours visible, masque du contenu et les boutons d'action sur mobile.

## Shell cible

- **Scroll natif du document** : `body` scrolle ; Sidebar `sticky top-0 h-dvh` sur desktop (≥ `lg`), tiroir (`dialog`/`aside` + overlay, focus piégé, fermeture `Esc`) sur mobile.
- **Barre de navigation basse sur mobile** (`< md`) : 4–5 entrées max (Accueil, Explorer, Formations, Décryptages, Mon espace) + menu « Plus ».
- Navbar compacte `h-14 md:h-16`, recherche globale (`⌘K` / `Ctrl+K`) en modale, menu avatar (Profil, Historique, Épingles, Déconnexion) au lieu d'icônes éparses.
- Largeur de lecture : `max-w-screen-xl` pour les grilles, `max-w-prose` (~70 caractères) pour les articles.
- Fil d'Ariane sur les pages de profondeur ≥ 2 (`Formations › Métier › Formation`).

## Navigation par rôle (une seule source : `lib/navigation.ts`)

| Groupe | Visiteur | Utilisateur | Blogueur | Admin |
|---|---|---|---|---|
| Découvrir : Accueil, Explorer, Décryptages, Innovation | ✓ | ✓ | ✓ | ✓ |
| Apprendre : Formations, Juniors, Carrières | ✓ | ✓ | ✓ | ✓ |
| Mon espace : Tableau de bord, Épingles, Historique, Profil | — | ✓ | ✓ | ✓ |
| Rédaction : Mes articles, Publier | — | — | ✓ | ✓ |
| Administration : Modération, Utilisateurs, Notifications | — | — | — | ✓ |

Libellés courts sans sous-titre ; regroupement par titres de section ; l'entrée active a `aria-current="page"`. Les rôles s'affichent en libellés humains (« Administrateur », « Blogueur·se », « Membre »).

## Design system

- Tokens uniquement (`app/globals.css` `@theme`) : `primary`, `secondary`, `surface`, `background`, couleurs d'univers (`--explorer`, `--formations`, `--decryptages`, `--juniors`, `--carrieres`). Interdit : hex en dur dans les composants. L'univers se signale par une **pastille/icône colorée**, pas par la couleur du fond de page.
- Typo : Inter (texte), Poppins (titres) via `next/font` ; échelle `text-sm/base/lg/xl/2xl/3xl/4xl`, interligne généreux pour la lecture.
- Espacements multiples de 4 ; rayons `rounded-lg` (contrôles) / `rounded-2xl` (cartes) ; une seule ombre légère pour les cartes.
- Composants partagés dans `components/ui/` (variantes via `clsx` + `tailwind-merge`) : `Button` (primary/secondary/ghost/danger, tailles sm/md/lg, état `loading`), `Card`, `Badge`, `Input`/`Textarea`/`Select` avec label + message d'erreur, `Modal`/`Sheet`, `Tabs`, `Skeleton`, `EmptyState`, `Toast`, `Breadcrumb`, `Pagination`, `Avatar`.

## États obligatoires pour chaque vue de données

1. **Chargement** : `loading.tsx` de segment + `Skeleton` à la forme du contenu (pas de spinner plein écran).
2. **Vide** : `EmptyState` avec explication et action (« Aucun article épinglé — Parcourir les décryptages »).
3. **Erreur** : `error.tsx` de segment avec bouton « Réessayer » ; messages en français, sans jargon technique.
4. **Succès d'action** : `Toast` non bloquant (jamais `alert()`).
5. **Action destructive** (supprimer, bannir, se déconnecter) : confirmation dans une `Modal`.

## Formulaires

react-hook-form + zod (schémas partagés avec l'API), label visible, erreur sous le champ (`aria-describedby`), validation à la perte de focus puis à la saisie, bouton désactivé + état `loading` pendant l'envoi, `autocomplete` correct (`email`, `current-password`, `new-password`), afficher/masquer le mot de passe.

## Accessibilité (WCAG 2.1 AA)

Contraste ≥ 4.5:1 (attention aux `text-slate-400` sur blanc et aux textes `text-[10px]`) ; taille de texte minimale 12 px ; cibles tactiles ≥ 44×44 px ; focus visible (`focus-visible:ring-2 ring-primary`) ; navigation clavier complète ; `alt` pertinent ; `lang="fr"` ; `prefers-reduced-motion` respecté ; icônes seules avec `aria-label`.

## Assistant Adja

Bouton flottant positionné au-dessus de la barre basse mobile, masqué sur les pages de formulaire et d'édition ; panneau en `Sheet` plein écran sur mobile ; réponses en streaming ; sources citées ; message clair si le service IA est indisponible (le reste de la page fonctionne).

## Checklist de relecture d'un écran

- [ ] Utilisable à 360 px de large, sans scroll horizontal.
- [ ] Une action principale évidente par écran.
- [ ] États chargement / vide / erreur présents.
- [ ] Aucune couleur hex en dur, aucun `alert()`.
- [ ] Navigable au clavier, focus visible, contrastes OK.
- [ ] Textes en français, cohérents avec le vocabulaire ESF (organisation, boutique, dépense, blogueur).
