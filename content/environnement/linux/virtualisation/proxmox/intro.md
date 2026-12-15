---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-proxmox" /> Introduction à Proxmox VE
<ais />

## <RdIcon name="compass" /> Qu'est-ce que Proxmox VE ?

**Proxmox Virtual Environment** (PVE) est une plateforme de virtualisation **open source** qui permet de gérer à la fois des **machines virtuelles** et des **conteneurs**. Elle combine :

- **KVM** pour les machines virtuelles (voir le cours [KVM](../kvm)) ;
- **LXC** pour les conteneurs (voir le cours [LXC](../lxc)).

Proxmox VE est une distribution basée sur **Debian**, qui s'installe **directement sur le matériel** du serveur (*bare metal*). Elle s'administre depuis une **interface web**, sur un seul serveur ou sur plusieurs serveurs regroupés en **cluster**.

> 📖 ***Open source*** 
>
> Le code source est public : chacun peut le consulter, le modifier et le redistribuer. Proxmox VE est gratuit ; l'éditeur vend des **abonnements** donnant accès à un dépôt de mises à jour plus testé et au support professionnel.

### 🔩 Qu'est-ce que le « bare metal » ?

Un environnement **bare metal** fonctionne **directement sur le matériel physique**, sans couche logicielle intermédiaire. Le terme désigne deux choses :

1. **Les hyperviseurs bare metal** (ou de **type 1**) : ils s'exécutent directement sur le matériel pour gérer plusieurs systèmes virtualisés de façon efficace et sécurisée. *Exemples : Proxmox VE, VMware ESXi, Microsoft Hyper-V, Xen.*
2. **Les serveurs bare metal** : des serveurs physiques livrés sans système d'exploitation, pour une installation personnalisée.

Dans les deux cas, l'interaction directe avec le matériel apporte **plus de contrôle** et **plus de performances**.

## <RdIcon name="layers" /> Virtualisation et conteneurisation

### 🖥️ La virtualisation

La **virtualisation** permet de créer plusieurs environnements virtuels sur un seul serveur physique, ce qui optimise l'utilisation des ressources et réduit les coûts. Chaque machine virtuelle fonctionne de façon indépendante, avec son propre système d'exploitation.

Un **hyperviseur** gère ces environnements en faisant le lien entre le matériel et les systèmes virtualisés. Ses fonctions principales :

- **Isolation** : chaque VM fonctionne indépendamment des autres.
- **Allocation des ressources** : répartition du processeur, de la mémoire et du stockage.
- **Indépendance matérielle** : une VM se migre et se sauvegarde facilement.
- **Sécurité** : un problème reste confiné à la VM concernée.

| | **Type 1 (bare metal)** | **Type 2 (hébergé)** |
| --- | --- | --- |
| **Fonctionnement** | Directement sur le matériel | Comme une application d'un système existant |
| **Performances** | Élevées | Moindres |
| **Usage** | Serveurs, centres de données | Postes de travail, tests |
| **Exemples** | Proxmox VE, VMware ESXi, Hyper-V, Xen | VirtualBox, VMware Workstation, Parallels Desktop |

### ⛴️ La conteneurisation

La **conteneurisation** est une méthode de virtualisation **légère** : les applications s'exécutent dans des environnements isolés qui **partagent le noyau** du système hôte, au lieu d'embarquer chacun un système complet.

