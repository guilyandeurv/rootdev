---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-azure" /> Microsoft Azure
<ais />

## <RdIcon name="globe" /> Présentation

**Microsoft Azure** est la plateforme cloud de Microsoft, lancée en **2010**. Elle couvre le calcul, le stockage, les bases de données, le réseau, l'intelligence artificielle, l'analytique et l'IoT, avec des data centers dans le monde entier.

Ses cinq atouts majeurs :

1. **Présence mondiale** : des data centers sur tous les continents, pour une montée en charge internationale ;
2. **Catalogue très large** : plus de 200 produits (IaaS, PaaS, bases de données, IA, DevOps) ;
3. **Hybridation** : intégration poussée entre cloud et infrastructure sur site, avec Windows Server, Linux et les conteneurs ;
4. **Sécurité et conformité** : chiffrement des données, nombreuses certifications ;
5. **Tarification souple** : paiement à l'usage, réservations ou plans d'économies.

## <RdIcon name="map" /> Régions et zones de disponibilité

Une **région Azure** est une zone géographique qui regroupe des data centers Microsoft. Les régions sont réparties en grandes **géographies** : Amériques, Europe, Asie-Pacifique, Moyen-Orient et Afrique.

Chaque région compte en général **trois zones de disponibilité** indépendantes, chacune avec sa propre alimentation, son refroidissement et son réseau. Une panne dans une zone n'arrête donc pas toute la région.

Beaucoup de régions sont aussi associées en **paires de régions**, éloignées l'une de l'autre, dans la même géographie : *East US et West US*, *North Europe et West Europe*, *France Centre et France Sud*. En cas de sinistre majeur, Microsoft priorise la reprise d'une région de chaque paire, et certaines réplications (comme le stockage géoredondant) s'appuient sur elles. Les régions les plus récentes n'ont pas toujours de paire : elles misent sur leurs zones de disponibilité.

![Deux régions Azure appairées, France Centre et France Sud, chacune avec trois zones de disponibilité indépendantes](../img/azure-regions.svg)

Bien choisir sa région, c'est assurer :

- la **haute disponibilité**, en répartissant les ressources ;
- le **respect des réglementations** sur la localisation des données ;
- la **disponibilité des services** voulus : tous ne sont pas proposés partout.

Pour plus d'informations : [les géographies Azure](https://azure.microsoft.com/fr-fr/explore/global-infrastructure/geographies/).

## <RdIcon name="cpu" /> Les services de calcul

### 💻 Azure Virtual Machines

Une **machine virtuelle Azure** est un serveur virtuel Windows ou Linux dans le cloud. Elle offre le maximum de contrôle :

- de nombreuses **tailles** disponibles ;
- la **haute disponibilité** par répartition de charge ou sur plusieurs zones ;
- des **images** préconfigurées ou personnalisées ;
- plusieurs types de **disques managés** (Standard HDD, Standard SSD, Premium SSD…).

| **Famille** | **Séries** | **Usage** |
| --- | --- | --- |
| **Usage général** | B, D | Applications courantes, serveurs web, développement |
| **Calcul optimisé** | F | Fort besoin processeur |
| **Mémoire optimisée** | E, M | Bases de données, analyse en mémoire |
| **Stockage optimisé** | L | Accès disque intensif |
| **GPU** | N (NC, ND, NV) | Rendu graphique, apprentissage automatique |
| **Calcul haute performance** | H | Simulations, calcul scientifique |

Une VM se déploie depuis le **portail Azure** (interface graphique) ou en ligne de commande (**Azure CLI**, PowerShell), ce qui permet de l'automatiser. **Azure Monitor** surveille ses performances et ses journaux, et les **Virtual Machine Scale Sets** ajustent automatiquement le nombre de VM selon la charge.

Cas d'usage : héberger des applications, créer rapidement des environnements de développement et de test, **migrer** des serveurs existants vers le cloud.

### 📱 Azure App Service

**Azure App Service** est une plateforme managée (**PaaS**) pour héberger des **applications web, des API et des backends mobiles**, sans gérer de serveur.

- **Langages** : .NET, Java, Node.js, Python, PHP…
- **Déploiement continu** depuis GitHub ou Azure DevOps ;
- **Mise à l'échelle automatique** selon le trafic, et **emplacements de déploiement** *(slots)* pour basculer de version sans interruption ;
- **Intégration** native aux bases de données, au cache et au stockage Azure ;
- **Sécurité** : authentification intégrée, gestion des certificats TLS.

### ⛴️ Azure Kubernetes Service (AKS)

**AKS** est le service **Kubernetes managé** d'Azure. Microsoft gère le plan de contrôle : on se concentre sur ses applications.

- **Gestion automatisée** : création rapide du cluster, mises à jour de Kubernetes et des nœuds ;
- **Intégration Azure** : authentification par Microsoft Entra ID, supervision par Azure Monitor, Azure Policy ;
- **Performance** : mise à l'échelle automatique, haute disponibilité sur plusieurs zones ;
- **DevOps** : pipelines CI/CD, déploiement avec **Helm**.

