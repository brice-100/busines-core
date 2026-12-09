# ESF — Analyse de KSM eShop

*Analyse du dépôt public `naomilucresse/ksm-eshop` (branche `main`, commit `260f1a1`), réalisée le 09/12/2026 avec la même grille que BusinessCore : technologies imposées, sécurité, performance, IHM et couverture du registre QBD.*

## 1. Ce que fait l'application

Plateforme e-commerce multi-boutiques connectée au **Kernel-Core YowYob** (`kernel-core.yowyob.com`, contrat OpenAPI « IWM Backend API » de 1 378 routes inclus dans `core-openapi.json`).

| Espace | Écrans |
|---|---|
| Vitrine publique | accueil, `/[tenantId]` (boutique), produits, fiche produit, pages marketing et légales (about, pricing, docs, terms…) |
| Client | inscription, connexion avec MFA par e-mail, panier, checkout, succès/annulation, commandes, compte, **portefeuille** |
| Marchand `/admin/[tenantId]` | tableau de bord, produits et variantes, stock/inventaire (sessions, transferts, transformations), commandes, clients (dédoublonnage), paramètres, abonnement |
| Super-admin | organisations, suspension, statistiques globales |
| Paiement | portefeuille Kernel (wallet → wallet), **Mobile Money via checkout-session du Kernel**, Stripe Yowyob avec repli sur une page Stripe **simulée** |

C'est l'application la plus avancée des trois : elle utilise déjà les vrais services mutualisés du Kernel (tiers commerciaux, commandes de vente, agences, stock, portefeuilles, paiement). C'est exactement ce que demande le cahier des charges (« aucun service métier dupliqué »).

## 2. Stack actuelle et écart avec les technologies imposées

| Élément | Actuel | Exigé (rapport 4GI) | Écart |
|---|---|---|---|
| Front | Next.js **16.2.6**, React 19.2, Tailwind 4, next-intl (fr/en), Zustand, SWR | Libre | OK |
| Back-end | Routes API Next.js (52 fichiers de route) qui appellent le Kernel | Spring Boot WebFlux + Reactor + R2DBC | **Pas de back-end Java** |
| Persistance locale | Fichiers JSON `.data/*.json` (commandes, clients, paniers, utilisateurs) | PostgreSQL ACID | Écritures non atomiques, perdues au déploiement |
| Cache | Aucun (`cache: 'no-store'` partout) | Redis | Manquant |
| Recherche produits | Filtre côté client | Elasticsearch | Manquant |
| Événements vers SmartExpense | **Aucun** (pas de Kafka, pas d'appel SmartExpense) | Kafka | **BF-07 / BF-12 non couverts** |
| Sécurité | Jetons Kernel en cookie, mais routes API sans contrôle | Spring Security + JWT | Voir §3 |
| README | annonce « Vanilla CSS » et « SQLite » | — | Obsolète : c'est Tailwind, et `database/` est vide |

## 3. Sécurité — problèmes à traiter en priorité

### 3.1 Secrets et données personnelles publiés (urgent)
Le dépôt est **public**. Il contient :
- des **jetons JWT** du Kernel (`login.json`, `curl_out.txt`, `curl_out2.txt`, `curl_out3.txt`) ;
- des **mots de passe et une clé API en dur** dans des scripts de test (`get-agencies.js`, `test-login-no-tenant.js`) ;
- les **e-mails et numéros de téléphone de 218 utilisateurs du Kernel** (`all_users.json`), plus des données clients et commandes (`.data/`).

À faire immédiatement : **changer les mots de passe et la clé API concernés** et invalider les jetons, côté YowYob. Supprimer ces fichiers et **purger l'historique git** (avec `git filter-repo`, car une simple suppression laisse les fichiers dans l'historique). Ajouter `.data/`, `*.json` de dump et `curl_out*` au `.gitignore`. C'est aussi un problème RGPD (exigence de conformité du cahier des charges ; arbitrage ESF-183).

