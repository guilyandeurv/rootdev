---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="monitor-cog" /> Gestion des VM
<ais />

## <RdIcon name="cpu" /> QEMU/KVM dans Proxmox VE

Dans Proxmox VE, les machines virtuelles reposent sur **QEMU**, accéléré par **KVM** (voir [Architecture](./architecture)). QEMU y émule des PC **32 et 64 bits**, et s'exécute en **root** pour accéder pleinement aux ressources matérielles de l'hôte.

### 🖲️ Émulation et paravirtualisation

QEMU émule les composants standard d'un PC : carte mère, contrôleurs de disques, cartes réseau, ports. Le système invité les utilise comme du matériel réel, avec ses pilotes habituels. Cette émulation complète a un coût : chaque accès au matériel virtuel doit être traduit.

La **paravirtualisation** réduit ce coût : le système invité **sait** qu'il est virtualisé et dialogue directement avec l'hyperviseur via des interfaces optimisées, au lieu de piloter un faux matériel.

- **Performances améliorées** : moins de surcharge (*overhead*) pour chaque opération
- **Efficacité** : appels système et entrées/sorties optimisés

### 📹 Les périphériques virtio

**Virtio** est le standard de périphériques paravirtualisés de QEMU/KVM. Les plus utilisés :

- contrôleur de disque **VirtIO SCSI** (ou VirtIO Block) ;
- carte réseau **VirtIO** ;
- port série paravirtualisé ;
- *balloon* mémoire (voir plus bas).

Ils sont jusqu'à **deux fois plus rapides** pour le stockage et **trois fois** pour le réseau que les périphériques émulés, tout en consommant moins de CPU.

> 📖 ***Bon à savoir*** 
>
> Linux intègre les pilotes virtio nativement. Sous **Windows**, il faut les installer depuis l'ISO **virtio-win**, à monter comme second lecteur CD pendant l'installation.

## <RdIcon name="settings-2" /> Configurer une VM

Proxmox VE propose des valeurs par défaut adaptées à la plupart des cas. On ne les modifie qu'en connaissant leur effet, sous peine de dégrader les performances ou la sécurité.

### ⚙️ Paramètres généraux

| Paramètre | Rôle |
| --- | --- |
| **Nœud** | Serveur physique qui héberge la VM |
| **VM ID** | Identifiant numérique unique dans le cluster (à partir de `100`) |
| **Nom** | Nom descriptif |
| **Resource Pool** | Groupe logique de VM, utile pour les permissions |

### 🪟 Système d'exploitation

Le type d'OS déclaré adapte certains réglages. Par exemple, l'horloge matérielle est réglée à l'**heure locale** pour Windows, en **UTC** pour Linux et Unix.

### 🖥️ Firmware : SeaBIOS ou OVMF

- **SeaBIOS** : émule un **BIOS** traditionnel. Compatible avec presque tous les systèmes, il convient à la majorité des cas.
- **OVMF** : firmware **UEFI**. Nécessaire pour le *Secure Boot*, Windows 11 (avec un TPM virtuel), et recommandé pour le **passthrough PCIe**.

### 🧠 Mémoire

- **Allocation fixe** : la VM dispose toujours de la quantité indiquée.
- **Ballooning** (activé par défaut) : on fixe un **minimum** et un **maximum**. Un pilote dans l'invité rend la mémoire inutilisée à l'hôte, qui peut la réattribuer à d'autres VM. Si le minimum est égal au maximum, Proxmox réserve toute la mémoire, comme une allocation fixe.

### 💾 Processeur

- Le nombre de **cœurs virtuels** se règle selon la charge : les applications **multi-threads** profitent de plusieurs cœurs.
- Pour une charge inconnue, on commence avec **2 cœurs** et on ajuste ensuite.

### 💽 Disques

- Contrôleurs disponibles : **IDE**, **SATA**, **SCSI**, **VirtIO Block**.
- **Recommandation** : le contrôleur **VirtIO SCSI**, pour les meilleures performances d'entrées/sorties.

### 🛜 Interfaces réseau

- Une VM peut avoir **plusieurs** interfaces réseau, chacune rattachée à un pont (`vmbr0`…).
- **Recommandation** : le modèle **VirtIO**, paravirtualisé.
- L'**adresse MAC** est générée automatiquement.

