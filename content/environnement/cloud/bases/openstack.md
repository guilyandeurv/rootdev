---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-openstack" /> OpenStack
<ais />

## <RdIcon name="info" /> Présentation

**OpenStack** est une plateforme **libre** de cloud computing, distribuée sous **licence Apache 2.0**. Elle sert surtout à construire des clouds en **IaaS** : elle regroupe les ressources physiques (calcul, stockage, réseau) en **pools**, et permet de les distribuer à la demande, par une interface web, des outils en ligne de commande ou des **API REST**.

On la retrouve aussi bien dans des **clouds privés** (banques, opérateurs télécoms, administrations, centres de recherche) que dans des **clouds publics**, comme celui d'OVHcloud.

### 🏰 Historique

- **Juillet 2010** : lancement du projet par **Rackspace** et la **NASA**, qui mettent en commun leurs briques de stockage et de calcul.
- **Octobre 2010** : sortie de la première version, **Austin**.
- **2012** : création de la **Fondation OpenStack**, organisation à but non lucratif qui fédère la communauté. Parmi ses membres : Canonical, Red Hat, SUSE, Cisco, Dell, HP, IBM, Intel, Orange…
- **2020** : la fondation devient l'**Open Infrastructure Foundation** (OpenInfra), qui héberge aussi d'autres projets (Kata Containers, StarlingX, Zuul).
- **2025** : l'OpenInfra Foundation rejoint la **Linux Foundation**.

### 🔢 Les versions

OpenStack publie une version **tous les six mois**. Les premières portaient des noms dans l'ordre alphabétique (Austin, Bexar, Cactus… jusqu'à Zed en 2022). Depuis 2023, chaque version a un **numéro** *année.numéro*, suivi d'un nom de code.

| **Version** | **Nom** | **Sortie** |
| --- | --- | --- |
| 2023.1 | Antelope *(SLURP)* | Mars 2023 |
| 2023.2 | Bobcat | Octobre 2023 |
| 2024.1 | Caracal *(SLURP)* | Avril 2024 |
| 2024.2 | Dalmatian | Octobre 2024 |
| 2025.1 | Epoxy *(SLURP)* | Avril 2025 |
| 2025.2 | Flamingo | Octobre 2025 |
| 2026.1 | Gazpacho *(SLURP)* | Avril 2026 |

> 📖 ***SLURP*** *(Skip Level Upgrade Release Process)* 
>
> Une version sur deux, celle du printemps (*.1*), est une version **SLURP** : on peut passer directement d'une SLURP à la suivante, en sautant la version intermédiaire. Cela permet de ne mettre à jour son cloud qu'**une fois par an**.

