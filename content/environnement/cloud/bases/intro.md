---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="cloud" /> Introduction au Cloud Computing
<ais />

## <RdIcon name="history" /> Aux origines : Amazon EC2

Le cloud computing moderne naît en **août 2006**, avec la version bêta d'**Amazon EC2** *(Elastic Compute Cloud)*. Ce service web fournit une **capacité de calcul** à la demande, sécurisée et flexible, pour simplifier l'accès des développeurs aux ressources informatiques. Une interface unique permet de gérer ses serveurs sans jamais toucher au matériel.

EC2 poursuit trois objectifs :

- **optimiser** la gestion des ressources pour les développeurs ;
- **simplifier** l'accès aux ressources informatiques ;
- **adapter** les ressources aux besoins, à la hausse comme à la baisse.

De nouveaux types d'instances arrivent en 2007-2008. En 2008, Amazon ajoute des fonctions devenues incontournables : **adresses IP statiques**, **zones de disponibilité**, choix du noyau et stockage persistant avec **EBS** *(Elastic Block Store)*. Aujourd'hui, EC2 propose plusieurs centaines de types d'instances.

## <RdIcon name="scale" /> Avantages et contraintes du cloud

### ✅ Les avantages

| **Avantage** | **Ce que cela apporte** |
| --- | --- |
| **Budget maîtrisé** | Paiement à l'usage, moins de coûts d'infrastructure et de maintenance |
| **Expérience utilisateur** | Accès rapide et sécurisé aux services |
| **Stockage quasi illimité** | Capacité extensible selon les besoins |
| **Accès simplifié** | Partout, tout le temps, depuis n'importe quel appareil |
| **Sécurité des données** | Chiffrement et contrôle d'accès avancés |
| **Big Data** | Outils d'analyse de données massives accessibles et économiques |
| **Applications cloud natives** | Développement et tests simplifiés, forte évolutivité |
| **RGPD** | Garanties juridiques et de conformité proposées par les fournisseurs |

### 🟥 Les contraintes

Migrer vers le cloud reste un projet à préparer. Les principaux points de vigilance :

- **Coût initial** : investissement de départ et modèle de tarification à évaluer ;
- **Sécurité** et **conformité** : protection des données sensibles, respect des réglementations ;
- **Continuité** : gestion des interruptions de service ;
- **Compatibilité** et **intégration** : adaptation des applications et de l'existant ;
- **Conduite du changement** : formation et adhésion des équipes ;
- **Performance** : maîtrise de la latence ;
- **Relation fournisseur** et **réversibilité** : pouvoir changer de prestataire ;
- **Gestion des accès** : identités et droits dans un environnement externalisé.

Ces contraintes varient d'une entreprise à l'autre : une **planification minutieuse** est la clé d'une migration réussie.

## <RdIcon name="landmark" /> La définition du NIST

Le **NIST** *(National Institute of Standards and Technology)* donne la définition de référence, dans sa publication [SP 800-145](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-145.pdf) : le cloud computing permet d'accéder **via le réseau** à un ensemble de **ressources informatiques partagées** (réseaux, serveurs, stockage, applications), qui se déploient rapidement avec un **minimum de gestion**.

Le modèle repose sur **cinq caractéristiques essentielles**, **trois modèles de service** et **quatre modèles de déploiement**.

![Le modèle NIST : 5 caractéristiques essentielles, 3 modèles de service et 4 modèles de déploiement](../img/nist-modele.svg)

### ✋ Les cinq caractéristiques essentielles

1. **Libre-service à la demande** : le client gère ses ressources lui-même, sans intervention du fournisseur.
2. **Large accès réseau** : les services sont accessibles par des mécanismes standards, depuis tout type d'appareil (ordinateur, tablette, smartphone).
3. **Mise en commun des ressources** : les ressources physiques sont partagées entre plusieurs clients.
4. **Élasticité rapide** : les ressources s'adaptent automatiquement à la demande.
5. **Service mesurable** : l'utilisation est mesurée, contrôlée et facturée selon la consommation réelle.

### 🏘️ L'architecture multi-locataire

La mise en commun des ressources s'appuie sur une architecture **multi-locataire** *(multitenant)*, définie notamment par la norme **ISO/IEC 17788:2014** : une même instance d'application ou d'infrastructure sert **plusieurs clients** (les locataires), dont les données restent **isolées**.

| **Point clé** | **Description** |
| --- | --- |
| **Partage** | Mutualisation des ressources, donc des coûts |
| **Isolation** | Séparation stricte des données entre clients |
| **Évolutivité** | Allocation dynamique des ressources |
| **Personnalisation** | Configuration propre à chaque client |
| **Maintenance** | Mises à jour centralisées |
| **Sécurité** | Gestion des accès distincte pour chaque client |

Ce modèle est au cœur des offres **PaaS** et **SaaS**. Il apporte efficacité et économies d'échelle, mais impose des mécanismes **robustes d'isolation** pour garantir la confidentialité et l'intégrité des données de chaque locataire.

