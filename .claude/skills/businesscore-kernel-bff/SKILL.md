---
name: businesscore-kernel-bff
description: Branchement de BusinessCore (Fintech ESF) sur le Kernel-Core YowYob, qui est LE back-end des trois plateformes — aucun back-end propre n'est développé. Le serveur Next.js sert seulement d'intermédiaire (BFF) sécurisé. À utiliser pour remplacer le localStorage, les JSON simulés et les routes /api actuelles par des appels au Kernel : authentification et MFA, profil, articles/décryptages (education/blogs), formations (education/courses), épingles (favorites), commentaires et likes (ratings), candidature blogueur (editor-applications), modération admin, fichiers et couvertures, assistant Adja.
---

# BusinessCore ↔ Kernel-Core (BFF Next.js)

**Décision d'équipe (09/12/2026)** : le Kernel-Core est le back-end des trois plateformes ESF. BusinessCore ne développe **ni base de données, ni service Java**. Le serveur Next.js (Server Components, Server Actions, Route Handlers) est un *Backend-For-Frontend* mince :
- il garde le jeton du Kernel dans un cookie `HttpOnly` et l'ajoute aux appels ;
- il normalise les réponses du Kernel ;
- il **n'a aucune règle métier autoritative** : c'est le Kernel qui autorise, valide et persiste.

Voir aussi `esf-kernel-core-integration` (en-têtes, pièges) et le contrat `core-openapi.json` (dépôt `ksm-eshop`).

## Correspondance fonctionnelle

| BusinessCore aujourd'hui | Kernel-Core | Remarques |
|---|---|---|
| `lib/auth-context.tsx` (localStorage, `btoa`) | `POST /api/auth/login` → `nextStep: CONFIRM_MFA` → `POST /api/auth/login/mfa/confirm` ; `POST /api/auth/refresh`, `/logout`, `/register` ou `/sign-up`, `/forgot-password`, `/reset-password`, `/change-password` | Jeton en cookie `HttpOnly; Secure; SameSite=Lax` ; refresh côté serveur |
| `currentUser`, page Profil | `GET /api/users/me`, `GET /api/users/profile`, `PUT /api/users/me/avatar`, `GET /api/auth/me/memberships`, `POST /api/auth/select-context` | Le contexte d'organisation actif vient du Kernel (ESF-010/011) |
| Rôle `blogueur` + page « devenir blogueur » | `POST /api/v1/education/editor-applications`, `GET .../editor-applications/me`, admin : `GET ...?status=` + `PATCH .../{id}/status` | Le rôle est attribué par le Kernel (BF-02), jamais par le front |
| `article-context` : articles, décryptages, publier | `GET /api/v1/education/blogs/published` (public), `GET/POST /api/v1/education/blogs`, `GET/PUT .../blogs/{id}`, `PATCH .../{id}/submit`, `/publish`, `/reject`, `/archive`, `POST .../{id}/cover`, `GET .../{idblogs}/categories`, `/tags`, `GET .../blogs/count-by-author/{id}`, `GET /api/v1/education/feed/blogs` | Machine d'états brouillon → soumis → publié/rejeté (ESF-139/140) gérée par le Kernel |
| Catégories de décryptage (crypto, néobanques…) | `GET/POST /api/v1/education/categories`, `/tags` | Créer une fois les 5 catégories côté Kernel |
| Modération admin + notifications | `PATCH blogs/{id}/publish` / `reject` ; `GET /api/notifications/...` ; `GET /api/audit-logs` | Plus de notifications en localStorage |
| Commentaires | `GET /api/v1/ratings/comments/by-entityId`, `POST /api/v1/ratings/comments`, réponses `/comment_replies`, `DELETE /comments/{id}` | `entityId` = id du blog |
| Likes, contenus populaires | `POST /api/v1/ratings/like-or-dislike`, `hasLiked`, `totalLikes`, `most-liked`, `most-commented` | Utile pour la page d'accueil |
| Épingles (`usePinnedArticles`) | `POST /api/v1/education/favorites/toggle`, `GET .../favorites/{userId}`, `GET .../favorites/count/{entity_id}` | |
| Abonnement à un auteur | `POST/DELETE /api/v1/education/follows/{followedId}`, `/abonnements` | Fonction nouvelle, optionnelle |
| Formations / cours en ligne | `GET/POST /api/v1/education/courses`, `.../{courseId}/units`, `POST .../{id}/enroll`, `GET .../{id}/progress`, `POST .../units/{unitId}/complete` | Les **fiches établissements/métiers** (JSON `data/`) restent du contenu statique tant qu'aucun module Kernel ne les porte |
| Fichiers, images, couvertures | `POST /api/files`, `GET /api/files/{fileId}/content`, `/api/media-assets` | Plus d'images en base64 |
| Historique d'activité (`/api/logs` → `data/logs.json`) | **Pas d'équivalent utilisateur direct.** `GET /api/audit-logs/entity/{entityId}` existe côté admin | À arbitrer : soit l'historique se reconstruit depuis favoris, commentaires et inscriptions, soit on demande l'ajout à YowYob. En attendant, retirer l'écriture dans un fichier |
| Assistant Adja (`/api/chat`, Groq) | Aucun module IA au Kernel | Reste un Route Handler Next.js **serveur** (clé Groq en variable d'environnement, client créé à l'appel). Ce n'est pas un back-end métier ; voir `esf-ai-transverse` |