### 3.2 Routes API sans contrôle d'accès
Le `proxy.ts` (middleware) exclut `/api` et ne gère que la langue. **29 routes ne lisent aucun cookie de session.** Beaucoup appellent le Kernel avec le **compte système** du serveur :
- `POST /api/orders/{id}/confirm` et `/cancel` : n'importe qui peut confirmer ou annuler n'importe quelle commande (contraire à ESF-062/064/089) ;
- `POST /api/admin/organizations/{id}/suspend` : n'importe qui peut suspendre une boutique (ESF-024) ;
- `/api/stock/*`, `/api/inventory/*`, `/api/products/*` en écriture, `/api/test-users`, `/api/test-services`, `/api/auth/test`.

### 3.3 Paiement : l'état « payé » ne vient pas d'une source autoritative
- **Webhook `/api/webhooks/payment` non authentifié** (pas de signature) : un simple `POST` marque des commandes « paid ». La page `/mock-stripe-checkout` le fait d'ailleurs elle-même depuis le navigateur. Cela viole ESF-083 et l'invariant « Paiement ».
- **Solde du portefeuille falsifiable** : `/api/payments/my-wallet/credit` « crédite » le compte en écrivant un cookie `wallet_override` (non `HttpOnly`). Le checkout relit ce cookie pour vérifier le solde. Un client peut donc s'attribuer le solde de son choix.
- **Prix venant du navigateur** : pour la commande et le paiement par portefeuille, le total est calculé avec `item.price` envoyé par le client. Seul le chemin Mobile Money laisse le Kernel recalculer (bonne pratique déjà présente : il faut l'étendre partout, ESF-054).
- **Panier multi-boutiques payé par portefeuille** : tout le montant est viré au portefeuille de la *première* boutique (`mainTenantId`). Le code refuse explicitement ce cas pour Mobile Money (« ce serait un détournement ») mais pas pour le portefeuille.
- Pas de clé d'idempotence sur la création de commande (numéro aléatoire) ; si le Kernel refuse la commande, elle est enregistrée en local et le paiement continue quand même (ESF-059, ESF-080).

### 3.4 Isolation multi-tenant
Le `tenantId` vient de l'URL ou du corps de la requête, jamais du jeton (contraire à la règle n°1 du skill `esf-security-multitenancy`). Les commandes locales sont filtrées par un paramètre `organizationId` choisi par l'appelant. Le dédoublonnage des clients charge **1 000 tiers** d'une organisation pour comparer côté Node.

## 4. Performance

- **Toutes les pages sont dynamiques** (`ƒ` dans le build), même `terms`, `privacy` et `pricing` : le layout racine appelle `getLocale()` (lecture de cookie), ce qui empêche le rendu statique.
- **37 des 56 composants sont `"use client"`**. La vitrine `/[tenantId]` charge l'organisation puis les produits **après** l'affichage, dans un `useEffect` en cascade : écran vide puis spinner, et pas de référencement (SEO) des boutiques.
- **11 appels `size=1000`/`500`** : le tableau de bord marchand télécharge 1 000 produits, 1 000 clients et 1 000 commandes pour calculer des statistiques. `customer-me`, `orders` et `checkout` rechargent 1 000 tiers **à chaque requête** alors que le Kernel expose `GET /api/third-parties/search`.
- Checkout : interrogation de `127.0.0.1:4040` (Ngrok) à chaque paiement, appels Kernel séquentiels par boutique, jeton redemandé plusieurs fois.
- Images produits stockées en **data-URI base64** dans une chaîne séparée par des virgules : réponses JSON très lourdes, pas de `next/image` (9 balises `<img>`).
- Aucun cache (`no-store` systématique) : chaque visite de boutique refait tous les appels au Kernel.
- Fichiers énormes : `admin/[tenantId]/products/page.tsx` (992 lignes), `inventory/page.tsx` (896), `useInventoryStore.ts` (676).

## 5. IHM / ergonomie

- Métadonnées par défaut : le titre de **toutes** les pages est « Create Next App ».
- Bon point : internationalisation fr/en déjà en place, bannière cookies, logique d'erreur explicite sur Mobile Money.
- 11 `alert()`, 19 couleurs hex en dur, plusieurs modales maison (profil, historique de commandes, comptes bancaires) au lieu de pages adressables.
- Écrans d'administration très longs et monolithiques (inventaire, produits) : il faudrait les découper en onglets ou sous-pages.
- Paiement : 3 chemins (portefeuille, Mobile Money, carte) dont un simulé non étiqueté pour le client (ESF-091 exige une démonstration « étiquetée sans ambiguïté »).
- Racine du dépôt encombrée par ~50 scripts de débogage (`test-*.js`, `generate_*`, `curl_out*`).

## 6. Couverture du registre QBD

| Domaine du registre | État dans eShop |
|---|---|
| 03 Organisations & boutiques (ESF-020..028) | Partiel : création via Kernel, suspension **locale** et non protégée |
| 04 Catalogue (029..040) | Bon : produits, variantes, catégories via Kernel ; pas de recherche indexée (036) |
| 06 Panier multi-boutiques (049..058) | Panier en `localStorage` (Zustand) + `.data/carts.json` ; ventilation par boutique faite au checkout |
| 07 Commandes (059..071) | Une commande Kernel par boutique (bien) ; pas de commande parent, pas d'idempotence, confirm/cancel non protégés |
| 08 Stock (072..079) | Avancé : soldes, mouvements, transferts, inventaires via Kernel ; pas de réservation au panier (073) |
| 09 Paiement (080..091) | Mobile Money Kernel correct ; webhook non vérifié, portefeuille falsifiable, Stripe simulé |
| 10 Remboursement (092..100) | Absent |
| 11 Dépense SmartExpense (101..113) | **Absent : aucun événement ni appel vers SmartExpense** |
| 13 Documents (126..135) | Route `bon-commande` (locale) ; pas de facture attachée ni de transmission à SmartExpense |
| 15 IA eShop (145..150) | **Absente** |
| 18 Contrats & événements (163..174) | Pas d'outbox, pas de Kafka, pas de correlationId |
| 19 Multi-tenant (175..183) | Tenant pris dans l'URL/le corps ; routes non protégées |

## 7. Plan proposé pour eShop

| Phase | Contenu | Résultat vérifiable |
|---|---|---|
| **0. Urgence sécurité** | Changer les secrets exposés, purger l'historique, `.gitignore` | Plus aucun secret ni donnée personnelle dans le dépôt |
| **1. Verrouillage** | Garde d'authentification commune à toutes les routes API (rôle + organisation lus dans le jeton), suppression des routes `test-*`, webhook vérifié par signature (ou mieux : laisser le Kernel recevoir le callback via `/api/payments/orders/callbacks/{provider}` et interroger son statut), suppression de `wallet_override`, prix recalculés côté serveur | Tests d'accès croisé A/B, rejeu de webhook refusé |
| **2. Performance & IHM** | Pages légales/marketing statiques, vitrine boutique en Server Component, `third-parties/search` au lieu de `size=1000`, images en URL + `next/image`, métadonnées, découpage des écrans admin | Build avec pages `○`, Lighthouse avant/après |
| **3. Back-end `eshop-service`** | Spring WebFlux + R2DBC + PostgreSQL pour ce que le Kernel ne fait pas (commande parent multi-boutiques, idempotence, outbox), Redis (cache catalogue, clés d'idempotence), Elasticsearch (recherche produits) | OpenAPI, Testcontainers |
| **4. Intégration ESF** | Événements `esf.order.confirmed.v1`, `esf.payment.confirmed.v1`, `esf.order.cancelled.v1` vers SmartExpense, factures transmises en `document.available` | Démonstrateur vertical boutique → … → budget |
| **5. IA** | Un cas : « produits semblables » avec baseline catégorie + popularité, mesuré en Precision@k (ESF-146/149) | Tableau baseline vs modèle |

## 8. Ce qu'eShop apporte aux deux autres applications

- **Le client Kernel** (`src/lib/api-client.ts`, `kernel-auth.ts`) : en-têtes `X-Client-Id`/`X-Api-Key`/`X-Tenant-Id`/`X-Organization-Id`, connexion avec MFA, retries. Il est à réutiliser (et à porter en Java pour les services WebFlux) plutôt qu'à réécrire. Voir le skill `esf-kernel-core-integration`.
- **Le Kernel couvre déjà la comptabilité, la trésorerie, les factures fournisseurs et les journaux d'audit** (routes `accounting`, `treasury`, `facture-fournisseurs`, `audit-logs`). SmartExpense devrait s'appuyer dessus avant de créer ses propres tables, conformément à la règle « aucun service métier dupliqué ».
