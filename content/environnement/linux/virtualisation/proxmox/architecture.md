---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="blocks" /> Architecture : QEMU, KVM et API
<ais />

## <RdIcon name="layers" /> Les briques de Proxmox VE

Proxmox VE assemble des logiciels libres éprouvés autour d'une interface et d'une API communes :

```text
┌──────────────────────────────────────────────────────────┐
│     Interface web (port 8006)   ·   CLI   ·   API REST   │
├──────────────────────────────────────────────────────────┤
│  qm (VM)  ·  pct (CT)  ·  pvesm (stockage)  ·  pveum ... │
├────────────────────────────┬─────────────────────────────┤
│  QEMU + KVM                │  LXC                        │
│  machines virtuelles       │  conteneurs                 │
├────────────────────────────┴─────────────────────────────┤
│  pmxcfs (/etc/pve)  ·  Corosync (cluster)  ·  pve-firewall│
├──────────────────────────────────────────────────────────┤
│  Debian GNU/Linux + noyau Proxmox                        │
├──────────────────────────────────────────────────────────┤
│  Matériel                                                │
└──────────────────────────────────────────────────────────┘
```

| Brique | Rôle |
| --- | --- |
| **KVM + QEMU** | Machines virtuelles (voir ci-dessous et la page [Gestion des VM](./vms)) |
| **LXC** | Conteneurs (voir le cours [LXC](../lxc)) |
| **Stockage** | LVM, ZFS, NFS, iSCSI, Ceph… (voir [Stockage](./stockage)) |
| **Réseau** | Ponts Linux, VLAN, SDN (voir [Réseau et SDN](./reseau)) |
| **Cluster** | **Corosync** fait communiquer les nœuds ; **pmxcfs** réplique la configuration |
| **Haute disponibilité** | Redémarre les invités d'un nœud en panne sur un autre nœud |
| **Sauvegarde** | `vzdump` et Proxmox Backup Server (voir [Sauvegarde](./sauvegarde)) |
| **Accès** | Rôles et permissions, domaines d'authentification (voir [Utilisateurs](./utilisateurs)) |
| **API REST** | Automatisation de toutes les tâches |

### 📂 Le système de fichiers de cluster `/etc/pve`

Toute la configuration de Proxmox VE (VM, conteneurs, stockage, utilisateurs, pare-feu) est rangée sous **`/etc/pve`**. Ce dossier est un système de fichiers spécial, **pmxcfs**, **répliqué en temps réel** sur tous les nœuds du cluster grâce à Corosync : une modification faite sur un nœud est immédiatement visible sur les autres.

| Chemin | Contenu |
| --- | --- |
| `/etc/pve/qemu-server/<VMID>.conf` | Configuration d'une VM (sur le nœud courant) |
| `/etc/pve/lxc/<CTID>.conf` | Configuration d'un conteneur |
| `/etc/pve/storage.cfg` | Stockages |
| `/etc/pve/user.cfg` | Utilisateurs, groupes, permissions |
| `/etc/pve/firewall/` | Règles de pare-feu |
| `/etc/pve/nodes/<nœud>/` | Fichiers propres à chaque nœud |

### 🌐 Accéder à l'interface web

Une fois Proxmox VE installé, l'interface s'ouvre dans un navigateur à l'adresse :

```text
https://<ip-du-serveur>:8006
```

On s'y connecte avec le compte `root` et le domaine **Linux PAM**. Le certificat étant auto-signé à l'installation, le navigateur affiche un avertissement.

## <RdIcon name="cpu" /> Comprendre QEMU et KVM

### ©️ QEMU

**QEMU** *(Quick Emulator)* est un **émulateur** open source : il reproduit par logiciel un ordinateur complet (processeur, carte mère, disques, cartes réseau, ports…). Il permet ainsi d'exécuter des systèmes incompatibles avec la machine hôte, par exemple un système **ARM** sur un processeur **x86**.

Fonctionnalités principales :

- Création et exécution de machines virtuelles
- Émulation de nombreuses architectures
- **Mode utilisateur** : exécuter un simple programme compilé pour une autre architecture, sans démarrer de VM complète
- **Migration à chaud** et **sauvegarde** des VM

Seul, QEMU émule aussi le **processeur**, ce qui est très lent. Il s'appuie donc sur un **accélérateur** qui exécute directement les instructions sur le vrai processeur quand c'est possible :

| Accélérateur | Plateforme |
| --- | --- |
| **KVM** | Linux (utilisé par Proxmox VE) |
| **TCG** | Toutes : émulation logicielle, lente mais universelle |
| **Xen** | Hyperviseur Xen |
| **HVF** | macOS |
| **WHPX** | Windows |
| **NVMM** | NetBSD |

### 🤖 KVM

**KVM** *(Kernel-based Virtual Machine)* est le module du noyau Linux qui exploite les extensions de virtualisation du processeur (**Intel VT-x** ou **AMD-V**). Il se compose de deux modules :

