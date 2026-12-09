---
name: esf-architecture
description: Architecture cible et stack technique imposée de la plateforme intégrée ESF (KSM eShop + SmartExpense + Fintech/BusinessCore autour du Kernel-Core YowYob). À utiliser pour toute décision d'architecture, création de microservice, choix de technologie, docker-compose, découpage des responsabilités entre applications, ou quand on se demande « quelle techno pour ce besoin ? ». Couvre Spring Boot WebFlux, Reactor, R2DBC, PostgreSQL, Redis, Elasticsearch, Kafka, Spring Security/JWT, design patterns et ACID, conformément au « Rapport Technologie 4GI ».
---

# Architecture ESF (eShop – SmartExpense – Fintech)

> **Décision d'équipe du 09/12/2026 — à appliquer en priorité sur le reste de ce document.**
> Le **Kernel-Core YowYob est le back-end des trois plateformes**. Les équipes ne développent **pas** de `eshop-service`, `smartexpense-service` ni `fintech-service` pour l'instant : chaque application est un front Next.js dont le serveur sert seulement d'intermédiaire (BFF) vers le Kernel (voir `esf-kernel-core-integration` et `businesscore-kernel-bff`).
> Les technologies imposées (WebFlux, R2DBC, PostgreSQL, Redis, Elasticsearch, Kafka, Spring Security) décrivent l'architecture **du Kernel et de l'écosystème**. Le schéma et les règles ci-dessous restent la référence pour expliquer ces choix en soutenance, et pour le jour où un besoin non couvert par le Kernel obligerait à créer un service. Dans ce cas, rédiger d'abord un ADR.
> Point à faire valider par l'encadrant : le cahier des charges (§3.1.3) présente ces technologies comme une contrainte imposée au projet ; montrer où le Kernel les utilise, ou quelle partie l'équipe implémente elle-même.

## Le système en une phrase

Trois applications clientes (**eShop**, **SmartExpense**, **Fintech**) consomment les *business services mutualisés* du **Kernel-Core** (YowYob) via des API sécurisées (JWT + HTTPS) et coopèrent de façon asynchrone par **Kafka**. Aucun service métier n'est dupliqué dans une application cliente.

```
 Navigateurs (Next.js / HTML5-CSS3-JS)
        │ HTTPS + JWT
 ┌──────▼───────────────────────────────────────────────────┐
 │ API Gateway (Spring Cloud Gateway, réactif) – CORS, JWT, │
 │ rate-limit Redis, correlationId                          │
 └──┬──────────────┬──────────────────┬──────────────┬──────┘
    │              │                  │              │
 eshop-service  smartexpense-svc  fintech-service  kernel-core (YowYob)
 (catalogue,    (dépenses,        (contenus,       identité, RBAC,
  panier,        budgets,          documents,       organisations,
  commandes,     pièces)           tableaux,        catalogues, stocks,
  E-pay)                           IA documentaire) facturation, compta
    │   ▲          │   ▲              │   ▲
    └───┴──── Kafka (bus d'événements, outbox) ──────┘
 Chaque service : PostgreSQL (source de vérité, schéma propre)
 Transverses : Redis (cache, sessions, rate-limit) · Elasticsearch (recherche)
```

## Technologies imposées et leur rôle EXACT

| Techno | Rôle | Règle d'usage |
|---|---|---|
| Java 21 + Spring Boot 3 | Socle de chaque service | Un service = un module Maven/Gradle déployable |
| Spring WebFlux + Project Reactor | Traitement non bloquant | Contrôleurs retournent `Mono<T>` / `Flux<T>` ; jamais `.block()` sur le chemin principal |
| R2DBC (+ r2dbc-postgresql) | Accès réactif à PostgreSQL | **JDBC bloquant interdit** sur le chemin principal (contrainte du cahier des charges §3.1.3) ; Flyway via JDBC autorisé uniquement au démarrage pour les migrations |
| PostgreSQL | Source de vérité, ACID | Transactions (`TransactionalOperator`/`@Transactional` réactif) pour toute écriture multi-lignes ; JSONB pour attributs semi-structurés |
| Redis (Lettuce réactif) | Cache-aside + TTL, sessions, rate-limit, blacklist de jetons, clés d'idempotence | Jamais source de vérité ; invalidation sur événement Kafka ; éviction LRU |
| Elasticsearch | Recherche textuelle/multicritère (produits eShop, articles Fintech, dépenses) | Index = projection reconstruisible depuis PostgreSQL via événements ; filtre `tenantId` obligatoire |
| Apache Kafka | Bus d'événements inter-modules | Pattern outbox, consommateurs idempotents, DLQ, clé de partition = agrégat (voir skill `esf-event-integration`) |
| Spring Security + JWT | AuthN/AuthZ | `SecurityWebFilterChain`, BCrypt/Argon2, RBAC contextuel délégué au Kernel-Core (voir skill `esf-security-multitenancy`) |
| Docker + Docker Compose | Exécution locale de tout l'écosystème | Aucune infra payante ; profils compose pour limiter la RAM (8 Go minimum) |
| Front-end | HTML5/CSS3/JS (Next.js existant pour eShop et BusinessCore) | Le front ne contient **aucune** logique métier autoritative ni secret |

