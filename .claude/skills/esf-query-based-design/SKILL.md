---
name: esf-query-based-design
description: Méthode Query-Based Design (QBD) imposée par le Pr. Djotio Ndié pour la plateforme ESF (eShop + SmartExpense + Fintech + Kernel-Core). À utiliser AVANT de concevoir ou coder toute fonctionnalité, API, table, événement Kafka, écran ou test ESF ; pour retrouver une opération ESF-nnn, relier un besoin BF-01..BF-12 à ses opérations, écrire une matrice de traçabilité, ou vérifier qu'un arbitrage (AR) a été tranché. Déclencheurs : "ESF-0", "BF-", "registre", "query based", "opération", "invariant", "arbitrage", "traçabilité", "recette".
---

# Query-Based Design — plateforme ESF

Le professeur ne juge pas le nombre d'écrans mais **la cohérence des opérations, la maîtrise des responsabilités et la fiabilité des preuves**. Ne jamais partir d'un écran ou d'une table : partir de l'usage.

## Démarche obligatoire (dans cet ordre)

1. **Phrase d'usage** : « Quel *acteur* doit obtenir ou modifier quelle *information*, dans quel *contexte tenant*, avec quelles *garanties* ? »
2. **Retrouver l'opération** dans `references/registre-qbd.md` (identifiant stable `ESF-nnn`). Si elle n'existe pas, la proposer comme complément (CP) en citant le BF parent.
3. **Typer** : Q (lecture, aucun effet), C (transition contrôlée), E (fait confirmé, immuable, horodaté), J (planifié / réconciliation), A (arbitrage).
4. **Paramètres d'accès** : tenant/organisation/boutique **dérivés du jeton côté serveur**, jamais du corps de requête.
5. **Invariants** (voir ci-dessous) + règles métier.
6. **Propriétaire de la donnée** : un seul service écrit chaque entité (ESF-174).
7. **Contrat** : endpoint OpenAPI (Q/C) ou événement Kafka versionné (E).
8. **Test et preuve** : test automatisé nommé avec l'ID (`ESF059_validerPanier_idempotent`).

Chaîne de traçabilité à maintenir : `BF → ESF-nnn → service → API/événement → test automatisé → preuve`.

## Règles non négociables

- **Une opération `A` (arbitrage) ne s'implémente pas** tant qu'une décision écrite n'existe pas (ADR avec ≥ 2 options, coûts, risques, décideur). Si on te demande de coder une opération AR, signale-le et propose de rédiger l'ADR.
- **V0 = à modéliser et sécuriser en premier**, pas « tout développer pour la démo ».
- Une **Command** porte une `idempotencyKey` (ou `version` pour la concurrence optimiste) dès qu'elle crée de l'argent, une commande, une dépense ou un stock.
- Un **Event** décrit un fait passé confirmé (`PaiementConfirmé`, jamais « paiement supposé »), sans donnée sensible inutile.
- Une **Query** n'a aucun effet de bord (pas de log métier qui modifie un état, pas de compteur incrémenté en lecture sauf via événement).

## Invariants minimaux à démontrer (section 3 du registre)

| Invariant | Énoncé testable |
|---|---|
| Isolation | Le tenant effectif vient de l'identité validée serveur ; A ne lit ni ne modifie B → 403/404 sans fuite de métadonnées |
| Idempotence | Traiter 2× le même événement/commande = même effet qu'une fois (pas de 2ᵉ dépense, pas de double débit) |
| Montants | Total commande globale = Σ commandes filles ± taxes/remises/frais explicites, même devise |
| Paiement | « Payé » uniquement après vérification autoritative ; remboursement ≤ remboursable, trace du paiement initial |
| Budget | Disponible = approuvé − réalisé − engagé non réalisé |
| Traçabilité | Chaque transition critique : auteur/service, tenant, id source, événement, horodatage, ancien/nouvel état, correlationId |
| IA | Aide évaluable ; un modèle indisponible ne bloque jamais une opération métier |

## Démonstrateur vertical attendu

`boutique → produit → panier → commande → paiement confirmé (ou simulé ET étiqueté) → dépense → budget`, avec preuves de : non-duplication des écritures, isolation entre organisations, comportement si Kernel ou le prestataire de paiement est indisponible.

## Livrables d'équipe exigés (section 7)

1. Inventaire validé (conserver / fusionner / déclasser / exclure chaque ligne + responsable par domaine).
2. Propriétaires des entités, clés de lecture, contraintes transactionnelles, contrats OpenAPI/événements versionnés.
3. Machines d'états : commande, paiement, remboursement, dépense + 2 scénarios de panne.
4. Matrice de traçabilité BF → ESF → service → API/événement → test → preuve.
5. Validation : non-duplication, isolation, indisponibilité Kernel/PSP.

## Gabarit de fiche opération

```markdown
### ESF-nnn — <libellé> (Type, BF-xx, lot)
- Acteur / contexte : …
- Paramètres (dont tenant dérivé du JWT) : …
- Préconditions : …
- Effet / résultat : …
- Invariants : …
- Propriétaire de la donnée : …
- Contrat : `POST /api/v1/...` | topic `esf.<domaine>.<evenement>.v1`
- Erreurs : 400 / 403 / 404 / 409 (conflit de version / idempotence) / 422 / 503
- Tests : nominal, rejeu, concurrence, accès croisé tenant, panne dépendance
```

## Arbitrages ouverts à garder en tête

ESF-019 (hiérarchie rôles), 028, 040 (référentiel produit), 047 (devises), 048, 058, 071 (états commande), 079 (source de vérité stock), 090 (orchestration paiement), 091 (paiement réel/simulé), 100, 113 (événement créant la dépense), 124 (« liste victorienne »), 125 (budget informatif/bloquant), 134 (mission des blogueurs Fintech), 135 (source de vérité des pièces), **143 (ce que signifie « Fintech » dans ESF)**, **144 (crédit/épargne hors MVP)**, 150, 156, 162, 174, 183, 208, 209.
