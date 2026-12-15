---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="triangle-alert" /> La gestion des risques dans le cloud
<ais />

## <RdIcon name="split" /> Les spécificités de l'analyse de risques dans le cloud

Dans le cloud, la gestion des risques suit le **modèle de responsabilité partagée** : le fournisseur prend en charge une partie des risques, d'autant plus grande qu'on va de l'IaaS vers le SaaS. Mais **le client reste toujours propriétaire du risque** : c'est lui qui en répond devant sa direction, ses clients et les autorités.

Le principe vaut aussi pour un **cloud privé** : une équipe interne joue alors le rôle du fournisseur, avec des SLA et des procédures internes.

La **tolérance au risque** est fixée par la **direction**. Elle varie selon la **criticité des actifs** : chaque évaluation doit être adaptée aux exigences de l'actif concerné, plutôt que généralisée à tout le système d'information.

### 🧩 Selon le modèle de service

| **Modèle** | **Ce que le client contrôle** | **Leviers de gouvernance** |
| --- | --- | --- |
| **SaaS** | Peu de chose : la visibilité se limite à l'**interface** de l'application | Surtout le **contrat**. Les petits fournisseurs négocient plus volontiers, mais ont souvent moins de moyens de sécurité |
| **PaaS** | Plus de contrôle, grâce à des **API** riches qui permettent aussi de vérifier les SLA | Contrats peu négociables : vérifier qu'ils couvrent les besoins de gouvernance |
| **IaaS** | Presque tout ce qui est au-dessus de l'hyperviseur | Gestion proche d'un data center classique ; la différence porte sur la **couche d'orchestration** (console, API) et la **centralisation** des contrôles |

### 🏢 Selon le modèle de déploiement

- **Cloud public** : la gouvernance du client est **limitée**. Le fournisseur gère l'infrastructure, et les contrats sont **peu négociables**, à cause de l'architecture **mutualisée** *(multi-tenant)*. C'est comme confier un colis à un transporteur : on accepte ses conditions, sans décider de son organisation interne. Si la négociation échoue, il faut changer de fournisseur ou compenser par d'autres mesures.
- **Cloud privé hébergé** : le service se limite à ce que prévoit le contrat. Contrairement aux fournisseurs publics, qui font évoluer leurs services en permanence, il faut **imposer par contrat** la mise à jour régulière de la plateforme.
- **Cloud privé interne** : la gouvernance repose sur des **SLA internes** et une **refacturation** aux utilisateurs.
- **Cloud hybride** : la gouvernance combine les contrôles du fournisseur et les accords internes, et doit tenir compte des **deux environnements**.
- **Cloud communautaire** : partagé entre plusieurs organisations, il demande une gouvernance **par consensus** : outils, contrats, partage des coûts, procédure de **sortie d'un membre**.

> 💡 Le choix entre public et privé est souvent un **compromis** : le public apporte des **économies d'échelle**, le privé une **personnalisation** complète, à un coût plus élevé.

## <RdIcon name="clipboard-list" /> Évaluer un fournisseur

La CSA recommande cinq étapes pour évaluer un fournisseur cloud :

