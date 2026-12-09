---
name: esf-ai-transverse
description: Intégration de l'intelligence artificielle transverse dans ESF (BF-11, exigence du professeur : l'IA ne doit pas être cantonnée à la Fintech). À utiliser pour concevoir ou coder une fonctionnalité IA dans eShop (recommandation), SmartExpense (catégorisation, anomalies, prévision budgétaire), Fintech/BusinessCore (assistant Adja, extraction de justificatifs, recherche documentaire), pour choisir un fournisseur LLM, définir une baseline, des métriques d'évaluation, ou un mode dégradé.
---

# IA transverse ESF

## Règle d'or (invariant IA du registre)

Une recommandation, un classement ou une prédiction est **une aide évaluable**. Un modèle indisponible **ne doit jamais** empêcher une opération métier (achat, paiement, dépense, publication). Toujours un mode dégradé déterministe et un interrupteur d'arrêt (ESF-200).

## Un cas d'usage par application (ESF-150, 156, 162 : « un seul cas évalué plutôt qu'un module décoratif »)

| Application | Cas prioritaire proposé | Opérations | Baseline obligatoire | Métrique |
|---|---|---|---|---|
| eShop | Produits semblables / recommandations explicables | ESF-145, 146, 148, 149 | « même catégorie + popularité » | Precision@k vs baseline |
| SmartExpense | Suggestion de catégorie de dépense | ESF-151, 154 | règles mots-clés sur libellé/fournisseur | Exactitude, matrice de confusion ; validation humaine obligatoire |
| SmartExpense | Dépense atypique / prévision | ESF-152, 153 | z-score / moyenne mobile | Taux de faux positifs ; MAE/MAPE + incertitude |
| Fintech | Extraction de champs d'un justificatif | ESF-157, 158, 160, 161 | regex montants/dates/n° facture | Précision/rappel par champ |
| Fintech (BusinessCore) | Assistant pédagogique « Adja » + recherche d'articles | ESF-138, 159 | recherche Elasticsearch BM25 | Taux de réponses sourcées, satisfaction |

## Architecture

- Un port `AiProvider` (pattern **Strategy**) : implémentations `GroqProvider` (API compatible OpenAI, déjà utilisée par BusinessCore), `LocalModelProvider` (ex. Ollama en Docker, gratuit), `RuleBasedProvider` (baseline). Sélection par configuration + feature flag Redis.
- Appels via `WebClient` réactif avec `.timeout(Duration.ofSeconds(8))`, retry borné, circuit breaker ; en cas d'échec → baseline ou message clair, jamais d'exception remontée au parcours métier.
- Clés API **uniquement côté serveur** (variables d'environnement), jamais dans le bundle front ni le dépôt. Le client n'est instancié qu'à l'appel (ne pas casser le build si la clé manque).
- Données : minimisation (pas de données personnelles dans les prompts), isolation tenant dans le contexte/RAG (ESF-159 : aucun document d'un autre tenant), journal des suggestions avec décision humaine (ESF-154/160).
- RAG pour Adja : indexer les articles publiés dans Elasticsearch (texte + éventuellement `dense_vector`), récupérer top-k filtré, citer les sources dans la réponse.

## Ce que l'IA ne fait pas

- Pas de reclassement comptable silencieux, pas de décision de crédit, pas de conseil financier réglementé (ESF-144, 162).
- Pas d'écriture directe en base métier : l'IA **propose**, un humain ou une Command validée **dispose**.

## Preuves attendues

Jeu d'évaluation indépendant versionné (`ai/eval/<cas>/dataset.jsonl`), script reproductible, tableau « baseline vs modèle », suivi de dérive après déploiement (ESF-155), démonstration du kill-switch.
