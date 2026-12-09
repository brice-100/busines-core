---
name: esf-event-integration
description: Intégration inter-applications ESF par Kafka et API (BF-12) — contrats d'événements versionnés, pattern outbox, consommateurs idempotents, correlationId, DLQ, flux eShop → paiement → SmartExpense et Fintech → SmartExpense. À utiliser dès qu'on publie/consomme un événement, qu'on relie deux applications (eShop, SmartExpense, Fintech, Kernel-Core), qu'on gère un paiement confirmé, une dépense créée, un document disponible, ou qu'on teste rejeu/doublons/pannes.
---

# Intégration et événements ESF

## Principes

- Synchrone (REST/JWT via gateway) pour **lire** et **demander** ; asynchrone (Kafka) pour **propager un fait confirmé**.
- Un événement est **immuable, horodaté, versionné**, publié **après commit** grâce à l'**outbox** (jamais `kafkaTemplate.send` dans la même méthode qu'un `save` sans outbox).
- Livraison *au moins une fois* tolérée → **chaque consommateur est idempotent** (ESF-168).
- Aucune donnée sensible inutile dans un événement (pas de numéro de carte, pas de document brut : un `documentId`).

## Nommage des topics

`esf.<domaine>.<evenement>.v<N>` — ex. `esf.order.confirmed.v1`, `esf.order.cancelled.v1`, `esf.payment.confirmed.v1`, `esf.payment.failed.v1`, `esf.refund.confirmed.v1`, `esf.expense.created.v1`, `esf.budget.threshold-reached.v1`, `esf.document.available.v1`, `esf.identity.account-revoked.v1`, `esf.stock.changed.v1`, `esf.fintech.content-published.v1`.
Clé de partition = identifiant de l'agrégat (`orderId`, `paymentId`, `expenseId`) pour garantir l'ordre par agrégat. DLQ : `<topic>.dlq`.

## Enveloppe commune (JSON)

```json
{
  "eventId": "uuid-v7",
  "eventType": "PaymentConfirmed",
  "schemaVersion": 1,
  "occurredAt": "2026-12-09T10:15:30Z",
  "producer": "eshop-service",
  "tenantId": "org_123",
  "correlationId": "uuid du parcours (panier → paiement → dépense)",
  "causationId": "eventId ou requestId déclencheur",
  "aggregateId": "pay_456",
  "aggregateVersion": 3,
  "payload": { "paymentId": "pay_456", "orderId": "ord_789", "amount": "15000.00", "currency": "XAF" }
}
```
Montants en **chaîne décimale** (ou entier en unité mineure), jamais en `double`. Devise ISO 4217 (XAF par défaut).

## Outbox (producteur, R2DBC)

Dans **la même transaction** que la modification métier : `INSERT INTO outbox(event_id, topic, key, payload, created_at, published_at NULL)`. Un relais (`J`, ESF-169) lit les lignes non publiées (`FOR UPDATE SKIP LOCKED`), publie via `reactor-kafka`, marque `published_at`. Retry avec backoff exponentiel.

## Consommateur idempotent (ESF-168)

```sql
CREATE TABLE processed_event (consumer_name text, event_id uuid, processed_at timestamptz DEFAULT now(),
  PRIMARY KEY (consumer_name, event_id));
```
Dans une transaction : `INSERT ... ON CONFLICT DO NOTHING` → si 0 ligne insérée, ignorer (déjà traité) ; sinon appliquer l'effet métier. Ajouter aussi une contrainte d'unicité métier (ex. `UNIQUE(tenant_id, source_type, source_id)` sur `expense`) comme seconde barrière. Échec répété → DLQ + rejeu contrôlé et journalisé (ESF-170).

## Flux de référence (Exemple B du registre)

1. eShop `C` ESF-080 crée l'intention de paiement (`orderId`, montant, devise, `idempotencyKey`).
2. PSP → callback signé `E` ESF-083 (rejeter si signature invalide).
3. `C` ESF-089 confirme la commande **seulement si statut, référence et montant concordent**.
4. `E` ESF-084 publie `esf.payment.confirmed.v1` ; ESF-069 `esf.order.confirmed.v1`.
5. SmartExpense consomme (ESF-107/108) → crée/règle la dépense sans doublon ; annulation (ESF-109) → écriture de **compensation**, jamais suppression.
6. `J` ESF-086 réconcilie les paiements en attente auprès du PSP (jamais d'après le navigateur).
7. Fintech publie `esf.document.available.v1` (ESF-142) → SmartExpense importe le justificatif (ESF-127) avec provenance + hash.

## Traçabilité

Propager `X-Correlation-Id` (HTTP) ↔ `correlationId` (Kafka) ↔ MDC des logs (Reactor `contextWrite`). ESF-171 : reconstituer `eShop → paiement → dépense` à partir d'un seul correlationId.

## Tests obligatoires

- Double livraison du même `eventId` → une seule dépense (ESF-196).
- Panne entre paiement et dépense → la dépense apparaît après reprise (outbox + relais) (ESF-195).
- Callback PSP dupliqué / tardif après expiration → pas de double débit (ESF-087).
- Tests de contrat consommateur en CI (ESF-173) — schémas JSON versionnés dans `contracts/events/`.
- Testcontainers (Kafka + PostgreSQL) pour les tests d'intégration.