Toujours vérifier dans `core-openapi.json` le schéma exact (paramètres, pagination, corps) avant de coder un appel.

## Architecture du code (à créer)

```
lib/kernel/
  config.ts        # lit KERNEL_BASE_URL, KERNEL_CLIENT_ID, KERNEL_API_KEY, KERNEL_TENANT_ID — import "server-only"
  client.ts        # kernelFetch<T>(path, {token?, orgId?, method, body, next}) : en-têtes, timeout, 2 retries sur 503/429, normalisation data/content/data.data, erreurs typées
  session.ts       # getSession() lit le cookie, décode les claims (affichage seulement), refresh si expiré ; setSession / clearSession
  auth.ts          # login, confirmMfa, register, logout, forgotPassword
  blogs.ts         # listPublished, getBlog, createDraft, updateDraft, submit, publish, reject, uploadCover
  courses.ts, favorites.ts, comments.ts, editorApplications.ts, users.ts
  types.ts         # types du Kernel + mappers vers les types d'affichage (types/index.ts)
app/actions/       # Server Actions ("use server") : login, publier, épingler, commenter… → revalidateTag
middleware.ts      # redirige /dashboard/** si pas de cookie de session ; /dashboard/admin/** si pas le rôle (contrôle d'ergonomie ; l'autorisation réelle reste au Kernel)
```

Règles :
1. Tout module `lib/kernel/*` commence par `import "server-only"` : ni la clé API ni le jeton ne peuvent finir dans le bundle client.
2. **Jeton utilisateur pour les actions de l'utilisateur.** Pas de « compte système » qui agit à sa place (erreur constatée dans ksm-eshop). Lectures publiques (blogs publiés, catégories) : en-têtes client sans jeton si le Kernel l'accepte ; sinon un compte technique en **lecture seule**.
3. Lectures publiques avec cache Next : `fetch(url, { next: { revalidate: 300, tags: ["blogs"] } })` ; après une mutation : `revalidateTag("blogs")`. Données personnelles : `cache: "no-store"`.
4. Le tenant/organisation actif vient de la session (claims ou `select-context`), jamais d'un paramètre d'URL ou d'un champ de formulaire.
5. Erreurs du Kernel traduites en messages français (401 → reconnexion, 403 → « Vous n'avez pas les droits », 409 → « Ce contenu a été modifié entre-temps », 5xx/timeout → bandeau « Service momentanément indisponible » + bouton réessayer). Une indisponibilité du Kernel ne doit jamais faire planter le rendu des pages publiques statiques.
6. Pas de nouvelle donnée en `localStorage` à part des préférences d'interface (thème, bannière vue).

## Variables d'environnement (`.env.local`, jamais commité ; fournir `.env.example`)

```
KERNEL_BASE_URL=https://kernel-core.yowyob.com
KERNEL_CLIENT_ID=
KERNEL_API_KEY=
KERNEL_TENANT_ID=
GROQ_API_KEY=
SESSION_COOKIE_NAME=bc_session
```

## Migration progressive (une PR par étape, l'app reste utilisable)

1. `lib/kernel/client.ts` + `config.ts` + `.env.example` ; lecture publique des blogs publiés derrière une variable `NEXT_PUBLIC_USE_KERNEL` (repli sur les JSON si absente).
2. Authentification Kernel (login + MFA + refresh + logout) et `middleware.ts` ; suppression de `lib/auth-context.tsx` et de `data/utilisateurs.json`.
3. Espace blogueur : candidature, brouillon, couverture, soumission ; espace admin : file de modération.
4. Commentaires, likes, épingles.
5. Formations en ligne (si les cours sont saisis dans le Kernel).
6. Suppression de `lib/article-context.tsx`, `app/api/logs`, `app/api/user/profile`, `data/logs.json`, `app/data/`.

## Tests

- Mock du Kernel avec **MSW** (Mock Service Worker) pour les tests de composants et de Server Actions, en suivant le schéma de `core-openapi.json`.
- Scénarios de recette : connexion valide/invalide/MFA/session expirée (BF-01) ; un utilisateur simple ne peut pas publier ni modérer (le Kernel renvoie 403 et l'IHM l'affiche proprement) ; un blogueur ne voit pas les brouillons d'un autre ; un contenu rejeté ne s'affiche pas publiquement ; le Kernel est indisponible → pages publiques en cache, message clair dans l'espace connecté.