![Comparaison entre l'architecture d'une machine virtuelle et celle d'un conteneur](../img/vm-vs-conteneur.png)

- **Avantages** :
    - **Performance** : consommation de ressources réduite
    - **Rapidité** : démarrage et arrêt quasi instantanés
    - **Portabilité** : fonctionnement identique dans tous les environnements
- **Technologies principales** :
    - **LXC** : conteneurs système, utilisés par Proxmox VE
    - **Docker** : conteneurs applicatifs, standard du développement
    - **Kubernetes** : orchestration de conteneurs à grande échelle
- **Usages** : microservices, DevOps (tests et déploiement continu), cloud.

> ✅ **À retenir :** Proxmox VE n'est pas un « mélange » d'hyperviseur de type 1 et de type 2. C'est un hyperviseur de **type 1** qui sait exécuter **deux sortes d'invités** : des machines virtuelles (KVM) et des conteneurs (LXC).

## <RdIcon name="history" /> Historique et évolution

- **2008** : première version publique. Proxmox utilise **KVM** pour les machines virtuelles et **OpenVZ** pour les conteneurs, avec une interface web basique.
- **Version 2.0 (2012)** : arrivée du **cluster** avec **Corosync** et le système de fichiers de cluster **pmxcfs**, qui permettent de gérer plusieurs nœuds comme un seul serveur. Une **API REST** et une nouvelle interface HTML5/JavaScript modernisent l'administration.
- **Versions 3.x (2013-2015)** : intégration du stockage distribué **Ceph** (3.2) puis de **ZFS** (3.4), et de nombreuses fonctionnalités KVM (sauvegarde à chaud…).
- **Version 4.0 (2015)** : **LXC remplace OpenVZ**. Conteneurs et machines virtuelles partagent désormais les mêmes options de stockage et de réseau.
- **Versions récentes** : réseau défini par logiciel (**SDN**), notifications, intégration avec **Proxmox Backup Server**.

## <RdIcon name="scale" /> Comparaison avec d'autres solutions

Les principales alternatives de type 1 sont **VMware ESXi**, **Microsoft Hyper-V** et **XenServer** (anciennement Citrix Hypervisor).

| | **Proxmox VE** | **VMware ESXi** | **Microsoft Hyper-V** | **XenServer** |
| --- | --- | --- | --- | --- |
| **Basé sur** | Debian Linux | Noyau VMware propriétaire | Windows Server | Projet Xen |
| **Virtualisation** | KVM + conteneurs LXC | ESXi (gestion via vCenter / vSphere) | Hyper-V | Xen |
| **Licence** | Open source + support payant | Propriétaire | Propriétaire | Open source + édition payante |
| **Points forts** | Interface web, cluster, HA, conteneurs | Performances, écosystème | Intégration Microsoft | Virtualisation de postes (VDI) |
| **Usage type** | PME, labos, hébergeurs | Grandes entreprises | Environnements Windows | VDI Citrix |

### 🆚 Points clés

- **Performances** : VMware reste la référence, Proxmox VE suit de près.
- **Flexibilité** : avantage Proxmox, grâce à l'open source et aux conteneurs LXC.
- **Coût** : Proxmox VE est le plus économique, sans licence par processeur.
- **Simplicité** : Proxmox VE côté Linux, Hyper-V côté Windows.
- **Support** : VMware et Microsoft disposent d'un réseau de partenaires plus large.

Le choix dépend du contexte : Proxmox VE pour la flexibilité et le coût, VMware ou Hyper-V pour une infrastructure d'entreprise déjà intégrée à leur écosystème.

## <RdIcon name="sparkles" /> Fonctionnalités et avantages

| **Fonctionnalité** | **Description** |
| --- | --- |
| **Open source et abordable** | Aucun frais de licence |
| **VM et conteneurs** | KVM pour les machines virtuelles, LXC pour les conteneurs |
| **Interface web** | Gestion des VM, conteneurs, stockage et réseau depuis un navigateur (port **8006**) |
| **Haute disponibilité** | Cluster de plusieurs nœuds, redémarrage automatique des invités en cas de panne |
| **Stockage** | LVM, ZFS, NFS, iSCSI, Ceph… |
| **Réseau** | Ponts, VLAN, réseau défini par logiciel (SDN) |
| **Sauvegarde** | Sauvegardes planifiées et réplication intégrées |
| **Sécurité** | Pare-feu intégré, authentification par rôles, 2FA |
| **API REST** | Automatisation de toutes les tâches |
| **Supervision** | Suivi des performances en temps réel |
| **Support** | Communauté active et support professionnel |

![Tableau de bord d'un cluster Proxmox VE : état du cluster, des invités et des ressources](../img/tableau-de-bord.png)

## <RdIcon name="list-tree" /> Organisation de ce cours

1. **Introduction** : cette page
2. [**Architecture : QEMU, KVM et API**](./architecture) : les briques internes et l'automatisation
3. [**Gestion des VM**](./vms) : configuration, clonage, migration, commande `qm`
4. [**Stockage**](./stockage) : types de stockage, `storage.cfg`, `pvesm`
5. [**Réseau et SDN**](./reseau) : ponts, zones, VNets et sous-réseaux
6. [**Sauvegarde et restauration**](./sauvegarde) : `vzdump`, rétention, restauration
7. [**Utilisateurs et permissions**](./utilisateurs) : domaines d'authentification, rôles, 2FA
8. [**Sécurité et maintenance**](./securite) : pare-feu, mises à jour, supervision

Les conteneurs dans Proxmox (`pct`, `pveam`) sont traités dans le cours [LXC](../lxc#lxc-dans-proxmox-ve).

## <RdIcon name="clipboard-check" /> À retenir

- **Proxmox VE** : hyperviseur de type 1 open source, basé sur Debian, qui gère des **VM (KVM)** et des **conteneurs (LXC)** depuis une interface web.
- **Hyperviseur** : gestionnaire de machines virtuelles. **Type 1** sur le matériel (Proxmox, ESXi, Hyper-V), **type 2** sur un système existant (VirtualBox, VMware Workstation).
- **Conteneurisation** : isolation légère d'applications qui partagent le noyau de l'hôte.
- **Clustering** : regroupement de serveurs pour la haute disponibilité.
- **Atouts** : gratuit, interface web, cluster et HA, stockage varié (ZFS, Ceph…), sauvegarde intégrée, API REST.