### 📺 Affichage

| Type | Usage |
| --- | --- |
| **std** | Carte compatible standard, usage général |
| **cirrus** | Ancienne carte, pour la compatibilité avec de vieux systèmes |
| **vmware** | Adaptateur compatible VMware SVGA-II |
| **qxl** | Carte paravirtualisée, optimisée pour la console **SPICE** |
| **virtio-gl** | GPU virtuel avec accélération **3D** |

### 📟 Agent invité QEMU

L'**agent invité QEMU** est un petit service installé **dans** la VM, qui permet à l'hôte de communiquer avec le système invité :

- récupérer les **adresses IP** de la VM dans l'interface ;
- effectuer un **arrêt propre** fiable ;
- **figer le système de fichiers** (*fsfreeze*) avant un snapshot ou une sauvegarde, pour des données cohérentes.

```bash
# Dans la VM (Debian / Ubuntu)
sudo apt install qemu-guest-agent
sudo systemctl enable --now qemu-guest-agent

# Sur l'hôte Proxmox : activer l'option pour la VM 100
qm set 100 --agent enabled=1
```

## <RdIcon name="square-terminal" /> Gérer les VM avec `qm`

**`qm`** *(QEMU Manager)* est l'outil en ligne de commande de Proxmox VE pour les VM. Chaque commande prend le **VM ID** en argument.

### 📌 Cycle de vie

| Commande | Action |
| --- | --- |
| `qm list` | Lister les VM du nœud |
| `qm start 300` | Démarrer |
| `qm shutdown 300` | Arrêt propre (ACPI ou agent invité) |
| `qm shutdown 300 && qm wait 300 -timeout 40` | Arrêt propre, en attendant au plus 40 secondes |
| `qm stop 300` | Arrêt **brutal** |
| `qm reboot 300` | Redémarrer |
| `qm suspend 300` / `qm resume 300` | Mettre en pause / reprendre |
| `qm config 300` | Afficher la configuration |
| `qm set 300 --memory 4096 --cores 4` | Modifier la configuration |
| `qm destroy 300 --purge` | Supprimer la VM, ses disques, et ses références dans les ACL, la HA et les sauvegardes |

### 📌 Créer une VM

```bash
qm create 300 -ide0 local-lvm:4 -net0 e1000 -cdrom local:iso/proxmox-mailgateway_2.1.iso
```

- **`300`** : identifiant de la VM
- **`-ide0 local-lvm:4`** : disque IDE de **4 Go** sur le stockage `local-lvm`
- **`-net0 e1000`** : carte réseau Intel e1000 émulée
- **`-cdrom`** : image ISO à monter

📟 **Version optimisée**, avec les périphériques virtio recommandés :

```bash
qm create 301 --name srv-web --memory 2048 --cores 2 \
  --scsihw virtio-scsi-pci --scsi0 local-lvm:32 \
  --net0 virtio,bridge=vmbr0 \
  --cdrom local:iso/debian-12.iso --ostype l26 --agent enabled=1
```

### 📌 Gérer les disques

```bash
# Déplacer le disque scsi0 vers un autre stockage
qm move-disk 300 scsi0 other-storage

# Détacher le disque scsi1 de la VM 300 et le rattacher à la VM 400 comme scsi3
qm move-disk 300 scsi1 --target-vmid 400 --target-disk scsi3

# Agrandir un disque de 10 Go
qm disk resize 300 scsi0 +10G
```

### 📌 Snapshots

```bash
qm snapshot 300 avant-maj --description "Avant mise à jour"
qm listsnapshot 300
qm rollback 300 avant-maj
qm delsnapshot 300 avant-maj
```

## <RdIcon name="copy" /> Clonage et modèles

Le **clonage** crée une VM à partir d'une VM existante, sans refaire l'installation. Il en existe deux types.

