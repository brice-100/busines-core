# Registre Query-Based Design ESF — référence (209 opérations)

Source : *ESF_Registre_Query_Based_Design_TDN* (Pr. Djotio Ndié, 25/11/2026). Extraction fidèle des tableaux.
Types : Q = Query (lecture), C = Command (transition contrôlée), E = Event (fait confirmé), J = Job (planifié / réconciliation), A = Arbitrage (décision à valider, **ne pas implémenter sans décision**).
Statut : EX = besoin exprimé, CP = complément proposé, AR = arbitrage. Lots : V0 (modéliser/sécuriser d'abord), V1, V2.


## 01. Identité, sessions et comptes

Sujet et session sécurisés, indépendants des données métier. — Responsable proposé : Kernel-Core

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-001 | Q | Consulter le profil de l'utilisateur courant | userId dérivé du jeton | Profil filtré selon les droits actifs | EX:BF-01 / V0 |
| ESF-002 | C | Ouvrir une session sécurisée | identifiant, secret, appareil | Jeton et droits obtenus seulement pour compte actif | EX:BF-01 / V0 |
| ESF-003 | C | Terminer une session | sessionId | Session révoquée immédiatement | EX:BF-01 / V0 |
| ESF-004 | J | Expirer les sessions invalides | date limite, politique TTL | Aucune session expirée ne reste autorisée | CP:BF-01 / V0 |
| ESF-005 | C | Réinitialiser l'accès à un compte | preuve de possession, canal vérifié | Jetons précédents invalidés | CP:BF-01 / V1 |
| ESF-006 | C | Activer un contrôle renforcé pour action sensible | identité, facteur, opération | MFA ou réauthentification si risque défini | CP:BF-01 / V1 |
| ESF-007 | Q | Lister les sessions actives d'un utilisateur | userId, pagination | Pas de fuite des sessions d'un tiers | CP:BF-01 / V1 |
| ESF-008 | C | Révoquer les autres sessions | userId, session courante | L'accès reste borné au compte demandeur | CP:BF-01 / V1 |
| ESF-009 | E | Publier une révocation de compte | userId, horodatage, version | Les consommateurs cessent d'accorder les droits révoqués | CP:BF-02 / V1 |

## 02. Appartenance aux organisations et RBAC contextuel

Tenant, organisation, boutique et rôle ne sont pas interchangeables. — Responsable proposé : Kernel-Core

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-010 | Q | Lister les organisations dont l'utilisateur est membre | userId dérivé du jeton | Retour limité aux appartenances autorisées | EX:BF-02 / V0 |
| ESF-011 | C | Sélectionner un contexte organisationnel actif | userId, organisationId | Contexte signé et revérifié côté serveur | EX:BF-02 / V0 |
| ESF-012 | Q | Lire les permissions effectives du contexte | userId, organisationId, boutiqueId | Union/règle de conflit de rôles déterministe | EX:BF-02 / V0 |
| ESF-013 | C | Attribuer un rôle contextuel | acteur habilité, membre, rôle, scope | Aucune élévation au-delà des droits du délégant | EX:BF-02 / V0 |
| ESF-014 | C | Révoquer un rôle contextuel | actorId, membershipId | Révocation visible dans toutes les applications | EX:BF-02 / V0 |
| ESF-015 | C | Inviter un membre d'organisation | organisationId, email ou téléphone | Invitation limitée, expirante et traçable | CP:BF-02 / V1 |
| ESF-016 | Q | Consulter le journal d'attribution des accès | scope, période, acteur | Historique immuable des changements sensibles | CP:BF-02 / V0 |
| ESF-017 | C | Suspendre une appartenance sans effacer son historique | membershipId, motif | Les données historiques restent attribuables | CP:BF-02 / V1 |
| ESF-018 | Q | Vérifier l'accès à un objet métier | userId, objetId, action | Refus 403 si mauvais tenant même avec rôle analogue | CP:BF-02 / V0 |
| ESF-019 | A | Décider de la hiérarchie des rôles globaux et locaux | matrice des rôles, exceptions | Matrice RBAC signée par la MOA | AR:BF-02 / AR |

## 03. Organisations et boutiques

Une organisation peut exploiter plusieurs boutiques sans perdre l'isolation. — Responsable proposé : eShop + Kernel-Core

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-020 | C | Créer une boutique rattachée à une organisation | organisationId, nom, devise, gestionnaire | Boutique et propriétaire identifiables | EX:BF-03 / V0 |
| ESF-021 | C | Modifier la fiche publique d'une boutique | boutiqueId, champs versionnés | Modification visible et auditée | EX:BF-03 / V0 |
| ESF-022 | Q | Consulter la fiche d'une boutique | boutiqueId, visibilité | Données publiques distinctes du back-office | EX:BF-03 / V0 |
| ESF-023 | Q | Lister les boutiques d'une organisation | organisationId, filtres | Aucune boutique d'un autre tenant retournée | EX:BF-03 / V0 |
| ESF-024 | C | Publier ou suspendre une boutique | boutiqueId, motif | Boutique suspendue non achetable ; commandes conservées | CP:BF-03 / V0 |
| ESF-025 | C | Affecter un administrateur de boutique | membre, boutiqueId | Droits limités à la boutique visée | CP:BF-02 / V0 |
| ESF-026 | Q | Consulter les paramètres commerciaux | boutiqueId, devise, livraison | Paramètres valides sur une période déterminée | CP:BF-03 / V1 |
| ESF-027 | C | Archiver une boutique fermée | boutiqueId, date fermeture | Commandes passées restent consultables | CP:BF-03 / V1 |
| ESF-028 | A | Arbitrer création de boutique libre ou approuvée | règle d'onboarding | Processus de validation documenté | AR:BF-03 / AR |

## 04. Catalogue et produits

Séparer le produit référentiel, l'offre publiée et ses variantes. — Responsable proposé : eShop / services référentiels

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-029 | C | Créer une catégorie commerciale | boutiqueId, libellé, parent | Hiérarchie sans cycle | EX:BF-04 / V0 |
| ESF-030 | C | Modifier ou archiver une catégorie | categoryId, version | Les produits existants restent référençables | EX:BF-04 / V0 |
| ESF-031 | C | Créer une fiche produit | boutiqueId, SKU, attributs | SKU unique dans le périmètre décidé | EX:BF-04 / V0 |
| ESF-032 | C | Mettre à jour une fiche produit | productId, version, champs | Historique de version conservé | EX:BF-04 / V0 |
| ESF-033 | Q | Lire une fiche produit publique | productId | Informations actives, prix et disponibilité à jour | EX:BF-04 / V0 |
| ESF-034 | Q | Lister les produits d'une boutique | boutiqueId, filtres et tri | Pagination stable et isolation tenant | EX:BF-04 / V0 |
| ESF-035 | C | Publier ou retirer une offre | offerId, état | Retrait ne modifie pas les commandes déjà passées | CP:BF-04 / V0 |
| ESF-036 | Q | Rechercher les produits par critères | texte, catégories, zone, devise | Résultats déterministes et paginés | CP:BF-04 / V1 |
| ESF-037 | C | Enregistrer une variante de produit | SKU, attributs variant | Une variante possède son identité commerciale | CP:BF-04 / V1 |
| ESF-038 | C | Attacher une image ou pièce produit | productId, fichier, droits | Contrôle format, taille et antivirus selon politique | CP:BF-04 / V1 |
| ESF-039 | Q | Consulter l'historique d'une fiche | productId, versions | Prix et libellés passés traçables | CP:BF-04 / V1 |
| ESF-040 | A | Choisir le référentiel maître produit et offre | schéma Kernel/eShop | Un seul propriétaire des écritures par entité | AR:BF-04 / AR |

## 05. Tarifs, remises et devises

Les montants historiques sont figés lors de la confirmation. — Responsable proposé : eShop

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-041 | C | Définir le prix d'une offre | offerId, montant, devise, validité | Prix positif, période non contradictoire | CP:BF-04 / V0 |
| ESF-042 | Q | Consulter le prix applicable à une date | offerId, date | Version historique exacte | CP:BF-04 / V0 |
| ESF-043 | C | Programmer une promotion | scope, règle, période | Compatibilité des promotions vérifiée | CP:BF-04 / V1 |
| ESF-044 | Q | Calculer le sous-total d'un sous-panier | lignes, prix, taxes, remises | Somme des lignes et charges = montant annoncé | CP:BF-05 / V0 |
| ESF-045 | Q | Obtenir le détail des taxes et frais | boutiqueId, adresse, lignes | Aucune taxe présumée sans règle configurée | CP:BF-05 / V1 |
| ESF-046 | C | Expirer une promotion | promotionId, date | Aucun nouveau panier ne bénéficie d'offre expirée | CP:BF-04 / V1 |
| ESF-047 | A | Décider les devises autorisées et règles de conversion | devise boutique, devise paiement | Politique de conversion et arrondis validée | AR:BF-05 / AR |
| ESF-048 | A | Décider les frais logistiques et leur porteur | boutique, service livraison | Politique claire client/vendeur | AR:BF-06 / AR |

## 06. Panier multi-boutiques

Panier global et sous-paniers par vendeur. — Responsable proposé : eShop

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-049 | C | Créer ou récupérer le panier actif | clientId, contexte | Un panier actif par contexte selon règle explicite | EX:BF-05 / V0 |
| ESF-050 | C | Ajouter une ligne de produit | panierId, offerId, quantité | Produit actif, quantité cohérente | EX:BF-05 / V0 |
| ESF-051 | C | Modifier la quantité d'une ligne | ligneId, quantité, version | Pas de quantité négative ni doublons fonctionnels | EX:BF-05 / V0 |
| ESF-052 | C | Retirer une ligne du panier | ligneId | Total recalculé et état auditable | EX:BF-05 / V0 |
| ESF-053 | Q | Consulter le panier ventilé par boutique | panierId | Sommes par boutique + total général cohérents | EX:BF-05 / V0 |
| ESF-054 | Q | Estimer le panier avant validation | panierId, adresse, date | Prix revalidés, frais et ruptures signalés | EX:BF-05 / V0 |
| ESF-055 | C | Fusionner panier invité et panier authentifié | source, cible, règles | Aucun achat dupliqué | CP:BF-05 / V1 |
| ESF-056 | J | Expirer les paniers inactifs | TTL, date | Expiration sans débit ni consommation stock | CP:BF-05 / V1 |
| ESF-057 | Q | Afficher les indisponibilités de panier | panierId | Causes ligne par ligne, correction guidée | CP:BF-05 / V0 |
| ESF-058 | A | Décider prise en charge de panier anonyme | produit, politique d'identité | Règle validée et testée | AR:BF-05 / AR |

## 07. Validation de commande

États global et par boutique, transitions explicites. — Responsable proposé : eShop

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-059 | C | Valider un panier et créer des commandes filles | panierId, version, idempotencyKey | Une commande par boutique ; lien parent conservé | EX:BF-06 / V0 |
| ESF-060 | Q | Consulter l'état de la commande globale | parentOrderId | Agrégation déterministe des états filles | EX:BF-06 / V0 |
| ESF-061 | Q | Consulter une commande fille | shopOrderId, contexte | Seul le vendeur concerné et acheteur y accèdent | EX:BF-06 / V0 |
| ESF-062 | C | Accepter une commande fille | shopOrderId, acteur, version | Transition autorisée selon état précédent | CP:BF-06 / V0 |
| ESF-063 | C | Refuser une commande fille | shopOrderId, motif | Déclenche libération stock et remboursement si payé | CP:BF-06 / V0 |
| ESF-064 | C | Annuler une commande non exécutée | orderId, motif, version | Aucune annulation irréversible sans politique | EX:BF-06 / V0 |
| ESF-065 | C | Enregistrer le statut de préparation | shopOrderId, état | Historique horodaté des transitions | CP:BF-06 / V1 |
| ESF-066 | C | Enregistrer la livraison ou remise | shopOrderId, preuve | Livraison ne peut précéder paiement si prépaiement requis | CP:BF-06 / V1 |
| ESF-067 | Q | Lister commandes par acheteur | clientId, période, statut | Historique paginé et complet | CP:BF-06 / V0 |
| ESF-068 | Q | Lister commandes à traiter par boutique | boutiqueId, statut | Isolation des vendeurs | CP:BF-06 / V0 |
| ESF-069 | E | Publier la confirmation d'une commande | orderId, version, correlationId | Événement unique à version logique | CP:BF-06 / V0 |
| ESF-070 | E | Publier l'annulation d'une commande | orderId, raison, correlationId | Consommateurs idempotents | CP:BF-06 / V0 |
| ESF-071 | A | Déterminer les états de commande autorisés | machine d'états, scénario | Transitions et responsabilités validées | AR:BF-06 / AR |

## 08. Stock et réservation

Contrôle de concurrence et politiques de disponibilité. — Responsable proposé : service de stock existant / eShop

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-072 | Q | Consulter le stock disponible pour une offre | SKU, boutique, stock réservations | Disponible = physique - réservé selon règle | CP:BF-04 / V0 |
| ESF-073 | C | Réserver temporairement le stock | orderId, SKU, quantité, expiration | Pas de vente au-delà du disponible | CP:BF-06 / V0 |
| ESF-074 | C | Confirmer une réservation de stock | reservationId, orderId | Consommation exactement une fois | CP:BF-06 / V0 |
| ESF-075 | C | Libérer une réservation après échec | reservationId, cause | Quantité restaurée exactement une fois | CP:BF-06 / V0 |
| ESF-076 | J | Expirer les réservations non confirmées | TTL, statut | Aucun stock immobilisé indéfiniment | CP:BF-06 / V1 |
| ESF-077 | Q | Consulter le journal des mouvements de stock | SKU, boutique, période | Mouvements et solde rapprochables | CP:BF-04 / V1 |
| ESF-078 | E | Publier une rupture ou correction de stock | SKU, variation, version | Recalcul des disponibilités des paniers affectés | CP:BF-04 / V1 |
| ESF-079 | A | Décider source de vérité du stock | Kernel, StockSpare, eShop | Un service propriétaire et contrat unique | AR:BF-04 / AR |

## 09. Paiement : initiation, confirmation et échec

Ne pas confondre eShop, E-pay, Fintech et prestataire. — Responsable proposé : paiement / Kernel + eShop

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-080 | C | Créer une intention de paiement | orderId, montant, devise, idempotencyKey | Aucun paiement sans commande valide | EX:BF-09 / V0 |
| ESF-081 | Q | Consulter le statut d'une intention | paymentId, acteur | Retour d'une source de vérité autoritative | EX:BF-09 / V0 |
| ESF-082 | C | Initier la demande chez un prestataire | paymentId, canal, référence | Référence externe corrélée une seule fois | EX:BF-09 / V0 |
| ESF-083 | C | Enregistrer un callback vérifié | providerEventId, signature, paymentId | Callback non signé rejeté | CP:BF-09 / V0 |
| ESF-084 | E | Publier PaiementConfirmé | paymentId, orderId, montant | Événement unique par transition réussie | CP:BF-09 / V0 |
| ESF-085 | E | Publier PaiementÉchoué | paymentId, raison, horodatage | Commande ne passe pas à payée | CP:BF-09 / V0 |
| ESF-086 | J | Réconcilier les paiements non résolus | providerRef, délai | Statut rapproché du prestataire, pas du navigateur | CP:BF-09 / V0 |
| ESF-087 | C | Marquer une tentative comme expirée | paymentId, date limite | Pas de double débit si confirmation tardive | CP:BF-09 / V1 |
| ESF-088 | Q | Consulter les tentatives d'une commande | orderId | Historique exhaustif, sans exposer secrets PSP | CP:BF-09 / V0 |
| ESF-089 | C | Confirmer la commande après paiement | orderId, paymentId, version | Montants concordants et transition idempotente | EX:BF-09 / V0 |
| ESF-090 | A | Décider service responsable de l'orchestration de paiement | eShop, Fintech, E-pay, Kernel | Une matrice de responsabilités approuvée | AR:BF-09 / AR |
| ESF-091 | A | Décider MVP avec paiement réel ou simulé | prestataire disponible, conditions | Démonstration étiquetée sans ambiguïté | AR:BF-09 / AR |

## 10. Remboursement, annulation et litige

Reverser sans effacer l'historique. — Responsable proposé : paiement + eShop

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-092 | C | Demander un remboursement | orderId, montant, cause, pièces | Montant \<= éligible non déjà remboursé | EX:BF-09 / V1 |
| ESF-093 | C | Valider la demande de remboursement | refundId, habilitation | Double contrôle selon seuil | CP:BF-09 / V1 |
| ESF-094 | C | Initier le remboursement au prestataire | refundId, idempotencyKey | Une seule émission de fonds | CP:BF-09 / V1 |
| ESF-095 | E | Enregistrer RemboursementConfirmé | refundId, transactionId | Écritures compensatrices créées | CP:BF-09 / V1 |
| ESF-096 | E | Enregistrer RemboursementRefusé | refundId, motif | Pas de solde artificiellement corrigé | CP:BF-09 / V1 |
| ESF-097 | Q | Consulter le solde remboursable d'une commande | orderId | Déduction des remboursements et frais selon règles | CP:BF-09 / V1 |
| ESF-098 | C | Ouvrir un litige de paiement | paymentId, motif, preuve | Litige lié à l'opération originale | CP:BF-09 / V2 |
| ESF-099 | Q | Suivre le dossier de litige | disputeId, état | Traçabilité et justification de clôture | CP:BF-09 / V2 |
| ESF-100 | A | Décider de la politique de remboursement partiel multi-boutiques | orderId, montant, répartitions | Règles par vendeur approuvées | AR:BF-06 / AR |

## 11. SmartExpense : dépense et pièces

Engagement, constatation et règlement sont distincts. — Responsable proposé : SmartExpense

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-101 | C | Créer une dépense liée à une commande | sourceOrderId, type, version | Un événement source ne génère pas de doublon | EX:BF-07 / V0 |
| ESF-102 | Q | Consulter une dépense par source métier | tenantId, sourceId, type | Une référence canonique connue | EX:BF-07 / V0 |
| ESF-103 | Q | Lister les dépenses de l'organisation | tenantId, période, catégories | Isolation et filtres paginés | EX:BF-07 / V0 |
| ESF-104 | C | Enregistrer une dépense manuelle | montant, devise, catégorie, justificatif | Source MANUAL et auteur traçable | CP:BF-07 / V1 |
| ESF-105 | C | Classer ou reclasser une dépense | expenseId, catégorie, motif | Historique des changements conservé | CP:BF-07 / V1 |
| ESF-106 | C | Lier des pièces à une dépense | expenseId, documentIds | Pièces versionnées et droits vérifiés | EX:BF-07 / V0 |
| ESF-107 | E | Recevoir CommandeFinalisée | eventId, orderId, version | Consommation idempotente, pas de perte silencieuse | CP:BF-07 / V0 |
| ESF-108 | E | Recevoir PaiementConfirmé | eventId, paymentId, orderId | Règlement d'une dépense reconnu sans double écriture | CP:BF-07 / V0 |
| ESF-109 | E | Recevoir CommandeAnnulée | eventId, orderId | Écriture de compensation, jamais suppression silencieuse | EX:BF-07 / V0 |
| ESF-110 | Q | Consulter l'historique d'états d'une dépense | expenseId | Engagée, constatée, réglée, annulée selon choix | CP:BF-07 / V0 |
| ESF-111 | C | Corriger une dépense erronée par ajustement | expenseId, motif, différence | Journal d'ajustement auditables | CP:BF-07 / V1 |
| ESF-112 | J | Rapprocher dépenses et commandes sources | période, tenantId | Alertes sur absences, écarts, doublons | CP:BF-07 / V1 |
| ESF-113 | A | Choisir événement qui crée dépense et état initial | commande créée/finalisée/payée | Définition unique de « finalisée » | AR:BF-07 / AR |

## 12. Budgets, prévisions et contrôle

Calcul documenté, distinction engagé / réalisé / disponible. — Responsable proposé : SmartExpense

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-114 | C | Créer un budget par période et centre de coût | tenant, unité, période, montant | Aucune période ambiguë | EX:BF-08 / V0 |
| ESF-115 | Q | Consulter budget et réalisations | budgetId, période | Prévision, engagé, réalisé, disponible séparés | EX:BF-08 / V0 |
| ESF-116 | C | Modifier un budget avant verrouillage | budgetId, nouvelle valeur | Changement audité et autorisé | CP:BF-08 / V0 |
| ESF-117 | Q | Calculer le reste à engager | budgetId, date | Formule réconciliée avec dépenses et engagements | CP:BF-08 / V0 |
| ESF-118 | Q | Lister les dépenses prévues non réalisées | centre de coût, période | Échéances et probabilité explicitement affichées | EX:BF-08 / V0 |
| ESF-119 | C | Saisir une dépense prévisionnelle | montant, date attendue, catégorie | Ne crée pas une dépense réelle automatiquement | CP:BF-08 / V0 |
| ESF-120 | C | Transformer une prévision en engagement | forecastId, source transaction | Lien historique sans double comptabilisation | CP:BF-08 / V1 |
| ESF-121 | Q | Consulter dérive budgétaire | budgetId, montant, pourcentage | Comparaison sur période homogène | CP:BF-08 / V1 |
| ESF-122 | E | Émettre une alerte sur seuil de budget | budgetId, seuil, règle | Alerte sans blocage si mode informatif | CP:BF-08 / V1 |
| ESF-123 | J | Consolider les budgets des boutiques d'une organisation | organisationId, période | Pas d'addition de devises différentes sans conversion explicite | CP:BF-08 / V1 |
| ESF-124 | A | Clarifier « liste victorienne » et calcul prévisionnel | référence méthode, exemple | Algorithme reproductible ou abandon motivé | AR:BF-08 / AR |
| ESF-125 | A | Arbitrer budget informatif ou bloquant | règles par rôle, montant | Pas de contrôle budgétaire implicite | AR:BF-08 / AR |

## 13. Documents commerciaux et financiers

Origine, version, droits et rétention. — Responsable proposé : eShop + Fintech + SmartExpense

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-126 | C | Attacher une facture à une commande | orderId, fileId, checksum | Pièce associée au bon tenant | EX:BF-10 / V0 |
| ESF-127 | C | Importer un justificatif vers SmartExpense | sourceDocumentId, expenseId | Provenance et hash conservés | EX:BF-10 / V0 |
| ESF-128 | Q | Lister les documents d'une opération | operationId, type, droits | Aucun document d'un tiers exposé | EX:BF-10 / V0 |
| ESF-129 | Q | Télécharger un justificatif autorisé | documentId, accès temporel | Lien court et journal d'accès | EX:BF-10 / V0 |
| ESF-130 | C | Remplacer un document par une nouvelle version | documentId, nouveau fichier | L'ancienne version reste traçable si nécessaire | CP:BF-10 / V1 |
| ESF-131 | C | Déposer un avoir ou preuve de remboursement | refundId, documentId | Association à l'opération initiale | CP:BF-10 / V1 |
| ESF-132 | J | Vérifier intégrité de pièces stockées | hash, documentId | Alertes en cas de corruption ou absence | CP:BF-10 / V1 |
| ESF-133 | J | Appliquer politique de conservation | tenant, type documentaire | Suppression/archivage conforme aux règles validées | CP:BF-10 / V2 |
| ESF-134 | A | Définir mission des blogues et blogueurs Fintech | contentId, droit, raison métier | Périmètre validé ou retiré | AR:BF-10 / AR |
| ESF-135 | A | Déterminer la source de vérité des pièces | eShop, SmartExpense, Fintech | Pas de copies multiples non maîtrisées | AR:BF-10 / AR |

## 14. Fintech : parcours et contenus autorisés

Écarter toute présomption d'activité réglementée. — Responsable proposé : Fintech

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-136 | Q | Consulter un tableau financier autorisé | role, organisationId, période | Aucune donnée financière hors mandat | CP:BF-10 / V1 |
| ESF-137 | Q | Consulter les preuves de transaction disponibles | paymentId, tenantId | Source et preuve attribuables | CP:BF-09 / V1 |
| ESF-138 | Q | Consulter des informations financières publiées | contenu, langue, statut | Contenus datés, auteur identifié si pertinent | CP:BF-10 / V1 |
| ESF-139 | C | Soumettre un contenu pour validation | auteur, texte, pièces, versions | Brouillon non publié par défaut | CP:BF-10 / V2 |
| ESF-140 | C | Approuver ou refuser un contenu | validatorId, contentId, raison | Séparation auteur/approbateur selon règle | CP:BF-10 / V2 |
| ESF-141 | Q | Tracer l'origine d'un document financier | documentId, source | Chaîne de provenance inter-modules disponible | CP:BF-10 / V1 |
| ESF-142 | E | Notifier qu'un document requis est disponible | documentId, eventId, source | Pas de transfert de données sensibles dans l'événement | CP:BF-10 / V1 |
| ESF-143 | A | Décider ce que signifie Fintech dans ESF | payments, agrégation, éditorial, régulé | Produit et responsabilités explicitement bornés | AR:BF-09 / AR |
| ESF-144 | A | Trancher crédit, épargne et fonctions réglementées | opérateur habilité, mandat | Hors MVP tant que cadre d'exploitation non établi | AR:BF-09 / AR |

## 15. IA eShop

Cas d'usage mesurable, non obligatoire à l'achat. — Responsable proposé : eShop AI

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-145 | Q | Recommander des produits de manière explicable | client consentant, catalogue, contexte | Baseline déterministe et métrique de pertinence | CP:BF-11 / V2 |
| ESF-146 | Q | Proposer des produits semblables | productId, attributs | Résultats justifiés par caractéristiques observables | CP:BF-11 / V2 |
| ESF-147 | Q | Analyser les termes de recherche sans exposer les personnes | mots-clés agrégés | Données personnelles minimisées | CP:BF-11 / V2 |
| ESF-148 | C | Donner un retour sur une recommandation | userId, itemId, réponse | Feedback sans effet financier direct | CP:BF-11 / V2 |
| ESF-149 | J | Évaluer qualité des recommandations | dataset, labels, période | Precision@k vs baseline chiffrée | CP:BF-11 / V2 |
| ESF-150 | A | Choisir cas IA réellement faisable en eShop | données, objectif métier | Un seul cas évalué plutôt qu'un module décoratif | AR:BF-11 / AR |

## 16. IA SmartExpense

Aide à l'analyse, jamais correction comptable silencieuse. — Responsable proposé : SmartExpense AI

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-151 | Q | Proposer une catégorie de dépense | libellé, justificatif, historique autorisé | Score de confiance + validation humaine | CP:BF-11 / V2 |
| ESF-152 | Q | Signaler une dépense atypique | montant, fréquence, catégorie | Taux de faux positifs mesuré | CP:BF-11 / V2 |
| ESF-153 | Q | Proposer une prévision budgétaire | historique agrégé, horizon | Erreur MAE/MAPE et incertitude documentées | CP:BF-11 / V2 |
| ESF-154 | C | Accepter ou refuser une suggestion de classement | expenseId, décision humaine | Aucun reclassement sans autorisation | CP:BF-11 / V2 |
| ESF-155 | J | Suivre les performances après déploiement | modèle, période, distribution | Dérive signalée, possibilité de désactiver | CP:BF-11 / V2 |
| ESF-156 | A | Choisir valeur réelle de l'IA dépense | disponibilité labels, processus | Baseline et protocole d'évaluation approuvés | AR:BF-11 / AR |

## 17. IA Fintech et documentation

Extraction et aide à la décision sous contrôle. — Responsable proposé : Fintech AI

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-157 | Q | Extraire les champs d'un justificatif | fichier autorisé, type | Valeurs + provenance + confiance | CP:BF-11 / V2 |
| ESF-158 | Q | Repérer une incohérence documentaire | document, transaction, règles | Alerte explicable et vérifiable | CP:BF-11 / V2 |
| ESF-159 | Q | Rechercher des documents proches | embeddings ou attributs, droits | Aucun document d'un autre tenant exposé | CP:BF-11 / V2 |
| ESF-160 | C | Faire valider une extraction proposée | opérateur habilité, corrections | Source initiale conservée | CP:BF-11 / V2 |
| ESF-161 | J | Évaluer précision d'extraction | jeu annoté indépendant | Precision/Recall par champ, erreur mesurée | CP:BF-11 / V2 |
| ESF-162 | A | Définir frontières de l'aide IA financière | suggestion vs décision automatisée | Aucune décision réglementée déléguée sans autorisation | AR:BF-11 / AR |

## 18. Contrats API et événements

Requêtes synchrones et livraison asynchrone. — Responsable proposé : Kernel-Core + modules ESF

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-163 | Q | Récupérer le contrat OpenAPI d'un service | service, version | Schéma, authentification et codes d'erreur publiés | EX:BF-12 / V0 |
| ESF-164 | C | Appeler une commande métier autorisée | callerId, tenant, idempotencyKey | Autorisation et contrat versionné | EX:BF-12 / V0 |
| ESF-165 | E | Publier un événement de commande | eventId, orderId, version, correlationId | Contrat schéma versionné | EX:BF-12 / V0 |
| ESF-166 | E | Publier un événement de dépense | eventId, expenseId, tenantId | Aucune donnée personnelle inutile | EX:BF-12 / V0 |
| ESF-167 | E | Publier un événement de paiement | eventId, paymentId, statut | Statut vérifié, livraison au moins une fois tolérée | EX:BF-12 / V0 |
| ESF-168 | C | Traiter un message en mode idempotent | eventId, consumerName | Une opération logique au plus une fois | CP:BF-12 / V0 |
| ESF-169 | J | Relancer les événements en attente | outbox, retryBackoff | Pas de perte malgré interruption du bus | CP:BF-12 / V0 |
| ESF-170 | J | Rejouer les messages de dead-letter queue | DLQ, validation, acteur | Rejeu contrôlé et journalisé | CP:BF-12 / V1 |
| ESF-171 | Q | Suivre un parcours via correlationId | correlationId | Chaîne eShop → paiement → dépense reconstituable | CP:BF-12 / V0 |
| ESF-172 | C | Déclarer une nouvelle version de contrat | service, version, compatibilité | Pas de rupture silencieuse des clients | CP:BF-12 / V1 |
| ESF-173 | J | Exécuter tests de contrat consommateur | API schema, payloads | Évolution du Kernel détectée en CI | CP:BF-12 / V0 |
| ESF-174 | A | Définir propriétaires des entités métier | catalogue, stock, transaction, expense | Matrice « qui écrit / qui lit » approuvée | AR:BF-12 / AR |

## 19. Sécurité multi-tenant et protection des données

Isolation prouvée par tests. — Responsable proposé : Kernel-Core + chaque domaine

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-175 | Q | Tester lecture croisée entre organisations | tenantA, tenantB, ressource | Toujours 403/404 sans divulgation de métadonnées | CP:BF-02 / V0 |
| ESF-176 | C | Tester commande écriture croisée | tenantA, tenantB, ressource | Aucun changement persistant | CP:BF-02 / V0 |
| ESF-177 | Q | Consulter l'audit des actions sensibles | tenant, acteur, période | Trace accessible uniquement aux habilités | EX:BF-12 / V0 |
| ESF-178 | C | Définir une politique de rétention | type de données, période | Durée justifiée et approuvée | CP:BF-12 / V1 |
| ESF-179 | C | Demander rectification d'une donnée personnelle | userId, preuve, ressource | Propagation contrôlée aux modules concernés | CP:BF-12 / V1 |
| ESF-180 | C | Révoquer une clé ou un jeton de service | serviceId, secretId | Accès interrompu et événements audités | CP:BF-12 / V0 |
| ESF-181 | J | Analyser des journaux d'accès anormaux | période, signature d'anomalie | Alerte sans données brutes en clair | CP:BF-12 / V1 |
| ESF-182 | Q | Vérifier sécurité d'un export | tenantId, exportId | Filtrage tenant appliqué avant sérialisation | CP:BF-12 / V0 |
| ESF-183 | A | Valider exigences juridiques applicables | pays, hébergement, données | Registre de conformité contextualisé | AR:BF-12 / AR |

## 20. Notifications et restitution

Références métier, canaux autorisés et vues consolidées. — Responsable proposé : ESF / Kernel notifications

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-184 | E | Notifier une nouvelle commande au vendeur | shopOrderId, canal | Message sans secret financier | CP:BF-06 / V0 |
| ESF-185 | E | Notifier un paiement confirmé au client | paymentId, orderId | Référence et statut non ambigu | CP:BF-09 / V0 |
| ESF-186 | E | Notifier une dépense importée à l'organisation | expenseId, tenantId | Autorisation et préférences respectées | CP:BF-07 / V1 |
| ESF-187 | E | Notifier un dépassement budgétaire | budgetId, seuil | Une notification par événement logique | CP:BF-08 / V1 |
| ESF-188 | Q | Consulter tableau de bord marchand | boutiqueId, période | Ventes, commandes, paiements séparés | CP:BF-06 / V1 |
| ESF-189 | Q | Consulter tableau de bord dépenses | tenantId, période | Engagé, payé, annulé distincts | CP:BF-08 / V1 |
| ESF-190 | Q | Générer un état de rapprochement mensuel | tenantId, période | Totaux auditables et versionnés | CP:BF-08 / V1 |
| ESF-191 | C | Configurer les préférences de notification | userId, type, canal | Consentement et désinscription effectifs | CP:BF-12 / V1 |

## 21. Résilience, exploitation et reprise

Prouver le bon fonctionnement en cas de panne. — Responsable proposé : Équipe technique + domaines

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-192 | Q | Lire l'état de santé de chaque service | service, liveness, readiness | Contrôle de dépendances documenté | CP:BF-12 / V0 |
| ESF-193 | J | Sauvegarder les bases et configurations critiques | service, périodicité | Sauvegarde cohérente et vérifiée | CP:BF-12 / V0 |
| ESF-194 | J | Restaurer un environnement de test | backupId, date | RTO/RPO mesurés, pas seulement annoncés | CP:BF-12 / V1 |
| ESF-195 | J | Simuler une panne pendant un paiement | paymentId, point de défaillance | Aucun double débit, commande réconciliée | CP:BF-09 / V0 |
| ESF-196 | J | Simuler un rejeu massif d'événements | eventId, repetitions | Aucune double dépense ni double stock | CP:BF-07 / V0 |
| ESF-197 | J | Mesurer les performances p95 | endpoint, charge, métriques | SLO p95 justifié par test reproductible | CP:BF-12 / V1 |
| ESF-198 | J | Vérifier la compatibilité de versions API | service, version | Tests de non-régression passants | CP:BF-12 / V0 |
| ESF-199 | Q | Consulter les échecs de synchronisation | module, période, correlationId | Erreurs retrouvables sans fuite de secrets | CP:BF-12 / V0 |
| ESF-200 | C | Déclencher arrêt contrôlé d'une fonction IA | module, motif | Parcours métier continue en mode déterministe | CP:BF-11 / V2 |

## 22. Gouvernance, recettes et arbitrages

Les critères deviennent des preuves, pas des promesses. — Responsable proposé : MOA/MOE

| ID | T | Opération | Accès / paramètres | Invariant ou preuve | Statut/lot |
|---|---|---|---|---|---|
| ESF-201 | Q | Consulter la matrice BF → opérations QBD | BF-01..BF-12 | Chaque BF a des opérations et tests associés | EX:BF-12 / V0 |
| ESF-202 | C | Valider une décision d'architecture | décision, responsable, date | Rationale et conséquences conservés | CP:BF-12 / V0 |
| ESF-203 | C | Approuver un contrat inter-service | OpenAPI/schema, version | Contract tests approuvés par les équipes concernées | CP:BF-12 / V0 |
| ESF-204 | Q | Consulter le statut de conformité d'un BF | BF, tests, résultats | Preuves et défauts classés | CP:BF-12 / V0 |
| ESF-205 | J | Exécuter la recette intégrée de bout en bout | panier, commande, paiement, dépense | Piste d'audit corrélée et montants cohérents | CP:BF-12 / V0 |
| ESF-206 | J | Exécuter une recette d'isolation multi-tenant | comptes A/B, ressources | Tous les accès croisés sont refusés | CP:BF-02 / V0 |
| ESF-207 | C | Prononcer le Go/No-Go de démonstration | scénarios, risques, preuves | Démonstration annoncée réaliste et honnête | CP:BF-12 / V0 |
| ESF-208 | A | Arbitrer MVP réalisable et versions futures | charge, dépendances, 12 BF | Lots validés avec responsabilités | AR:BF-12 / AR |
| ESF-209 | A | Clarifier le pouvoir d'arbitrage MOA/Yowyob | décision produit, propriété, API | Validation explicite, rôles non confondus | AR:BF-12 / AR |