- **`kvm.ko`** : l'infrastructure de virtualisation commune ;
- **`kvm-intel.ko`** ou **`kvm-amd.ko`** : la partie propre au processeur.

Points clés :

- **Open source**, intégré au noyau Linux
- **Intégration native avec QEMU**
- **Performances proches du matériel** grâce aux extensions de virtualisation
- Exécute des invités **Linux**, **Windows**, BSD…

### 🤝 Le couple QEMU / KVM

Les deux se répartissent le travail :

- **KVM** exécute le code de la VM directement sur le processeur et gère sa mémoire ;
- **QEMU** fournit le **matériel virtuel** (disques, réseau, écran, USB) et gère le cycle de vie de la VM.

Dans Proxmox VE, chaque VM en marche est un processus QEMU, qui charge KVM automatiquement si le processeur le permet. L'ensemble forme un hyperviseur de **type 1**, car c'est le noyau Linux lui-même qui joue le rôle d'hyperviseur.

> 📖 ***Bon à savoir*** 
>
> Le fonctionnement détaillé de KVM, utilisé seul avec libvirt et `virsh`, fait l'objet du cours [KVM](../kvm).

## <RdIcon name="braces" /> API REST et scripting

### 📱 L'API REST

Proxmox VE expose une **API RESTful** qui donne accès à **toutes** ses fonctionnalités : l'interface web elle-même n'est qu'un client de cette API.

> 📖 ***Qu'est-ce qu'une API REST ?*** 
>
> Une **API REST** manipule des **ressources** (VM, nœuds, stockages…) identifiées par des URL, avec les méthodes HTTP **GET** (lire), **POST** (créer), **PUT** (modifier) et **DELETE** (supprimer). Les données sont échangées en **JSON**, et chaque requête est **sans état** : elle contient tout ce qu'il faut pour être traitée.

Fonctionnalités principales :

1. **Gestion des ressources** : VM, conteneurs, nœuds, stockages et pools, chacun avec ses *endpoints*
2. **Opérations CRUD** : création, lecture, mise à jour et suppression
3. **Sécurité** : authentification obligatoire et droits basés sur les rôles
4. **Format** : échanges en JSON
5. **Documentation** : liste complète des *endpoints* dans le **API Viewer** (`https://<ip>:8006/pve-docs/api-viewer/`)

### 📟 Utiliser l'API

📟 **Depuis le serveur**, avec `pvesh`, un client en ligne de commande de l'API :

```bash
pvesh get /nodes                         # lister les nœuds
pvesh get /nodes/pve/qemu                # lister les VM du nœud "pve"
pvesh get /cluster/resources --type vm   # toutes les VM et CT du cluster
pvesh create /nodes/pve/qemu/100/status/start   # démarrer la VM 100
```

📟 **Depuis une autre machine**, avec un **jeton API** (voir [Utilisateurs et permissions](./utilisateurs#les-jetons-api)) :

```bash
curl -k \
  -H 'Authorization: PVEAPIToken=automation@pve!monjeton=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx' \
  https://192.168.1.10:8006/api2/json/nodes
```

L'option `-k` accepte le certificat auto-signé ; en production, on installe plutôt un certificat valide sur le serveur.

### 🖥️ Le scripting

Le **scripting** consiste à automatiser la gestion de Proxmox via l'API, en **Bash**, **Python** (bibliothèque `proxmoxer`), **PowerShell**, ou avec des outils d'infrastructure comme **Ansible** (modules Proxmox) et **Terraform**.

Exemples d'utilisation :

- **VM et conteneurs** : création, démarrage et arrêt automatiques selon les besoins
- **Supervision** : vérification de l'état des invités et envoi d'alertes
- **Sauvegardes** : automatisation des sauvegardes et des restaurations
- **Maintenance** : mises à jour et correctifs
- **Provisionnement** : création de ressources selon la charge
- **Intégration** : connexion avec les outils DevOps

> ⚠️ **Attention :** on teste toujours un script sur un environnement de test avant de le lancer en production, et on lui attribue un jeton aux droits **limités** au strict nécessaire.

## <RdIcon name="clipboard-check" /> À retenir

- Proxmox VE assemble **QEMU/KVM** (VM), **LXC** (conteneurs), **Corosync** et **pmxcfs** (cluster) autour d'une interface web et d'une API.
- Toute la configuration est dans **`/etc/pve`**, répliqué sur tous les nœuds.
- **QEMU** émule le matériel ; **KVM** exécute le code sur le vrai processeur grâce à Intel VT-x / AMD-V.
- L'**API REST** (GET, POST, PUT, DELETE, en JSON) permet d'automatiser toutes les tâches, avec `pvesh`, `curl` + jeton API, ou des outils comme Ansible.
- L'interface web est accessible sur `https://<ip>:8006`.