## <RdIcon name="layers" /> Les modèles de service

### 🏰 Point de départ : l'architecture traditionnelle

Dans une architecture **sur site** *(on-premise)*, l'entreprise possède et gère **toutes les couches** d'un serveur, du matériel jusqu'aux applications :

- **le matériel** : capacité de calcul, réseau et stockage ;
- **l'infrastructure** : hyperviseur, systèmes virtualisés ou conteneurs ;
- **la plateforme** : système d'exploitation, middleware et environnement d'exécution ;
- **les applications** et leurs **données**.

Les modèles de service cloud se définissent par rapport à ce schéma : chacun **délègue au fournisseur** une partie de ces couches. Plus on se rapproche du SaaS, plus le fournisseur prend de responsabilités.

![Répartition des responsabilités entre client et fournisseur selon le modèle : sur site, IaaS, PaaS et SaaS](../img/responsabilites-modeles.svg)

> 💡 Les modèles s'empilent : un service de niveau supérieur (une plateforme, un logiciel) est souvent construit sur un autre service cloud de niveau inférieur.

> 🚕 ***L'analogie du transport***
>
> Posséder sa voiture, c'est le **sur site** : on gère tout. La **location** correspond à l'**IaaS** : le véhicule est fourni, mais on conduit et on choisit l'itinéraire. Le **VTC avec chauffeur** évoque le **PaaS** : on indique seulement la destination. Le **taxi partagé ou le bus**, c'est le **SaaS** : on consomme un service prêt à l'emploi.

### 🏗️ IaaS : Infrastructure as a Service

L'**IaaS** fournit à la demande les **ressources informatiques de base** (machines virtuelles, réseau, stockage) via Internet. Le client dispose d'une infrastructure flexible et évolutive **sans gérer le matériel**, mais reste responsable du système d'exploitation et de tout ce qui tourne dessus.

| ✅ **Avantages** | 🟥 **Contraintes** |
| --- | --- |
| Ressources ajustées rapidement | Adaptation des applications existantes |
| Pas d'investissement matériel | Protection des données dans le cloud |
| Contrôle total de l'infrastructure virtuelle | Intégration avec le réseau existant |
| Déploiement accéléré | Latence et bande passante |
| Maintenance matérielle assurée par le fournisseur | Montée en compétence des équipes |

*Exemples : Amazon EC2, Azure Virtual Machines, Google Compute Engine.*

### 🛠️ PaaS : Platform as a Service

Le **PaaS** fournit une **plateforme complète de développement** : système d'exploitation, bases de données, middleware, environnement d'exécution. Les développeurs se concentrent sur leur code, sans gérer l'infrastructure.

> 📖 ***Middleware*** 
>
> Un **middleware** (ou intergiciel) est un logiciel intermédiaire qui fait communiquer des applications entre elles grâce à des composants standardisés, indépendamment de l'infrastructure sous-jacente (serveur d'applications, bus de messages…).

| ✅ **Avantages** | 🟥 **Limites** |
| --- | --- |
| Développement et déploiement accélérés | Dépendance au fournisseur (*lock-in*) |
| Infrastructure masquée | Configuration moins personnalisable |
| Pas d'investissement en infrastructure | Exigences de sécurité spécifiques difficiles à couvrir |
| Connexion simple aux autres services | Migration des données à prévoir |
| Mise à l'échelle automatique | Intégration avec l'existant |

*Exemples : Heroku, Google App Engine, Azure App Service.*

### 📱 SaaS : Software as a Service

Le **SaaS** donne accès à un **logiciel complet**, géré de bout en bout par le fournisseur (maintenance, mises à jour, infrastructure). Il s'adresse surtout aux **utilisateurs finaux**. Exemple : un CRM en ligne permet de gérer ses contacts sans jamais se soucier du serveur.

| ✅ **Avantages** | 🟥 **Contraintes** |
| --- | --- |
| Accessible partout via Internet | Personnalisation limitée |
| Mises à jour automatiques | Dépendance au fournisseur |
| Abonnement au coût prévisible | Protection des données confiées |
| Ajustement facile du nombre d'utilisateurs | Intégration avec l'existant |
| Gestion technique déléguée | Gestion des droits des utilisateurs |

*Exemples : Microsoft 365, Google Workspace, Salesforce.*

### 📚 Deux modèles spécialisés : CaaS et FaaS

**CaaS** *(Container as a Service)* : le fournisseur gère l'**orchestration**, le réseau et la surveillance des **conteneurs**, ces unités légères qui embarquent une application et ses dépendances.

- *Usage* : applications conteneurisées.
- *Exemples* : Kubernetes managé (Amazon EKS, Google GKE, Azure AKS), Google Cloud Run, AWS Fargate.
- *Facturation* : selon les ressources consommées, parfois avec un coût de gestion du cluster.