Chaîne réactive attendue : `Client → WebFlux → Service → R2DBC → PostgreSQL` (et `ReactiveRedisTemplate`, `ReactiveElasticsearchClient`, `reactor-kafka`).

## Design patterns attendus (rapport, chap. 1) — où les placer

- **Facade** : `CheckoutFacade` (panier → commandes filles → réservation stock → intention de paiement).
- **Strategy** : calcul des frais/taxes, sélection du prestataire de paiement, stratégie de prévision budgétaire, fournisseur IA (Groq / modèle local / baseline déterministe).
- **State** : machines d'états commande, paiement, remboursement, dépense, publication d'article.
- **Adapter** : clients du Kernel-Core et des PSP (Mobile Money, carte) derrière des interfaces du domaine.
- **Observer** : réalisé par Kafka (producteurs/consommateurs) et `Flux` réactifs.
- **Decorator** : journalisation, mesure de latence, cache autour des ports.
- **Builder / Factory Method** : construction des événements et DTO complexes.
- **Singleton** : beans Spring (ne pas en écrire à la main).
Ne pas empiler des patterns sans problème réel (rapport §1.8).

## Structure recommandée d'un service (hexagonale légère)

```
<service>/src/main/java/cm/enspy/esf/<service>/
  api/            # @RestController WebFlux ou RouterFunction, DTO, mapping erreurs RFC 7807
  application/    # cas d'usage = une classe par opération ESF-nnn (ex. ValiderPanierUseCase)
  domain/         # entités, value objects, machines d'états, invariants (Java pur, testable)
  infrastructure/ # R2DBC repositories, Redis, ES, Kafka (outbox, consumers), adapters Kernel/PSP
  config/         # SecurityConfig, R2dbcConfig, KafkaConfig
src/main/resources/db/migration/  # Flyway V1__init.sql …
```

## Exigences non fonctionnelles à prouver

- p95 < 2 s pour 95 % des requêtes (mesure reproductible : k6/Gatling, ESF-197).
- Disponibilité ≥ 99,5 % : `/actuator/health/{liveness,readiness}` (ESF-192), retries avec backoff, timeouts explicites (`.timeout(Duration)`) sur tout appel réseau, circuit breaker Resilience4j réactif sur Kernel/PSP.
- Multi-tenant scalable, journalisation des actions critiques, OpenAPI (springdoc-openapi-webflux) publiée pour chaque service (ESF-163).
- RGPD / normes locales : minimisation des données, rétention définie (ESF-178).

## Docker Compose de référence (dev)

Services : `postgres` (une base par service), `redis`, `kafka` (KRaft, sans ZooKeeper), `elasticsearch` (single-node, `xpack.security.enabled=false` en dev, `ES_JAVA_OPTS=-Xms512m -Xmx512m`), `gateway`, `eshop-service`, `smartexpense-service`, `fintech-service`, fronts. Utiliser des `profiles` (`core`, `search`, `full`) pour que les postes à 8 Go puissent ne lancer qu'une partie.

## Ce qui reste à décider (ne pas trancher seul)

Orchestration du paiement (ESF-090), propriétaire produit/stock (ESF-040/079), définition de « Fintech » (ESF-143), source de vérité des pièces (ESF-135). Proposer un ADR (`docs/adr/NNN-titre.md`) plutôt que de coder une hypothèse.
