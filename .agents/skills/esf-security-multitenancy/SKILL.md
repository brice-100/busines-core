---
name: esf-security-multitenancy
description: Sécurité, authentification JWT, RBAC contextuel centralisé au Kernel-Core et isolation multi-tenant de la plateforme ESF (BF-01, BF-02, ESF-001..019, ESF-175..183). À utiliser pour tout login/session, rôle, permission, filtre de sécurité Spring Security WebFlux, contrôle d'accès à une ressource, requête SQL multi-tenant, audit, ou test d'accès croisé entre organisations. Couvre aussi les acteurs ESF (Visiteur, Client, Organisation, Blogueur, Admin boutique, Admin plateforme, Équipe technique).
---

# Sécurité et multi-tenant ESF

## Acteurs (cahier des charges, table 1)

| Acteur | Portée | Exemple de rôle technique |
|---|---|---|
| Visiteur (non authentifié) | Catalogues publics, contenus Fintech publiés | aucun jeton |
| Client | Multi-boutiques | `CUSTOMER` |
| Organisation | Son périmètre | `ORG_OWNER`, `ORG_MEMBER`, `ORG_FINANCE` |
| Blogueur | Fintech | `FINTECH_AUTHOR` |
| Administrateur de boutique | Sa boutique | `SHOP_ADMIN@boutiqueId` |
| Administrateur plateforme | Global | `PLATFORM_ADMIN` |
| Équipe technique | Global (support) | `TECH_SUPPORT` (lecture des journaux, pas des données métier privées) |

Un utilisateur peut appartenir à plusieurs organisations → **sélecteur de contexte** (ESF-011) qui produit un contexte signé, revérifié côté serveur. Attribution/révocation des rôles **uniquement par le Kernel-Core** (ESF-013/014). La hiérarchie globale/locale est un arbitrage (ESF-019) : ne pas l'inventer.

## JWT

- Émis par le service d'identité (Kernel-Core ou `auth-service` adaptateur). Signature asymétrique (RS256/ES256), clé publique exposée en JWKS ; les services sont *resource servers* (`spring-boot-starter-oauth2-resource-server`, `ReactiveJwtDecoder`).
- Claims : `sub` (userId), `org` (organisation active), `roles` (pour le contexte actif), `scope`, `exp` court (15 min) + refresh token (rotation, stocké haché, révocable dans Redis/PostgreSQL).
- Côté navigateur : cookie `HttpOnly; Secure; SameSite=Lax` — **jamais** de jeton ou de mot de passe dans `localStorage`.
- Révocation (ESF-009/014/180) : publication `esf.identity.account-revoked.v1` + liste de révocation Redis (TTL = durée de vie restante du jeton).

## Spring Security WebFlux

```java
@Bean SecurityWebFilterChain api(ServerHttpSecurity http) {
  return http.csrf(ServerHttpSecurity.CsrfSpec::disable) // API stateless ; garder CSRF si cookies de session
    .authorizeExchange(ex -> ex
      .pathMatchers(HttpMethod.GET, "/api/v1/public/**").permitAll()
      .pathMatchers("/actuator/health/**").permitAll()
      .pathMatchers("/api/v1/admin/**").hasRole("PLATFORM_ADMIN")
      .anyExchange().authenticated())
    .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
    .build();
}
```
Contrôles fins par objet (ESF-018) dans la couche application (`@PreAuthorize` réactif ou `AccessPolicy.check(user, resource, action)` retournant `Mono<Void>`), car un rôle « analogue » dans un autre tenant ne donne aucun droit.

Mots de passe : `BCryptPasswordEncoder`/`Argon2PasswordEncoder`, verrouillage progressif après échecs (stocké serveur, pas navigateur), MFA/réauthentification pour action sensible (ESF-006).

## Isolation multi-tenant — règles

1. `tenantId` est **lu depuis le jeton**, jamais depuis le body/query string.
2. Toute table métier possède `tenant_id NOT NULL` ; toute requête R2DBC filtre par `tenant_id` (méthode de repository `findByIdAndTenantId`, jamais `findById` seul pour des données privées).
3. Option forte : PostgreSQL Row-Level Security (`SET app.tenant_id` par connexion) en défense en profondeur.
4. Elasticsearch : filtre `term tenantId` ajouté par un composant commun, pas par chaque appelant.
5. Clés Redis préfixées : `t:{tenantId}:...`.
6. Réponse à un accès croisé : **404** (ou 403) sans divulguer l'existence de la ressource (ESF-175).
7. Exports filtrés avant sérialisation (ESF-182).

## Audit (traçabilité, ESF-016, ESF-177)

Table append-only `audit_log(id, occurred_at, tenant_id, actor_id, actor_type, action, resource_type, resource_id, old_state, new_state, correlation_id, ip_hash)`. Pas de secrets, pas de mots de passe, pas de données personnelles inutiles. Consultation réservée aux habilités.

## Tests de recette sécurité (obligatoires, V0)

- Connexion valide / invalide / compte désactivé / session expirée (BF-01).
- Utilisateur de l'organisation A tente lecture **et** écriture d'une ressource de B → refus, aucun changement persistant (ESF-175/176, recette ESF-206).
- Révocation d'un rôle visible dans toutes les applications (ESF-014).
- Délégation : impossible d'attribuer un rôle supérieur au sien (ESF-013).
- OWASP : injection (requêtes paramétrées R2DBC), XSS (échappement côté front, CSP), CORS restreint, rate-limit login (Redis).
