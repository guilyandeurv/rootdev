---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="layers" /> Virtualisation et conteneurs
<ais />

La **virtualisation** crée des versions virtuelles de ressources informatiques (serveurs, systèmes d'exploitation, stockage, réseau). Elle permet de mieux utiliser le matériel et d'en simplifier la gestion. C'est la technologie sur laquelle repose tout le cloud.

## <RdIcon name="server" /> La virtualisation de serveur

La virtualisation de serveur fait tourner plusieurs **machines virtuelles** (VM) sur un même serveur physique. Chaque VM fonctionne comme un ordinateur indépendant, avec son propre système d'exploitation et ses propres ressources.

| **Avantage** | **Ce que cela apporte** |
| --- | --- |
| **Optimisation des ressources** | Consolidation de plusieurs serveurs sur un seul matériel, coûts d'exploitation réduits |
| **Isolation** | Chaque VM fonctionne séparément : plus de stabilité et de sécurité |
| **Facilité de gestion** | Déploiement, sauvegarde et maintenance simplifiés |
| **Évolutivité** | Ajout rapide de ressources, sans acheter de nouveau matériel |

### 🧱 Les deux types d'hyperviseurs

L'**hyperviseur** est le logiciel qui crée et fait tourner les VM, en leur partageant les ressources physiques.

- **Type 1** *(bare metal)* : il s'installe **directement sur le matériel**. C'est le choix des data centers, pour les performances et la sécurité. *Exemples : VMware ESXi, Microsoft Hyper-V, KVM.*
- **Type 2** *(hosted)* : il s'exécute **au-dessus d'un système d'exploitation hôte**, comme une application. Pratique pour un poste de travail ou un lab. *Exemples : VirtualBox, VMware Workstation.*

![Hyperviseur de type 1 installé sur le matériel, et hyperviseur de type 2 installé sur un système hôte](../img/hyperviseurs-types.svg)

### 🛠️ Les principales solutions

| **Solution** | **Type** | **Points forts** |
| --- | --- | --- |
| **VMware vSphere / ESXi** | Type 1, propriétaire | Gestion centralisée (vCenter), migration à chaud des VM (vMotion) |
| **Microsoft Hyper-V** | Type 1, intégré à Windows Server | Intégration à l'écosystème Windows, réplication des VM |
| **KVM** | Type 1, open source | Intégré au noyau Linux, performances natives |
| **Proxmox VE** | Plateforme open source | VM (KVM) et conteneurs (LXC), interface web, haute disponibilité en cluster |

Proxmox VE est une solution polyvalente, très adaptée aux PME : elle réunit virtualisation et conteneurisation dans une seule interface. Pour aller plus loin, voir les cours [KVM](../../linux/virtualisation/kvm) et [Proxmox VE](../../linux/virtualisation/proxmox/intro).

> ⚠️ **Attention :** depuis le rachat de VMware par **Broadcom** (finalisé fin 2023), les licences vSphere sont passées à un modèle par abonnement, souvent bien plus cher. Beaucoup d'entreprises étudient une migration vers Proxmox VE, Hyper-V ou des solutions KVM.

## <RdIcon name="hard-drive" /> La virtualisation du stockage

La virtualisation du stockage ajoute une **couche d'abstraction** entre les applications et les disques physiques. Les applications voient un espace de stockage unique, sans savoir sur quels équipements il repose.

Elle poursuit quatre objectifs :

1. **Mutualiser** *(pooling)* : regrouper les capacités de plusieurs équipements dans un seul pool ;
2. **Provisionner dynamiquement** : allouer l'espace au moment où il est nécessaire ;
3. **Migrer de façon transparente** : déplacer les données sans interrompre le service ;
4. **Répliquer simplement** : créer des copies pour la sauvegarde.

Deux familles de technologies coexistent :

- le **SDS** *(Software-Defined Storage)* : une couche logicielle indépendante du matériel. *Exemples : **Ceph**, plateforme open source de stockage distribué, très évolutive, utilisée notamment par OpenStack et Proxmox ; **VMware vSAN**, stockage hyperconvergé intégré aux clusters vSphere.*
- les **appliances** : des baies matérielles préconfigurées. *Exemples : NetApp FAS, Dell PowerMax.*

Résultat : une infrastructure **flexible**, des **coûts d'investissement réduits** et une **meilleure utilisation** de l'espace disponible.

## <RdIcon name="network" /> La virtualisation du réseau

La virtualisation du réseau crée des versions virtuelles des équipements (commutateurs, routeurs, pare-feu). Plusieurs réseaux virtuels partagent ainsi une même infrastructure physique, tout en restant isolés les uns des autres, chacun avec son adressage IP et ses règles de sécurité.

Les technologies principales :

- les **VLAN** : segments logiques qui isolent le trafic sur un même réseau physique ;
- le **SDN** *(Software-Defined Networking)* : il sépare le **plan de contrôle** (qui décide de la route) du **plan de données** (qui transporte les paquets), pour piloter tout le réseau depuis un **contrôleur centralisé** ;
- **VXLAN** et **NVGRE** : protocoles d'encapsulation pour étendre des réseaux virtuels de niveau 2 au-dessus d'un réseau IP.

![Architecture SDN : couche applicative, contrôleur centralisé et équipements du plan de données](../img/sdn-architecture.svg)

Les solutions courantes : **Cisco ACI**, pour l'automatisation et la gestion par politiques applicatives, et **OpenStack Neutron**, le module réseau d'OpenStack, compatible avec de nombreuses technologies.

> ✅ **À retenir :** la virtualisation du réseau apporte **agilité** (configuration par logiciel), **économies** (infrastructure partagée) et **isolation** (communications strictement contrôlées entre réseaux virtuels).

## <RdIcon name="container" /> La conteneurisation

La **conteneurisation** est une forme de virtualisation légère. Une application et ses dépendances sont empaquetées dans un **conteneur**, qui s'exécute de la même façon sur tout environnement compatible.

### ✅ Les avantages des conteneurs

1. **Légèreté et rapidité** : les conteneurs partagent le noyau du système hôte. Ils consomment peu et démarrent en quelques secondes.
2. **Portabilité** : l'application tourne à l'identique en local, sur un serveur ou dans le cloud.
3. **Isolation** : chaque conteneur fonctionne indépendamment, sans conflit de dépendances.
4. **Évolutivité** : un orchestrateur ajuste automatiquement le nombre de conteneurs selon la charge.
5. **Gestion simplifiée** : création et déploiement outillés.
6. **Reproductibilité** : le même environnement du développement à la production.

### 🐳 Docker et Kubernetes

<RdIcon name="brand-docker" /> **Docker** est la plateforme de conteneurisation de référence :

- une **image** est un paquet léger qui contient l'application et ses dépendances ;
- le **Dockerfile** est le script qui décrit la construction d'une image ;
- **Docker Hub** est le registre public d'images prêtes à l'emploi ;
- un conteneur Docker s'exécute de façon identique sur tout système compatible.

<RdIcon name="brand-kubernetes" /> **Kubernetes** (K8s) est un **orchestrateur** : il automatise le déploiement et la gestion des conteneurs à grande échelle.

- **orchestration** : déploiement et mise à l'échelle automatiques ;
- **répartition de charge** du trafic entre les conteneurs ;
- **auto-réparation** : un conteneur défaillant est relancé automatiquement ;
- **déploiements progressifs** *(rolling updates)*, sans interruption de service ;
- un large **écosystème** d'outils complémentaires.

> ✅ **À retenir :** **Docker crée les conteneurs, Kubernetes les gère.** Ce duo est la base des architectures cloud modernes.

### 🆚 Machine virtuelle ou conteneur ?

Les deux approches isolent des applications, mais pas au même niveau :

- une **VM** embarque un **système d'exploitation complet**, au-dessus d'un hyperviseur. L'isolation est totale, mais chaque VM consomme beaucoup de mémoire et de stockage ;
- un **conteneur** ne contient que **l'application et ses dépendances**, et partage le **noyau de l'hôte** via un moteur de conteneurs. Il est plus léger et plus rapide, mais moins isolé.

![Comparaison des architectures : machines virtuelles sur hyperviseur et conteneurs sur moteur de conteneurs](../img/vm-vs-conteneur.svg)

| | **Machine virtuelle** | **Conteneur** |
| --- | --- | --- |
| **Contenu** | OS complet + application | Application + dépendances |
| **Noyau** | Un par VM | Partagé avec l'hôte |
| **Démarrage** | Minutes | Secondes |
| **Taille** | Plusieurs Go | Quelques Mo à centaines de Mo |
| **Isolation** | Forte | Plus faible |

Le choix dépend du besoin : **isolation forte** pour les VM, **légèreté et densité** pour les conteneurs. En pratique, les deux se combinent souvent : des conteneurs qui tournent dans des VM.

## <RdIcon name="boxes" /> Les micro-services

Une architecture en **micro-services** découpe une application en **petits services autonomes**, chacun responsable d'une fonctionnalité précise. Ils communiquent entre eux par des **API**.

Trois principes la définissent :

1. **Découplage** : chaque service se développe et évolue indépendamment ;
2. **Déploiement indépendant** : on met à jour un service sans toucher aux autres ;
3. **Communication par API** : des interfaces bien définies entre les services.

![Trois architectures : monolithe, SOA et micro-services](../img/monolithe-soa-microservices.svg)

- Le **monolithe** regroupe toutes les fonctions dans un seul bloc, déployé d'un coup.
- La **SOA** *(Service-Oriented Architecture)* découpe l'application en services, qui communiquent souvent via un bus de services commun.
- Les **micro-services** poussent le découpage plus loin : des services très fins, chacun avec ses propres données.

### ⚖️ Avantages et inconvénients

| ✅ **Avantages** | ❌ **Inconvénients** |
| --- | --- |
| **Développement indépendant** : liberté technologique pour chaque service | **Complexité** : chaque service est simple, mais le système distribué ne l'est pas |
| **Déploiement indépendant** : corrections et nouveautés livrées service par service | **Tests** : les dépendances entre services compliquent les tests, qui demandent des *mocks* |
| **Mise à l'échelle ciblée** : seuls les services chargés reçoivent plus de ressources | **Intégrité des données** : la cohérence est difficile à garantir quand une transaction touche plusieurs services |
| **Équipes focalisées** : un périmètre réduit, plus facile à maîtriser | **Latence réseau** : chaque appel entre services ajoute un délai |
| **Code compact** et **données isolées** par service | |
| **Résilience** : une panne reste circonscrite à un service | |

Le choix des micro-services dépend donc du contexte : pour une petite application, un monolithe bien conçu reste souvent plus simple.

### 👷 Déployer et gérer des micro-services

Le déploiement repose sur deux briques : la **conteneurisation** (Docker) pour empaqueter chaque service, et l'**orchestration** (Kubernetes) pour le déploiement, la répartition de charge et la mise à l'échelle.

La gestion s'appuie sur trois piliers :

1. **Découverte de services** *(service discovery)* : les services se trouvent automatiquement entre eux, avec un outil comme **Consul** ;
2. **Configuration centralisée**, pour des mises à jour cohérentes ;
3. **Supervision** : métriques et détection d'erreurs avec **Prometheus** et **Grafana**.

## <RdIcon name="zap" /> Le serverless

Le **serverless** (ou **FaaS**, *Function as a Service*) permet d'exécuter du code **sans gérer aucun serveur**. Le fournisseur cloud alloue les ressources automatiquement, en réponse à des **événements** : une requête HTTP, un fichier déposé, une modification en base de données…

![Évolution des technologies de déploiement en entreprise : serveurs physiques, VM, conteneurs puis serverless](../img/evolution-charges.svg)

Ses trois caractéristiques clés :

1. **Évolutivité automatique** : les ressources suivent le nombre de requêtes, jusqu'à zéro quand rien ne se passe ;
2. **Facturation à l'usage** : on ne paie que le temps d'exécution réel des fonctions ;
3. **Gestion déléguée** : le fournisseur s'occupe de l'infrastructure, le développeur du code.

Les principales offres :

| **Service** | **Fournisseur** |
| --- | --- |
| <RdIcon name="brand-aws" /> **AWS Lambda** | Amazon Web Services |
| <RdIcon name="brand-azure" /> **Azure Functions** | Microsoft Azure |
| <RdIcon name="brand-gcp" /> **Cloud Run functions** *(ex-Cloud Functions, renommé en 2024)* | Google Cloud |

Le serverless convient particulièrement aux applications **événementielles** et aux charges **irrégulières** : peu de coûts fixes, un développement rapide, fonction par fonction.

## <RdIcon name="clipboard-check" /> À retenir

- La virtualisation s'applique aux **serveurs**, au **stockage** (SDS : Ceph, vSAN) et au **réseau** (VLAN, SDN, VXLAN).
- Un hyperviseur de **type 1** tourne sur le matériel (ESXi, Hyper-V, KVM), un **type 2** sur un OS hôte (VirtualBox).
- Un **conteneur** partage le noyau de l'hôte : plus léger qu'une VM, mais moins isolé.
- **Docker crée les conteneurs, Kubernetes les orchestre.**
- Les **micro-services** gagnent en agilité et en résilience, au prix d'une complexité distribuée.
- Le **serverless** (Lambda, Azure Functions, Cloud Run functions) exécute du code à la demande, facturé à l'usage.
