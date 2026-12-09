---
name: esf-kernel-core-integration
description: Comment appeler le Kernel-Core YowYob (« IWM Backend API ») depuis eShop, SmartExpense, Fintech/BusinessCore ou un service Spring WebFlux — authentification (X-Client-Id, X-Api-Key, X-Tenant-Id, X-Organization-Id, Bearer JWT, MFA), routes utiles (tiers, commandes de vente, agences, stock, portefeuilles, paiements, comptabilité, audit), pièges connus. À utiliser avant d'écrire un appel au Kernel, de dupliquer une fonctionnalité métier, ou pour savoir si le Kernel fait déjà quelque chose.
---

# Intégration au Kernel-Core (YowYob)

Règle ESF : **les business services mutualisés sont au Kernel-Core ; aucune application ne les duplique**. Avant de créer une table « commande », « client », « stock », « facture » ou « écriture comptable », vérifier la route Kernel correspondante.

Contrat de référence : `core-openapi.json` du dépôt `ksm-eshop` (« IWM Backend API » 0.1.0-SNAPSHOT, 1 378 routes). Implémentation TypeScript qui fonctionne : `ksm-eshop/src/lib/api-client.ts` et `kernel-auth.ts`.

## Authentification

| En-tête | Rôle |
|---|---|
| `X-Client-Id` | Identifiant de l'application cliente (serveur à serveur) |
| `X-Api-Key` | Secret de l'application cliente : **variable d'environnement serveur uniquement** |
| `X-Tenant-Id` | Tenant d'authentification (global pour le login) |
| `X-Organization-Id` | Organisation (boutique / entreprise) ciblée par l'opération |
| `Authorization: Bearer <JWT>` | Jeton retourné par `POST /api/auth/login` |

Connexion : `POST /api/auth/login {principal, password}` → soit `accessToken` (+ `expiresIn`), soit `nextStep: CONFIRM_MFA` + `mfaToken` → `POST /api/auth/login/mfa/confirm {mfaToken, code}`.

**Deux types de jetons, à ne pas confondre :**
- *jeton utilisateur* (client, marchand) : à utiliser pour toute action faite **au nom d'un utilisateur** ; le Kernel applique alors ses propres droits (RBAC centralisé, BF-02) ;
- *jeton système* (compte technique du service) : uniquement pour les tâches techniques (jobs de réconciliation, synchronisation). Ne **jamais** l'utiliser pour exécuter une action demandée par un utilisateur sans avoir vérifié ses droits avant. C'est l'erreur principale de la version actuelle d'eShop.

Renouveler le jeton système avant expiration (marge de 60 s) avec un verrou contre les connexions parallèles. En WebFlux : `Mono<String> token = cachedToken.cache(ttl)` ou `Mono.defer(...).cacheInvalidateIf(...)`.

## Routes utiles par domaine ESF

| Domaine | Routes Kernel |
|---|---|
| Identité | `POST /api/auth/login`, `/api/auth/login/mfa/confirm`, `/api/users`, `/api/actors` |
| Organisations / boutiques | `/api/organizations`, `/api/organizations/{organizationId}/agencies` (agence = point de vente/entrepôt) |
| Tiers (clients, fournisseurs) | `GET/POST /api/third-parties`, **`GET /api/third-parties/search`** (au lieu de charger 1 000 tiers), `/api/third-parties/{id}/addresses`, `/contacts` |
| Commandes de vente | `GET/POST /api/sales/orders`, `POST /api/sales/orders/{orderId}/confirm`, `/cancel`, `PATCH /api/sales/orders/{orderId}` |
| Stock | `/api/warehouses`, `/api/inventory`, mouvements et soldes (voir `ksm-eshop/src/app/api/stock/*`) |
| Paiement | `/api/payments/wallets` (création, `owner/{ownerId}`, `{walletId}/pay`, `/recharge`, `/can-operate`, `/transactions`), `/api/payments/orders` (+ `/{id}/refresh`, **`/callbacks/{provider}`**), checkout-sessions Mobile Money (voir `ksm-eshop/src/lib/checkout-session.ts`) |
| Documents commerciaux | `/api/bon-commande`, `/api/bons-livraison`, `/api/factures-proforma`, `/api/facture-fournisseurs`, `/api/bons-achat`, `/api/document-governance` |
| Comptabilité / trésorerie (SmartExpense) | `/api/accounting*`, `/api/accounting-service/*`, `/api/treasury/*`, `/api/banking/*`, `/api/statement-lines` |
| Audit / notifications | `/api/audit-logs`, `/api/notifications/*`, `/api/observability/outbox/events` |

Toujours vérifier la méthode et le schéma exacts dans `core-openapi.json` : la route `/api/products` historique a disparu, le stock vit désormais dans le grand-livre.

## Pièges connus (constatés dans eShop)

- Le Kernel peut répondre `503`/`429` ou `ORGANIZATION_SERVICE_QUOTA_UNAVAILABLE` : prévoir un retry avec backoff (3 essais) et un **timeout explicite**.
- Formes de réponse variables : `data`, `data.content`, `data.data` (pagination Spring) → normaliser dans un adaptateur unique (pattern **Adapter**), pas dans chaque écran.
- Paiement : laisser le Kernel **recalculer le montant à partir des lignes** (comme le chemin Mobile Money d'eShop) ; ne jamais lui envoyer un total venant du navigateur. Le statut « payé » se lit chez le Kernel (`GET /api/payments/orders/{id}`, `/refresh`), pas depuis une page de succès ni depuis un webhook non signé.
- Utiliser une **référence de commande stable comme clé d'idempotence** : un second clic doit rouvrir le même paiement.
- Un achat Kernel désigne **un seul vendeur** : un panier multi-boutiques donne un paiement par boutique (ou une orchestration validée par l'arbitrage ESF-090).

## Côté Spring WebFlux

```java
@Component
class KernelClient {
  private final WebClient web; // baseUrl = ${kernel.base-url}, en-têtes X-Client-Id / X-Api-Key par défaut
  Mono<SalesOrder> confirmOrder(String orgId, UUID orderId, String userJwt) {
    return web.post().uri("/api/sales/orders/{id}/confirm", orderId)
        .header("X-Organization-Id", orgId)
        .headers(h -> h.setBearerAuth(userJwt))
        .retrieve().bodyToMono(KernelEnvelope.class).map(KernelEnvelope::salesOrder)
        .timeout(Duration.ofSeconds(5))
        .retryWhen(Retry.backoff(3, Duration.ofMillis(500)).filter(KernelClient::isRetryable));
  }
}
```
Encapsuler derrière un port du domaine (`SalesOrderGateway`) pour pouvoir tester avec un faux Kernel (WireMock) et passer en mode dégradé si le Kernel est indisponible (exigence de validation du registre, section 7).