1. **Obtenir sa documentation** (politiques, rapports d'audit, CAIQ) ;
2. **Analyser son programme de sécurité** ;
3. **Vérifier sa conformité** légale et réglementaire ;
4. **Évaluer l'adéquation** de ses services à vos besoins ;
5. **Examiner le profil de l'entreprise** : santé financière, stabilité, réputation, partenaires.

Le **risque résiduel** qui reste après l'évaluation peut être réduit par **vos propres mesures**, comme le chiffrement côté client. Leur mise en œuvre dépend du fournisseur, du service et du modèle de déploiement.

## <RdIcon name="workflow" /> Le processus ISO/IEC 27005

L'**ISO/IEC 27005:2022** est le guide de **gestion des risques en sécurité de l'information**. Elle s'appuie sur l'ISO 27001, qui impose une approche par les risques, et s'applique à toute organisation, et donc au cloud.

![Processus de gestion des risques selon l'ISO/IEC 27005 : contexte, appréciation (identification, analyse, évaluation), traitement, acceptation, avec communication et surveillance en continu](../img/iso27005-processus.svg)

### 🛣️ 1. Établir le contexte

Avant toute analyse, quelques questions essentielles :

- quelle est la **classification** et la **criticité** des données ?
- **où** les données seront-elles traitées ?
- le contrat est-il **standard** ou **personnalisé** ?
- quelles **normes de sécurité** et quelle **architecture** ?
- quelle est la sécurité de la **chaîne d'approvisionnement** (sous-traitants du fournisseur) ?
- quel est le **périmètre** de l'évaluation, et qui la mène ?

### 👁️ 2. Identifier les risques

Il s'agit de repérer ce qui menace la stratégie et la sécurité du système cloud, au regard des exigences opérationnelles, de performance et de confidentialité. Quelques risques typiques :

- une attaque par **déni de service** (DDoS) ;
- une **fuite de données** ;
- une **non-conformité** réglementaire ;
- des **SLA** inadaptés ;
- des **compétences cloud** insuffisantes en interne ;
- des **mesures de sécurité** inadéquates.

### 🔎 3. Analyser les risques

Chaque risque est estimé selon deux critères : sa **gravité** (l'impact s'il se réalise) et sa **vraisemblance** (la probabilité qu'il se réalise). Dans le cloud, la vraisemblance dépend des **menaces**, des **vulnérabilités** et de leur exploitabilité.

On s'appuie sur des **échelles**, définies à l'avance. Par exemple :

| **Gravité** | **Description** |
| --- | --- |
| **1 – Mineure** | Impact négligeable, sans conséquence durable |
| **2 – Significative** | Perturbation limitée, surmontable sans difficulté majeure |
| **3 – Grave** | Dégradation importante de l'activité, coûts élevés, atteinte à l'image |
| **4 – Critique** | Mise en danger de l'organisation : arrêt d'activité, sanctions lourdes |

| **Vraisemblance** | **Description** |
| --- | --- |
| **1 – Minime** | Peu probable : n'est jamais arrivé, scénario très difficile à réaliser |
| **2 – Significative** | Possible, sans être attendue |
| **3 – Forte** | Probable : déjà observé, ou facile à réaliser |
| **4 – Maximale** | Quasi certaine, ou déjà en cours |

### ⚖️ 4. Évaluer les risques

En croisant gravité et vraisemblance, on obtient le **niveau de risque**. On le compare ensuite aux **critères d'acceptation** fixés par la direction, pour décider si le risque est acceptable ou s'il faut le traiter.

![Matrice des risques : la vraisemblance en ordonnée, la gravité en abscisse, et le niveau de risque de faible à critique](../img/matrice-risque.svg)

### 🤜 5. Traiter les risques

Le traitement vise d'abord les **risques majeurs**, pour les ramener à un **niveau acceptable** par des plans d'action ciblés. L'ISO 27005 et la CSA proposent **quatre options** :

| **Option** | **Principe** | **Exemple dans le cloud** |
| --- | --- | --- |
| **Réduire** | Mettre en place des mesures de sécurité | Chiffrement, MFA, CSPM, formation des équipes |
| **Partager** | Transférer une partie du risque à un tiers | Clauses de SLA avec pénalités, **assurance cyber** |
| **Maintenir** *(accepter)* | Garder le risque, quand les mesures coûteraient plus que le risque lui-même | Accepter une courte indisponibilité d'un service non critique, sous surveillance |
| **Refuser** *(éviter)* | Renoncer à l'activité à risque | Ne pas héberger certaines données sensibles chez un fournisseur non qualifié |

Après traitement, on calcule le **risque résiduel**, qui doit être formellement **accepté** par la direction.

### 🎥 6. Surveiller et revoir

La gestion des risques est un **cycle continu** : on évalue régulièrement l'efficacité des mesures, on documente les changements, et on surveille l'évolution des risques. Tout au long du processus, on **communique** avec les parties prenantes.

## <RdIcon name="book-check" /> Les référentiels de mesures pour le cloud

Pour choisir ses mesures de sécurité, plusieurs référentiels sont adaptés au cloud :

| **Référentiel** | **Apport** |
| --- | --- |
| **ISO/IEC 27001:2022** et **27002** | Mesures de sécurité générales, applicables au cloud |
| **ISO/IEC 27017** et **27018** | Mesures propres au cloud et aux données personnelles |
| **CSA** : Security Guidance et **CCM** | Bonnes pratiques et mesures dédiées au cloud |
| **NIST SP 800-53** et **SP 800-144** | Catalogue de mesures et lignes directrices pour le cloud public |
| **ENISA** : EUCS | Futur schéma européen de certification du cloud |
| **ANSSI** : SecNumCloud | Qualification française des services cloud |
| **CIS Benchmarks** | Configurations sécurisées par plateforme |
| **AICPA SOC 2** | Rapports d'audit sur les contrôles de sécurité |

Les grands fournisseurs affichent la liste des certifications et attestations qu'ils détiennent :

![Extrait des programmes de conformité d'AWS](../img/aws-certifications.png)

## <RdIcon name="clipboard-check" /> À retenir

- Le fournisseur porte une partie des risques, mais **le client reste propriétaire du risque**.
- Plus on va vers le **SaaS** et le **cloud public**, moins on contrôle : le **contrat** devient le principal levier.
- On évalue un fournisseur sur sa **documentation**, son **programme de sécurité**, sa **conformité**, son **adéquation** aux besoins et sa **solidité**.
- L'**ISO 27005** structure le processus : **contexte**, **identification**, **analyse**, **évaluation**, **traitement**, **surveillance**.
- Le niveau de risque croise **gravité** et **vraisemblance**.
- Quatre options de traitement : **réduire**, **partager**, **maintenir**, **refuser**.