**FaaS** *(Function as a Service)* : on exécute des **fonctions isolées**, déclenchées par des **événements**, sans aucune infrastructure à gérer. C'est le cœur du **serverless**.

- *Caractéristiques* : exécution à la demande, mise à l'échelle automatique, seul le code compte, paiement à l'usage.
- *Exemples* : AWS Lambda, Azure Functions, Google Cloud Functions.
- *Facturation* : selon la mémoire et le temps de calcul, avec une granularité de 1 ms à 1 s selon les fournisseurs, et un quota d'appels gratuits.

![Les plateformes « as a Service » et des exemples de solutions auto-hébergées ou hébergées](../img/plateformes-as-a-service.svg)

## <RdIcon name="cloud-upload" /> Les modèles de déploiement

Le NIST définit **quatre modèles de déploiement**, qui décrivent **qui** peut utiliser le cloud et **qui** le gère.

![Les quatre modèles de déploiement : public, privé, communautaire et hybride](../img/modeles-deploiement.svg)

### 👐 Le cloud public

Un fournisseur tiers propose ses services sur Internet, **à tous**, gratuitement ou contre paiement. Il assure entièrement la gestion et la maintenance. Les serveurs, **partagés entre clients**, sont hébergés dans ses centres de données. Ce modèle supprime les coûts d'infrastructure sur site et offre un déploiement rapide, à très grande échelle.

- Accessible au public ;
- géré par un fournisseur tiers (AWS, Microsoft, Google…) ;
- économies d'échelle et coûts partagés.

### 🔐 Le cloud privé

Les services sont **réservés à une seule organisation**, via Internet ou un réseau interne. Le cloud privé garde les atouts du public (libre-service, évolutivité) avec **plus de contrôle** et de personnalisation : il convient aux secteurs soumis à de fortes exigences de conformité. En contrepartie, il **coûte plus cher** et reste à la charge du service informatique, comme un centre de données traditionnel.

- Utilisé exclusivement par une organisation ;
- géré par l'organisation elle-même ou par un tiers ;
- meilleure maîtrise de la sécurité et de la personnalisation.

### 👥 Le cloud communautaire

Plusieurs organisations **aux besoins communs** (sécurité, conformité, mission) partagent la même infrastructure. Son fonctionnement est proche du cloud privé.

- Partagé entre organisations aux intérêts communs ;
- géré en interne ou par un tiers ;
- facilite la collaboration.

### 💡 Le cloud hybride

Le cloud hybride **combine** un cloud public et un cloud privé ou communautaire, avec partage de données et d'applications entre eux. On garde les applications **critiques** dans le privé, et on confie les tâches **non sensibles** ou les pics de charge au public. On profite ainsi de la souplesse du public et du contrôle du privé, tout en optimisant les coûts.

- Combinaison de deux modèles ou plus ;
- portabilité des applications et des données ;
- flexibilité face à des besoins changeants.

### 📋 Synthèse

| | **Géré par** | **Détenu par** | **Situé** | **Utilisé par** |
| --- | --- | --- | --- | --- |
| **Public** | Fournisseur | Fournisseur | Hors site (chez le fournisseur) | Consommateurs non fiables |
| **Privé / communautaire** | Client **ou** fournisseur | Client **ou** fournisseur | Sur site **ou** hors site | Consommateurs fiables |
| **Hybride** | Client **et** fournisseur | Client **et** fournisseur | Sur site **et** hors site | Fiables et non fiables |

- **La gestion** couvre la gouvernance, l'exploitation, la sécurité et la conformité.
- **L'infrastructure** désigne les éléments physiques : locaux, réseau, serveurs, stockage.
- **Les consommateurs fiables** font partie du cadre juridique et contractuel de l'organisation (salariés, prestataires, partenaires) : ce sont ses **parties prenantes**. Les consommateurs **non fiables** peuvent être autorisés à utiliser certains services, mais ne font pas partie de l'organisation.

## <RdIcon name="clipboard-check" /> À retenir

- **Cloud computing (NIST)** : accès réseau à des ressources partagées, déployées rapidement avec un minimum de gestion. **5 caractéristiques** (libre-service, accès réseau, mise en commun, élasticité, service mesuré), **3 modèles de service**, **4 modèles de déploiement**.
- **Multi-locataire** : plusieurs clients partagent la même infrastructure, avec des données isolées.
- **IaaS** : le fournisseur gère le matériel et la virtualisation, le client gère l'OS et tout ce qui est au-dessus. **PaaS** : le client ne gère que ses applications et ses données. **SaaS** : le client consomme un logiciel prêt à l'emploi.
- **CaaS** (conteneurs managés) et **FaaS** (fonctions déclenchées par événements, serverless) complètent ces modèles.
- **Public**, **privé**, **communautaire** et **hybride** se distinguent par qui utilise, gère, détient et héberge l'infrastructure.