Le statut de chaque version (maintenue, non maintenue, fin de vie) évolue en permanence : consultez [releases.openstack.org](https://releases.openstack.org/).

## <RdIcon name="cog" /> Comment fonctionne OpenStack ?

OpenStack s'appuie sur deux éléments :

- un **logiciel de virtualisation**, qui crée les ressources virtuelles (KVM le plus souvent) ;
- un **système d'exploitation**, presque toujours **Linux**, qui exécute les services.

OpenStack **orchestre** l'ensemble pour en faire un cloud. Il permet quatre grands usages :

- construire un **cloud privé**, sans coût de licence ;
- **virtualiser les fonctions réseau** (NFV), très utilisé par les opérateurs télécoms ;
- opérer un **cloud public** : c'est la principale solution open source dans ce domaine ;
- fournir une base stable aux **conteneurs** et à **Kubernetes**.

## <RdIcon name="blocks" /> L'architecture logique

OpenStack est composé de **services indépendants**. Chacun expose une **API publique**, et tous s'authentifient auprès d'un **service d'identité central**, Keystone.

- chaque service comprend plusieurs processus, dont au moins un **processus API** qui reçoit les requêtes ;
- les services communiquent entre eux par une **file de messages** (protocole **AMQP**, en général RabbitMQ) ;
- ils stockent leur état dans une **base SQL** (MySQL ou MariaDB) ;
- les utilisateurs passent par **Horizon** (tableau de bord web), la **CLI** `openstack`, les **API REST** ou des **SDK**.

![Architecture d'OpenStack : Horizon, CLI et API en façade, Keystone pour l'identité, un nœud contrôleur, des nœuds de calcul et le stockage](../img/openstack-architecture.svg)

### 🧩 Les services principaux

| **Service** | **Nom** | **Rôle** |
| --- | --- | --- |
| **Calcul** | **Nova** | Crée et gère les instances (VM) via l'hyperviseur, principalement KVM ; conçu pour s'étendre horizontalement |
| **Réseau** | **Neutron** | Réseaux, sous-réseaux, routeurs, adresses IP, groupes de sécurité ; extensible par plugins |
| **Stockage bloc** | **Cinder** | Volumes persistants pour les instances, instantanés ; compatible avec de nombreuses baies |
| **Stockage objet** | **Swift** | Stockage objet redondant et évolutif, sur du matériel standard |
| **Images** | **Glance** | Catalogue des images disque et de leurs métadonnées |
| **Identité** | **Keystone** | Authentification centralisée des utilisateurs et des services, compatible LDAP |
| **Tableau de bord** | **Horizon** | Interface web d'administration et d'utilisation |
| **Orchestration** | **Heat** | Déploiement d'infrastructures décrites dans des modèles, avec auto-scaling |
| **Télémétrie** | **Ceilometer** | Collecte des métriques d'utilisation, pour la facturation et l'automatisation |

### ➕ Les autres services

| **Fonction** | **Service** |
| --- | --- |
| Bases de données à la demande | Trove |
| Provisionnement de serveurs physiques (*bare metal*) | Ironic |
| Systèmes de fichiers partagés | Manila |
| Clusters Kubernetes à la demande | Magnum |
| Conteneurs | Zun |
| Messagerie | Zaqar |
| DNS | Designate |
| Répartition de charge | Octavia |
| Gestion des clés et des secrets | Barbican |

Le catalogue complet se trouve dans le [navigateur de projets OpenStack](https://www.openstack.org/software/project-navigator/openstack-components).

> ⚠️ **Attention :** certains projets cités dans d'anciens supports ont été **arrêtés**, faute de contributeurs : **Sahara** (clusters Hadoop), **Murano** (catalogue d'applications) ou l'**API EC2**. Vérifiez toujours qu'un projet est encore actif avant de bâtir dessus.

### 💻 Hyperviseurs et stockage compatibles

- **Hyperviseurs** : **KVM/QEMU**, de très loin le plus utilisé, mais aussi VMware vSphere, ainsi que les serveurs physiques via Ironic ;
- **Stockage** : iSCSI, Fibre Channel, NFS et **Ceph**, la solution la plus répandue dans les déploiements OpenStack.

## <RdIcon name="server" /> L'architecture matérielle

Une architecture minimale de référence répartit les rôles sur plusieurs types de nœuds :

| **Nœud** | **Rôle** | **Interfaces réseau** |
| --- | --- | --- |
| **Contrôleur** | Identité, images, API de calcul, réseau, tableau de bord ; héberge aussi la base SQL, la file de messages et NTP. Peut porter l'orchestration et la télémétrie | 2 minimum |
| **Calcul** (×N) | Exécute l'**hyperviseur** (KVM par défaut) et l'**agent réseau** qui connecte les instances | 2 minimum |
| **Stockage bloc** *(optionnel)* | Volumes Cinder ; un réseau de stockage dédié est recommandé en production | 1 minimum |
| **Stockage objet** *(optionnel, 2 nœuds minimum)* | Comptes, conteneurs et objets Swift ; réseau de stockage dédié recommandé | 1 minimum |

Par rapport à une **vraie production**, cette architecture minimale simplifie deux points : les agents réseau tournent sur le contrôleur (au lieu de **nœuds réseau** dédiés), et le trafic des réseaux virtuels passe par le réseau de management (au lieu d'un réseau dédié). En production, on prévoit aussi **plusieurs contrôleurs** pour la haute disponibilité.

## <RdIcon name="network" /> L'architecture réseau

Neutron propose deux grandes options de déploiement :

| | **Option 1 : réseaux fournisseurs** *(provider networks)* | **Option 2 : réseaux libre-service** *(self-service networks)* |
| --- | --- | --- |
| **Couche** | Couche 2 seulement (pont, commutation) | Couches 2 et 3 (ajoute le routage) |
| **Segmentation** | VLAN | VXLAN (réseaux overlay) |
| **Routage** | Assuré par l'infrastructure physique | Routeurs virtuels, avec NAT vers les réseaux physiques |
| **Qui crée les réseaux ?** | L'administrateur | Chaque utilisateur, pour son projet |
| **Services en plus** | DHCP | DHCP, répartition de charge (Octavia), pare-feu |

L'option 1 est la plus simple à mettre en place. L'option 2 donne à chaque projet ses propres réseaux privés, isolés des autres : c'est le fonctionnement d'un cloud public.

## <RdIcon name="clipboard-check" /> À retenir

- **OpenStack** est une plateforme cloud **open source** (licence Apache), lancée en 2010 par **Rackspace** et la **NASA**.
- Une nouvelle version sort **tous les six mois** ; les versions **SLURP** permettent une mise à jour par an.
- C'est un ensemble de **services indépendants** reliés par des **API**, une file **AMQP** et une base **SQL**, et authentifiés par **Keystone**.
- Les briques essentielles : **Nova** (calcul), **Neutron** (réseau), **Cinder** (bloc), **Swift** (objet), **Glance** (images), **Keystone** (identité), **Horizon** (interface web).
- L'architecture de base sépare le **contrôleur**, les nœuds de **calcul** et les nœuds de **stockage**.
- Réseau : **réseaux fournisseurs** (VLAN, routage physique) ou **réseaux libre-service** (VXLAN, routeurs virtuels).