AKS fait tourner des conteneurs **Linux et Windows** dans le même cluster, pour des applications avec ou sans état.

## <RdIcon name="hard-drive" /> Le stockage

### 🗳️ Les services d'un compte de stockage

Un **compte de stockage** Azure regroupe quatre services de données :

| **Service** | **Type de données** | **Exemples d'usage** |
| --- | --- | --- |
| **Blob Storage** | Objets non structurés | Images, vidéos, sauvegardes, fichiers statiques d'un site |
| **Table Storage** | NoSQL clé-attribut | Données de capteurs IoT, accès rapide à faible latence |
| **Azure Files** | Partages de fichiers (SMB, NFS) | Dossiers partagés entre VM ou entre applications |
| **Queue Storage** | Messages | Communication asynchrone entre composants, tâches en arrière-plan |

Le choix dépend de la façon dont on accède aux données, et du compromis entre coût et performance.

### 💽 Azure Disk Storage

**Azure Disk Storage** fournit les **disques managés**, persistants, des machines virtuelles :

- **Premium SSD** (et Premium SSD v2, Ultra Disk) : hautes performances, faible latence, pour les bases de données critiques et les charges intensives ;
- **Standard SSD** : bon équilibre entre performance et coût ;
- **Standard HDD** : option économique pour les charges peu exigeantes.

Azure gère l'infrastructure et la disponibilité des disques. Les **instantanés** *(snapshots)* et la réplication vers une autre région protègent les données.

### 🗂️ Azure Blob Storage

**Azure Blob Storage** est le service de **stockage objet** d'Azure, l'équivalent d'Amazon S3. Il existe trois types de blobs :

- **blob de blocs** : pour les fichiers et les gros volumes, comme le streaming média ;
- **blob de pages** : pour les disques virtuels, avec des lectures et écritures aléatoires ;
- **blob d'ajout** *(append)* : pour les ajouts séquentiels, comme des journaux.

Il propose le **versionnage**, les **niveaux d'accès** (chaud, froid, archive) et la **délégation d'accès temporaire** par signature d'accès partagé (**SAS**). Il s'intègre aussi à un CDN pour diffuser le contenu à grande échelle.

## <RdIcon name="network" /> Le réseau

### 🌐 Azure Virtual Network

**Azure Virtual Network** (VNet) crée des **réseaux privés** dans Azure, l'équivalent du VPC d'AWS :

- **isolation** logique des ressources, et connexion sécurisée avec les réseaux sur site (VPN, ExpressRoute) ;
- **adressage IP** personnalisé et découpage en **sous-réseaux** ;
- communication entre réseaux virtuels par **peering** ;
- filtrage du trafic par les **groupes de sécurité réseau** (**NSG**), selon les adresses IP, les ports et les protocoles ;
- services intégrés : Azure Load Balancer, Azure DNS, Azure Firewall.

Usages courants : séparer les couches d'une application **multi-tiers**, relier des **agences** par VPN.

### 📶 Load Balancer et Application Gateway

| | **Azure Load Balancer** | **Azure Application Gateway** |
| --- | --- | --- |
| **Couche OSI** | 4 (transport) | 7 (application) |
| **Protocoles** | TCP et UDP | HTTP et HTTPS |
| **Répartition** | Selon l'adresse IP et le port | Selon l'URL, les en-têtes HTTP, la session |
| **Fonctions** | Sondes de santé, répartition multizone | Terminaison TLS, compression, affinité de session, **WAF** intégré |
| **Usage type** | Répartir tout type de trafic entre des VM | Publier et protéger des applications web |

## <RdIcon name="database" /> Les bases de données

### 📲 Azure SQL Database

**Azure SQL Database** est une base **relationnelle** managée, fondée sur le moteur SQL Server. Pas de serveur à maintenir : correctifs, mises à niveau et **sauvegardes** sont automatiques.

- **Évolutivité** : les ressources s'ajustent à la charge, verticalement comme horizontalement ;
- **Disponibilité** : réplication géographique ;
- **Sécurité** : chiffrement, authentification avancée.

Deux modèles de déploiement : la **base unique**, avec ses propres ressources, et le **pool élastique**, où plusieurs bases se partagent un ensemble de ressources.

### 🛰️ Azure Cosmos DB

**Azure Cosmos DB** est une base **NoSQL multimodèle**, distribuée dans le monde entier :

- **modèles de données** : documents, clé-valeur, graphes, colonnes ;
- **distribution mondiale** : les données sont répliquées dans les régions choisies ;
- **faible latence** et **haute disponibilité** ;
- **cinq niveaux de cohérence**, du plus strict au plus souple, selon le besoin ;
- chiffrement et authentification.

Usages : applications web et mobiles à forte croissance, **IoT**, analyse en temps réel.

## <RdIcon name="shield-check" /> La sécurité

### 🔐 Les principaux services