![Fenêtre de clonage d'une VM dans Proxmox VE](../img/clone-vm.png)

### 🧑‍🤝‍🧑 Clone complet

Un **clone complet** est une **copie indépendante** de la VM d'origine :

- **aucune dépendance** avec la VM source : il peut être déplacé sur un autre stockage ;
- le **format de disque** peut être changé pendant le clonage ;
- l'opération est **plus lente** : toutes les données sont copiées.

### 👬 Clone lié

Un **clone lié** est plus rapide et économe en espace, mais reste dépendant de l'image source :

- il **partage l'image d'origine** en lecture seule et ne stocke que ses propres modifications (**copy-on-write**) ;
- sa création est **instantanée** et ne consomme pas d'espace au départ ;
- la VM source doit d'abord être convertie en **modèle** (*template*).

Limites :

- un clone lié **ne peut pas changer de stockage** ;
- le modèle doit être **conservé** tant qu'il existe des clones liés.

### 💻 Les modèles (templates)

Un **modèle** est une VM figée en **lecture seule**, qui sert de base aux clones :

- il ne peut **ni être modifié ni démarré**, pour préserver ses disques ;
- pour le faire évoluer, on crée un clone complet, on le modifie, puis on le convertit à son tour en modèle ;
- il garantit des VM **homogènes**, que l'on personnalise ensuite.

```bash
qm template 9000                              # convertir la VM 9000 en modèle
qm clone 9000 123 --name web-01               # clone lié (par défaut depuis un modèle)
qm clone 9000 124 --name web-02 --full        # clone complet
```

> 📖 ***Bon à savoir*** 
>
> Avant de convertir une VM Linux en modèle, on la « généralise » : suppression des clés SSH de l'hôte et vidage de `/etc/machine-id`, pour que chaque clone génère les siens. L'outil **cloud-init**, pris en charge par Proxmox, automatise la personnalisation de chaque clone (nom, utilisateur, clé SSH, réseau).

## <RdIcon name="move-right" /> Migration de VM

Dans un **cluster**, une VM peut être **migrée** d'un nœud à l'autre, pour équilibrer la charge ou libérer un serveur avant une maintenance.

```bash
qm migrate <vmid> <nœud-cible> [--online]
```

Exemple : migrer la VM **101** vers le nœud **proxmox02**

```bash
qm migrate 101 proxmox02            # migration hors ligne (VM arrêtée)
qm migrate 101 proxmox02 --online   # migration à chaud (VM en marche)
```

### 🛜 Migration en ligne (à chaud)

La VM **reste active** pendant la migration : sa mémoire est copiée vers le nœud cible pendant qu'elle tourne, puis l'exécution bascule en une fraction de seconde. Elle nécessite généralement un **stockage partagé** (NFS, Ceph, iSCSI…) accessible depuis les deux nœuds.

### ✖️ Migration hors ligne

Utilisée quand une courte interruption est acceptable, ou quand la migration à chaud est impossible (ressources locales). Elle est plus lente, car les disques locaux doivent souvent être copiés par le réseau :

1. arrêt de la VM sur le nœud source ;
2. copie des disques vers le nœud cible (sauf s'ils sont sur un stockage partagé) ;
3. redémarrage de la VM sur le nœud cible.

### ⚠️ Les ressources locales

Certaines ressources sont propres à un nœud et **ne migrent pas automatiquement** :

| Ressource | Après la migration |
| --- | --- |
| **Disques locaux** | Doivent être copiés vers le nœud cible |
| **Périphériques en passthrough** (GPU, carte réseau) | À reconfigurer selon le matériel du nœud cible |
| **Périphériques USB** | À reconnecter |

## <RdIcon name="file-input" /> Importer des VM et des images disque

### 🖥️ Depuis un autre hyperviseur

Une VM exportée de **VMware** ou **VirtualBox** se compose généralement d'une ou plusieurs **images disque** (`.vmdk`, `.qcow2`) et d'un fichier **OVF** décrivant sa configuration. Les différences de matériel émulé entre hyperviseurs peuvent poser problème :

- les **VM Windows** sont sensibles au changement de contrôleur de disque. On démarre la VM importée avec un disque **IDE** ou **SATA**, on installe les pilotes **virtio-win**, puis on passe en VirtIO SCSI. *(Pour les très anciennes versions de Windows, l'outil MergeIDE préparait la VM avant l'export.)*
- les **VM Linux et Unix** s'importent en général sans difficulté.

📟 **Importer une VM au format OVF** :

1. **Récupérer** les fichiers `.ovf` et `.vmdk` de la VM.
2. **Les copier** sur l'hôte Proxmox, par exemple avec `scp`.
3. **Importer** :

    ```bash
    qm importovf 999 nom-fichier.ovf local-lvm
    ```

    - **`999`** : identifiant de la nouvelle VM
    - **`nom-fichier.ovf`** : fichier de description
    - **`local-lvm`** : stockage cible

La commande crée la VM et importe ses disques. La configuration **réseau** doit ensuite être ajoutée à la main.

> 📖 ***Bon à savoir*** 
>
> Depuis Proxmox VE 8.2, un **assistant d'import** dans l'interface web permet aussi de récupérer directement les VM d'un serveur VMware ESXi.

### 📀 Ajouter une image disque existante

Pour créer une VM autour d'une image disque déjà prête (par exemple générée par un outil de construction d'images) :

```bash
qm create 600 --net0 virtio,bridge=vmbr0 --name vm600 --serial0 socket \
   --boot order=scsi0 --scsihw virtio-scsi-pci --ostype l26 \
   --scsi0 local-lvm:0,import-from=/path/to/dir/vm600.raw
```

| Option | Rôle |
| --- | --- |
| `--net0 virtio,bridge=vmbr0` | Carte réseau virtio sur le pont `vmbr0` |
| `--name vm600` | Nom de la VM |
| `--serial0 socket` | Port série, accessible avec `qm terminal 600` |
| `--boot order=scsi0` | Démarrage sur le disque SCSI |
| `--scsihw virtio-scsi-pci` | Contrôleur SCSI paravirtualisé |
| `--ostype l26` | Système Linux (noyau 2.6 et suivants) |
| `--scsi0 local-lvm:0,import-from=…` | Importe l'image comme premier disque |

## <RdIcon name="plug" /> PCI(e) passthrough

Le **passthrough** donne à une VM un accès **direct** à un périphérique physique de l'hôte (carte graphique, carte réseau…), en contournant la virtualisation :

- **performances** proches du natif, surtout pour les GPU ;
- **latence réduite**, essentielle pour les applications temps réel ;
- accès aux **fonctions matérielles** spécifiques (déchargement réseau, calcul GPU).

Limites :

- **Exclusivité** : le périphérique devient indisponible pour l'hôte et les autres VM.
- **Compatibilité** : le PCIe n'est disponible qu'avec le type de machine **q35** ; le PCI fonctionne avec **i440fx** et **q35**.
- **Prérequis** : l'**IOMMU** (Intel VT-d ou AMD-Vi) doit être activé dans le BIOS et le noyau.
- Une VM avec passthrough **ne peut pas migrer** à chaud.

## <RdIcon name="snowflake" /> Hibernation

L'**hibernation** enregistre l'**état complet** d'une VM (mémoire comprise) sur disque, puis l'arrête. Au démarrage suivant, elle reprend exactement là où elle s'était arrêtée : pratique avant une maintenance de l'hôte.

```bash
qm suspend 300 --todisk    # hiberner
qm start 300               # reprendre
```

- **`suspend`** seul met la VM en pause en mémoire ; **`--todisk`** écrit cet état sur disque.
- Le **stockage** utilisé pour l'état est choisi automatiquement s'il n'est pas précisé.
- La **durée** dépend de la quantité de mémoire et de la vitesse du stockage.

## <RdIcon name="clipboard-check" /> À retenir

- Les VM Proxmox reposent sur **QEMU/KVM** ; les périphériques **virtio** (disque VirtIO SCSI, réseau VirtIO) offrent les meilleures performances.
- L'**agent invité QEMU** permet l'arrêt propre, la remontée des IP et des sauvegardes cohérentes.
- **`qm`** gère tout le cycle de vie : `create`, `start`, `shutdown`, `set`, `snapshot`, `clone`, `migrate`, `destroy`.
- **Clone complet** = indépendant et plus lent ; **clone lié** = instantané, dépend d'un **modèle** en lecture seule.
- **Migration à chaud** : VM active, stockage partagé nécessaire ; **hors ligne** : VM arrêtée, disques copiés.
- **Passthrough** : accès direct au matériel, exclusif et non migrable. **Hibernation** : `qm suspend --todisk`.
