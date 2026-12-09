---
name: businesscore-backend
description: Conception et implémentation du back-end fintech-service de BusinessCore en Spring Boot WebFlux + R2DBC + PostgreSQL + Redis + Elasticsearch + Kafka + Spring Security/JWT, pour remplacer le localStorage et les routes API Next.js simulées. À utiliser pour créer une entité, une table, un endpoint, un cache, un index de recherche, un événement ou une migration du module Fintech (articles, workflow blogueur/modération, commentaires, épingles, historique, formations, métiers, documents, assistant Adja), et pour brancher le front Next.js sur ce back-end.
---

# fintech-service — back-end de BusinessCore

Appliquer aussi `esf-architecture`, `esf-security-multitenancy`, `esf-event-integration`, `esf-query-based-design`.

## Domaines et opérations (QBD)

| Domaine | Opérations principales | ESF |
|---|---|---|
| Contenus publiés (articles, décryptages) | Q lister/rechercher/lire publiés ; C soumettre ; C approuver/refuser (auteur ≠ approbateur) ; E `content-published` | 138, 139, 140 |
| Commentaires | C ajouter (auth) ; Q lister par article ; C masquer (modération) | CP BF-10 |
| Épingles & historique | C épingler/désépingler ; Q mes épingles ; Q mon historique (journal d'activité) | CP BF-01 |
| Référentiels pédagogiques | Q formations, établissements, métiers, cours juniors, startups | CP |
| Tableaux financiers autorisés | Q tableau selon rôle/organisation/période | 136 |
| Documents financiers | Q provenance ; E `document.available` ; Q preuves de transaction | 137, 141, 142 |
| IA | Q assistant Adja (RAG sur contenus publiés) ; Q extraction de justificatif | 157–161 |
| Administration | C suspendre un compte (via Kernel) ; Q notifications de modération | 009, 014 |

À **ne pas** implémenter sans arbitrage : mission exacte des blogueurs (ESF-134), crédit/épargne et fonctions réglementées (ESF-143/144).

## Machine d'états d'un article (pattern State)

`BROUILLON → SOUMIS → (PUBLIÉ | REFUSÉ)` ; `PUBLIÉ → ARCHIVÉ` ; `REFUSÉ → BROUILLON` (révision). Chaque transition : contrôle de rôle, `version` (concurrence optimiste), ligne d'audit, événement Kafka pour `PUBLIÉ`/`ARCHIVÉ`.

## Schéma PostgreSQL initial (Flyway `V1__init.sql`, extrait)

```sql
CREATE TABLE article (
  id uuid PRIMARY KEY, tenant_id text NOT NULL DEFAULT 'public',
  author_id text NOT NULL, category text NOT NULL, title text NOT NULL,
  summary text, body text NOT NULL, cover_url text,
  status text NOT NULL CHECK (status IN ('DRAFT','SUBMITTED','PUBLISHED','REJECTED','ARCHIVED')),
  rejection_reason text, reviewer_id text,
  version int NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz, CHECK (reviewer_id IS NULL OR reviewer_id <> author_id));
CREATE INDEX ON article (status, category, published_at DESC);
CREATE TABLE comment (id uuid PRIMARY KEY, article_id uuid NOT NULL REFERENCES article(id),
  author_id text NOT NULL, body text NOT NULL, hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE pin (user_id text, article_id uuid REFERENCES article(id), created_at timestamptz DEFAULT now(),
  PRIMARY KEY (user_id, article_id));
CREATE TABLE activity_log (id bigserial PRIMARY KEY, user_id text NOT NULL, event_type text NOT NULL,
  description text, metadata jsonb, occurred_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ON activity_log (user_id, occurred_at DESC);
-- + outbox, processed_event, audit_log (voir esf-event-integration / esf-security-multitenancy)
```
Les référentiels (formations, métiers, cours) sont chargés depuis les JSON actuels de `data/` par une migration de seed ou un `CommandLineRunner` idempotent.

## API REST (préfixe `/api/v1`, OpenAPI via springdoc)

```
GET    /public/articles?category=&q=&cursor=      Q (ES pour q, PostgreSQL sinon, cache Redis)
GET    /public/articles/{id}                      Q
GET    /public/formations | /public/metiers | /public/juniors/{niveau}
POST   /articles                  (FINTECH_AUTHOR)   C brouillon
POST   /articles/{id}/submit      (auteur)           C
POST   /articles/{id}/review      (PLATFORM_ADMIN)   C {decision, reason, version}
GET    /me/articles | /me/pins | /me/activity        Q
PUT    /me/pins/{articleId}   DELETE /me/pins/{articleId}
POST   /articles/{id}/comments                       C
POST   /assistant/chat            (streaming SSE: Flux<ServerSentEvent<String>>)
GET    /search?q=                                    Q multi-index (articles, formations, métiers)
```
Erreurs au format RFC 7807 (`ProblemDetail`) : 400 validation, 401, 403/404 (accès), 409 (version/idempotence), 503 (dépendance).

## Code WebFlux — conventions

```java
@RestController @RequestMapping("/api/v1/articles")
class ArticleCommandController {
  private final ReviewArticleUseCase review;
  @PostMapping("/{id}/review") @PreAuthorize("hasRole('PLATFORM_ADMIN')")
  Mono<ArticleDto> review(@PathVariable UUID id, @Valid @RequestBody ReviewRequest req,
                          @AuthenticationPrincipal Jwt jwt) {
    return review.execute(id, req.decision(), req.reason(), req.version(), jwt.getSubject());
  }
}
```
- Repositories `ReactiveCrudRepository` / `R2dbcEntityTemplate` ; transactions avec `@Transactional` réactif ou `TransactionalOperator`.
- Jamais `.block()`, `Thread.sleep`, JDBC, ni appel bloquant sans `Schedulers.boundedElastic()`.
- Cache : `ReactiveRedisTemplate` cache-aside (`t:public:articles:list:{category}:{cursor}`, TTL 10 min), invalidé par le consommateur `content-published`.
- Recherche : index Elasticsearch `fintech-articles` alimenté par événement ; reconstruction complète possible (job).
- Tests : `WebTestClient`, `StepVerifier`, Testcontainers (PostgreSQL, Redis, Kafka, Elasticsearch) ; nommer les tests par opération ESF.

## Branchement du front Next.js

- `lib/api/client.ts` (serveur) : `fetch(`${process.env.FINTECH_API_URL}/api/v1/...`, { next: { revalidate, tags } })` avec le cookie de session transmis ; `revalidateTag` après mutation via Server Actions.
- Supprimer progressivement : `lib/auth-context.tsx` (localStorage), `lib/article-context.tsx`, `app/api/logs`, `app/api/user/profile`, `data/utilisateurs.json`.
- L'appel IA passe par `fintech-service` (clé Groq uniquement côté serveur Java) ; la route Next `app/api/chat` devient un simple proxy ou disparaît.

## Arborescence du dépôt cible

```
busines-core/
  frontend/  (ou racine actuelle Next.js)
  services/fintech-service/   (Gradle/Maven, Java 21)
  contracts/openapi/fintech-v1.yaml   contracts/events/*.schema.json
  docker-compose.yml   docs/adr/
```