| **Service** | **Rôle** |
| --- | --- |
| **Microsoft Defender for Cloud** *(ex-Azure Security Center)* | Posture de sécurité (CSPM) et protection des charges de travail (CWPP) : visibilité, recommandations, alertes |
| **Microsoft Entra ID** *(ex-Azure Active Directory)* | Identités et accès |
| **Microsoft Sentinel** *(ex-Azure Sentinel)* | SIEM et SOAR cloud : collecte et analyse centralisées des événements de sécurité |
| **Azure Firewall** | Pare-feu réseau managé, avec filtrage avancé |
| **Azure Key Vault** | Coffre-fort pour les secrets, les clés de chiffrement et les certificats |
| **Azure DDoS Protection** | Protection contre les attaques par déni de service distribué |

Certains de ces services, comme Defender for Cloud et Sentinel, surveillent aussi d'autres clouds (AWS, GCP) et l'infrastructure sur site.

### 🛂 Microsoft Entra ID

**Microsoft Entra ID** est le service d'**identité** cloud de Microsoft. Il authentifie les utilisateurs et contrôle leurs accès aux applications cloud et sur site.

- **Authentification multifacteur** : notification push, code, clé de sécurité FIDO2… ;
- **Gestion des identités** : utilisateurs et groupes, synchronisés avec l'Active Directory local (Entra Connect) ;
- **Authentification unique** (SSO) : une seule connexion pour des milliers d'applications ;
- **Contrôle d'accès** : autorisations fines et **accès conditionnel** (selon l'utilisateur, l'appareil, le lieu, le risque).

Il gère aussi la collaboration avec des **partenaires** (B2B) et les identités des **clients** d'une application (Entra External ID), et fournit l'identité unique de **Microsoft 365**.

> 💡 Entra ID n'est pas un Active Directory dans le cloud : il ne gère ni GPO ni authentification Kerberos classique. Les deux se complètent dans les environnements hybrides.

## <RdIcon name="wallet" /> Tarification et support

### 💳 Les modèles de tarification

- **Paiement à l'usage** : on paie les ressources consommées ;
- **Réservations** : engagement sur 1 ou 3 ans contre une remise importante ;
- **Plans d'économies** *(Savings Plans)* : engagement de dépense horaire sur 1 ou 3 ans ;
- **Azure Hybrid Benefit** : réutiliser ses licences Windows Server et SQL Server existantes.

Le [calculateur de prix Azure](https://azure.microsoft.com/fr-fr/pricing/calculator/) estime le coût d'une architecture.

### 🆘 Les plans de support

| **Plan** | **Contenu** |
| --- | --- |
| **Basic** | Inclus : documentation, forums, support facturation |
| **Developer** | Support technique par e-mail en heures ouvrées, pour les tests |
| **Standard** | Support 24 h/24 et 7 j/7 par e-mail et téléphone |
| **Professional Direct** | Réponse plus rapide, assistance proactive |
| **Unified** *(ex-Premier)* | Support d'entreprise, avec un interlocuteur dédié |

## <RdIcon name="graduation-cap" /> Se former et se certifier

Microsoft propose de nombreuses ressources gratuites :

- [**Microsoft Learn**](https://learn.microsoft.com/fr-fr/training/) : modules interactifs et parcours d'apprentissage (administration, développement, sécurité…) ;
- [**Azure DevOps Labs**](https://azuredevopslabs.com/) : des laboratoires prêts à l'emploi pour pratiquer Azure DevOps ;
- [**GitHub Skills**](https://skills.github.com/) *(qui a remplacé GitHub Learning Lab)* : des cours pratiques directement dans GitHub.

Les certifications Azure valident les compétences à plusieurs niveaux :

| **Niveau** | **Exemples** |
| --- | --- |
| **Fondamental** | Azure Fundamentals (AZ-900) |
| **Associé** | Azure Administrator (AZ-104), Azure Developer (AZ-204), Azure Security Engineer (AZ-500) |
| **Expert** | Azure Solutions Architect (AZ-305), DevOps Engineer (AZ-400) |

Les certifications **associé** et **expert** sont valables **un an**. On les renouvelle gratuitement en ligne, par une évaluation sur Microsoft Learn. Les certifications **fondamentales** n'expirent pas.

## <RdIcon name="clipboard-check" /> À retenir

- Azure, lancé en 2010, est le **deuxième fournisseur cloud** mondial, très présent dans les environnements Microsoft et hybrides.
- Une **région** compte en général **trois zones de disponibilité**, et beaucoup de régions sont **appairées** pour la reprise après sinistre.
- **Calcul** : Virtual Machines (IaaS), App Service (PaaS), AKS (Kubernetes managé).
- **Stockage** : Blob, Files, Tables, Queues, et les disques managés.
- **Réseau** : VNet et NSG ; Load Balancer en couche 4, Application Gateway en couche 7 avec WAF.
- **Bases de données** : Azure SQL Database (relationnel), Cosmos DB (NoSQL mondial).
- **Sécurité** : Defender for Cloud, **Entra ID**, Microsoft Sentinel, Key Vault, Azure Firewall, DDoS Protection.
