---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="hard-drive" /> Stockage
<ais />

## <RdIcon name="database" /> Le stockage dans Proxmox VE

Proxmox VE offre une grande **flexibilité** pour stocker les disques des VM, des conteneurs, les images ISO et les sauvegardes. On peut définir **autant de stockages** (*pools*) que nécessaire, locaux ou partagés.

### 💾 Local ou partagé

- **Local** : les données sont sur les disques de **chaque nœud** (LVM, ZFS, répertoire).
- **Partagé** : les données sont sur un **NAS** (NFS, CIFS) ou un **SAN** (iSCSI, Fibre Channel), ou sur un stockage distribué (Ceph), et accessibles par **tous les nœuds**.

> ✅ **À retenir :** avec un stockage partagé, tous les nœuds accèdent directement aux disques des VM. La **migration à chaud** se fait alors en quelques secondes, sans copier les disques.

### 🧩 Un système de plugins

La gestion des stockages est assurée par la bibliothèque **`libpve-storage-perl`**, organisée en **plugins** : chaque type de stockage est un plugin, ce qui rend le système **extensible**.

## <RdIcon name="layers" /> Les types de stockage

### 📁 Stockage au niveau fichier

Il donne accès à un **système de fichiers complet** (compatible **POSIX**), qui peut contenir tous les types de contenus : disques de VM, ISO, modèles, sauvegardes.

> 📖 ***POSIX*** 
>
> Norme IEEE qui définit une interface commune aux systèmes de type **UNIX** (fichiers, permissions, appels système), pour la **portabilité** des applications.

*Exemples : répertoire local, NFS, CIFS, CephFS, BTRFS.*

### 🟦 Stockage au niveau bloc

Il fournit des **volumes bruts** (des « disques ») pour les VM et les conteneurs. On ne peut pas y déposer d'autres fichiers (ISO, sauvegardes). La plupart prennent en charge **snapshots** et **clones**.

*Exemples : LVM, LVM-thin, iSCSI, Ceph RBD, ZFS.*

### 📋 Tableau récapitulatif

| **Stockage** | **Plugin** | **Niveau** | **Partagé** | **Snapshots** |
| --- | --- | --- | --- | --- |
| ZFS (local) | `zfspool` | les deux ¹ | non | oui |
| Répertoire | `dir` | fichier | non | non ² |
| BTRFS | `btrfs` | fichier | non | oui |
| NFS | `nfs` | fichier | oui | non ² |
| CIFS (SMB) | `cifs` | fichier | oui | non ² |
| Proxmox Backup Server | `pbs` | les deux | oui | — |
| CephFS | `cephfs` | fichier | oui | oui |
| LVM | `lvm` | bloc | non ³ | non |
| LVM-thin | `lvmthin` | bloc | non | oui |
| iSCSI (noyau) | `iscsi` | bloc | oui | non |
| iSCSI (libiscsi) | `iscsidirect` | bloc | oui | non |
| Ceph RBD | `rbd` | bloc | oui | oui |
| ZFS over iSCSI | `zfs` | bloc | oui | oui |

1. Les disques de VM sont stockés dans des **volumes ZFS** (*zvol*), qui sont des périphériques bloc ; les conteneurs, dans des systèmes de fichiers ZFS.
2. Sur un stockage fichier, les snapshots sont possibles en utilisant le format **qcow2**.
3. **LVM** peut être partagé s'il est construit sur un volume **iSCSI** ou **Fibre Channel**.

### 📀 Formats et fonctionnalités

- **Zvol ZFS** : les disques des VM y sont des périphériques bloc, avec **snapshots** et **réplication** entre nœuds.
- **qcow2** : sur un stockage fichier (répertoire, NFS), ce format apporte **snapshots** et **clones liés**, que le format **raw** ne permet pas.
- **LVM sur iSCSI ou Fibre Channel** : crée un stockage bloc **partagé** entre plusieurs hôtes, qui permet la migration à chaud.

## <RdIcon name="chart-pie" /> Le provisionnement fin (thin provisioning)

Avec le **provisionnement fin**, le stockage n'alloue que les blocs **réellement écrits**, même si la VM voit un disque plus grand.

> 📖 ***Exemple*** 
>
> Une VM dispose d'un disque de **32 Go**, mais n'y a écrit que **3 Go** : seuls **3 Go** sont occupés sur le stockage.

On peut ainsi créer des disques virtuels dont la somme dépasse l'espace réellement disponible (**surallocation**), et ajouter du stockage au fur et à mesure.

> ⚠️ **Attention : surveiller l'espace libre.** Si le stockage se remplit, les VM reçoivent des **erreurs d'entrée/sortie**, qui peuvent provoquer des incohérences et des **corruptions de données**. On évite donc une surallocation excessive, et on surveille l'espace disponible.

Le provisionnement fin est disponible sur **LVM-thin**, **ZFS** (option `sparse`), **Ceph RBD** et avec le format **qcow2**.

## <RdIcon name="file-cog" /> Configurer les stockages : `storage.cfg`

Toute la configuration des stockages tient dans un fichier unique, **`/etc/pve/storage.cfg`**. Comme il se trouve dans `/etc/pve`, il est **automatiquement partagé** avec tous les nœuds du cluster.

- Un **stockage partagé** y est déclaré une fois et accessible par tous les nœuds.
- Un **stockage local** y est déclaré une fois, mais chaque nœud utilise **ses propres** disques.

### 🗃️ Structure

Chaque stockage commence par une ligne `type: STORAGE_ID`, suivie de ses propriétés, indentées :

```text
dir: local
        path /var/lib/vz
        content iso,vztmpl,backup

# Stockage d'images par défaut d'une installation sur LVM
lvmthin: local-lvm
        thinpool data
        vgname pve
        content rootdir,images

# Stockage d'images par défaut d'une installation sur ZFS
zfspool: local-zfs
        pool rpool/data
        sparse
        content images,rootdir
```

- **`local`** : répertoire `/var/lib/vz`, pour les ISO, modèles de conteneurs et sauvegardes. Il est créé à l'installation.
- **`local-lvm`** : pool **LVM-thin** `data` du groupe de volumes `pve`, pour les disques des VM et des conteneurs.
- **`local-zfs`** : remplace `local-lvm` si Proxmox a été installé sur **ZFS**.

### 🏷️ Types de contenu

| Valeur de `content` | Contenu |
| --- | --- |
| `images` | Disques des VM |
| `rootdir` | Disques des conteneurs |
| `iso` | Images ISO |
| `vztmpl` | Modèles de conteneurs |
| `backup` | Sauvegardes `vzdump` |
| `snippets` | Fichiers annexes (scripts, cloud-init…) |

### 📥 Propriétés communes

| Propriété | Rôle |
| --- | --- |
| `nodes` | Nœuds autorisés à utiliser le stockage |
| `content` | Types de contenus acceptés |
| `shared` | Indique que le stockage est partagé entre les nœuds |
| `disable` | Désactive le stockage |
| `prune-backups` | Politique de rétention des sauvegardes |
| `format` | Format d'image par défaut (`raw`, `qcow2`…) |
| `preallocation` | Mode de pré-allocation des blocs |

> ⚠️ **Attention :**
> - Ne jamais déclarer **deux fois** le même stockage sous des noms différents : une même image aurait alors deux identifiants, ce qui provoque des conflits.
> - Ne jamais utiliser le même pool de stockage dans **deux clusters** différents : certaines opérations exigent un accès exclusif.

## <RdIcon name="tags" /> Les volumes

Un **volume** est une unité de données allouée dans un stockage (disque, ISO, modèle, sauvegarde). Il est désigné par un **VOLUME_ID** : le nom du stockage et celui du volume, séparés par `:`.

| Exemple de VOLUME_ID | Contenu |
| --- | --- |
| `local:230/example-image.raw` | Disque de la VM 230, stockage fichier |
| `local-lvm:vm-230-disk-0` | Disque de la VM 230, stockage LVM-thin |
| `local:iso/debian-12.7.0-amd64-netinst.iso` | Image ISO |
| `local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst` | Modèle de conteneur |
| `iscsi-storage:0.0.2.scsi-14f504e46494c4500494b5042546d2d646744372d31616d61` | Volume iSCSI |

- **Propriété** : chaque volume de disque appartient à une VM ou à un conteneur, indiqué par son numéro dans le nom (`230`).
- **Suppression** : quand on supprime une VM ou un conteneur, **tous ses volumes sont supprimés** avec lui.

📟 **Trouver le chemin réel d'un volume** sur l'hôte :

```bash
pvesm path local:230/example-image.raw
```

## <RdIcon name="square-terminal" /> Gérer le stockage avec `pvesm`

Le stockage se gère généralement depuis l'interface web (**Datacenter → Storage**), mais l'outil **`pvesm`** *(Proxmox VE Storage Manager)* permet de tout faire en ligne de commande.

📟 **Ajouter un stockage** :

```bash
pvesm add <TYPE> <STORAGE_ID> <OPTIONS>
pvesm add dir <STORAGE_ID> --path <PATH>
pvesm add nfs <STORAGE_ID> --path <PATH> --server <SERVER> --export <EXPORT>
pvesm add lvm <STORAGE_ID> --vgname <VGNAME>
pvesm add iscsi <STORAGE_ID> --portal <HOST[:PORT]> --target <TARGET>
```

📟 **Activer, désactiver, modifier** :

```bash
pvesm set <STORAGE_ID> --disable 1      # désactiver
pvesm set <STORAGE_ID> --disable 0      # réactiver
pvesm set <STORAGE_ID> --shared 1
pvesm set <STORAGE_ID> --content iso
pvesm set local --format qcow2
```

📟 **Retirer un stockage** de la configuration :

```bash
pvesm remove <STORAGE_ID>
```

Cette commande ne supprime **aucune donnée** et ne démonte rien : elle retire seulement la déclaration du stockage.

📟 **Allouer et libérer des volumes** :

```bash
pvesm alloc <STORAGE_ID> <VMID> <name> <size> [--format <raw|qcow2>]
pvesm alloc local <VMID> '' 4G           # 4 Go, nom généré automatiquement
pvesm free <VOLUME_ID>                   # détruit réellement les données !
```

📟 **Consulter** :

```bash
pvesm status                                 # état et remplissage de chaque stockage
pvesm list <STORAGE_ID>                      # contenu d'un stockage
pvesm list <STORAGE_ID> --vmid <VMID>        # volumes d'une VM
pvesm list <STORAGE_ID> --content iso        # images ISO
pvesm list <STORAGE_ID> --content vztmpl     # modèles de conteneurs
pvesm path <VOLUME_ID>                       # chemin sur le système de fichiers
```

📟 **Exporter un volume**, par exemple pour le déplacer vers un autre environnement :

```bash
pvesm export local:103/vm-103-disk-0.qcow2 qcow2+size /chemin/vm-103-disk-0.export --with-snapshots 1
```

Le fichier produit est un **flux** au format propre à Proxmox (`qcow2+size`) : il ne s'utilise pas directement comme disque, il se réimporte avec `pvesm import`.

## <RdIcon name="plug" /> Les principaux backends

### 📂 Répertoire (`dir`)

Un **répertoire local** ou un **partage déjà monté** peut servir de stockage fichier. Proxmox y range chaque type de contenu dans un sous-dossier :

| Type de contenu | Sous-dossier |
| --- | --- |
| Disques de VM | `images/<VMID>/` |
| Images ISO | `template/iso/` |
| Modèles de conteneurs | `template/cache/` |
| Sauvegardes | `dump/` |
| Snippets | `snippets/` |

Propriétés spécifiques :

- **`path`** : chemin absolu du répertoire (ex. `/mnt/data`) ;
- **`content-dirs`** *(optionnel)* : sous-dossiers personnalisés, au format `type=chemin`.

```text
dir: backup
        path /mnt/backup
        content backup
        prune-backups keep-last=7
        max-protected-backups 3
        content-dirs backup=custom/backup/dir
```

Ce stockage `backup` n'accueille que des sauvegardes, conserve les **7 dernières**, autorise au plus **3 sauvegardes protégées** par invité, et range les sauvegardes dans un sous-dossier personnalisé.

### 🔙 NFS (`nfs`)

**NFS** est un système de fichiers en réseau : il permet d'accéder à des fichiers distants comme s'ils étaient locaux. Le backend NFS étend le backend répertoire : Proxmox **monte lui-même** le partage, sans modifier `/etc/fstab`, et vérifie la disponibilité du serveur. Un stockage NFS est toujours **partagé**.

![Ajout d'un stockage NFS depuis Datacenter → Storage](../img/stockage-nfs.png)

| Propriété | Rôle |
| --- | --- |
| `server` | Adresse du serveur NFS (une **IP** est recommandée, pour ne pas dépendre du DNS) |
| `export` | Chemin exporté par le serveur (la commande `pvesm scan nfs <serveur>` les liste) |
| `path` | Point de montage local (par défaut `/mnt/pve/<STORAGE_ID>/`) |
| `options` | Options de montage NFS (voir `man nfs`) |

```text
nfs: iso-templates
        path /mnt/pve/iso-templates
        server 10.0.0.10
        export /space/iso-templates
        options vers=3,soft
        content iso,vztmpl
```

> 💡 **Astuce : l'option `soft`.** Par défaut, une requête NFS sans réponse est **réessayée indéfiniment**, ce qui peut bloquer des processus. Avec `soft`, le client abandonne après **trois** tentatives et renvoie une erreur. À réserver aux contenus en **lecture seule** (ISO, modèles), car une écriture interrompue peut corrompre les données.

### 🗄️ Proxmox Backup Server (`pbs`)

**Proxmox Backup Server** (PBS) est la solution de sauvegarde dédiée de l'éditeur. Il ne stocke que des **sauvegardes** : au niveau bloc pour les VM, au niveau fichier pour les conteneurs, avec **déduplication**.

![Ajout d'un Proxmox Backup Server comme stockage](../img/stockage-pbs.png)

| Propriété | Rôle |
| --- | --- |
| `server` | Adresse du serveur *(obligatoire)* |
| `username` | Compte utilisé, par exemple `archiver@pbs` *(obligatoire)* |
| `password` | Mot de passe, stocké dans `/etc/pve/priv/storage/<STORAGE-ID>.pw` *(obligatoire)* |
| `datastore` | Identifiant du datastore sur le serveur *(obligatoire)* |
| `fingerprint` | Empreinte du certificat TLS de PBS, obligatoire s'il est auto-signé |
| `encryption-key` | Clé de **chiffrement côté client** *(optionnel)* |
| `master-pubkey` | Clé publique RSA qui chiffre la clé de sauvegarde *(optionnel)* |

```text
pbs: backup
        datastore main
        server enya.proxmox.com
        content backup
        fingerprint 09:54:ef:..snip..:88:af:47:fe:4c:3b:cf:8b:26:88:0b:4e:3c:b2
        prune-backups keep-all=1
        username archiver@pbs
```

📟 **Ajout en ligne de commande** :

```bash
pvesm add pbs <id> --server <server> --datastore <datastore> --username <username> --fingerprint 00:B4:... --password
```

🔢 **Chiffrement** : PBS peut chiffrer les sauvegardes **côté client** en **AES-256-GCM**. La clé est stockée dans `/etc/pve/priv/storage/<STORAGE-ID>.enc`, accessible à root uniquement.

> ⚠️ **Attention :** sans la clé, les sauvegardes chiffrées sont **irrécupérables**. On en conserve une copie **en dehors** de Proxmox et des sauvegardes elles-mêmes.

### 📍 ZFS local (`zfspool`)

**ZFS** est à la fois un système de fichiers et un gestionnaire de volumes. Il regroupe les disques en **pools** et garantit l'**intégrité** des données (sommes de contrôle). Le backend apporte : **snapshots**, **réplication**, **provisionnement fin**, **compression**, **déduplication** et **chiffrement**.

| Propriété | Rôle |
| --- | --- |
| `pool` | Pool ou système de fichiers ZFS utilisé |
| `blocksize` | Taille de bloc des zvol |
| `sparse` | Active le provisionnement fin |
| `mountpoint` | Point de montage (par défaut `/<pool>`) |

```text
zfspool: vmdata
        pool tank/vmdata
        content rootdir,images
        sparse
```

### 💾 LVM (`lvm`) et LVM-thin (`lvmthin`)

**LVM** regroupe des disques physiques en **groupes de volumes**, puis les découpe en **volumes logiques** (voir [Organiser et partager son stockage](/environnement/linux/admin/stockage)). Proxmox crée un volume logique par disque de VM.

| Propriété | Rôle |
| --- | --- |
| `vgname` | Nom du groupe de volumes LVM, qui doit déjà exister |
| `base` | Volume de base à activer avant l'accès (utile pour LVM sur iSCSI) |
| `saferemove` | Efface les données lors de la suppression d'un volume |
| `saferemove_throughput` | Débit de cet effacement |

```text
lvm: myspace
        vgname myspace
        content rootdir,images
```

- **LVM** « épais » ne gère **pas les snapshots**, mais peut être **partagé** au-dessus d'iSCSI ou de Fibre Channel.
- **LVM-thin** (`local-lvm` par défaut) gère **snapshots** et **provisionnement fin**, mais reste **local**.

### 🌐 iSCSI (`iscsi`)

**iSCSI** transporte des commandes de stockage sur un réseau IP : un disque distant (une **LUN** sur une **cible** iSCSI) apparaît comme un disque local. La plupart des baies de stockage le proposent, ainsi que des solutions libres comme **OpenMediaVault** ou **TrueNAS**.

Le client iSCSI n'est pas installé par défaut :

```bash
apt install open-iscsi
```

Il se gère ensuite avec l'outil `iscsiadm`. Propriétés spécifiques : **`portal`** (adresse du serveur, port optionnel) et **`target`** (nom de la cible).

```text
iscsi: mynas
     portal 10.10.10.1
     target iqn.2006-01.openfiler.com:tsn.dcb5aaaddd
     content none
```

`content none` indique qu'on ne crée **pas** de disques directement sur les LUN. La méthode recommandée consiste à créer un groupe de volumes **LVM au-dessus de la LUN**, puis à déclarer ce LVM comme stockage partagé.

### 🐙 CephFS (`cephfs`)

**Ceph** est un système de stockage **distribué** : les données sont réparties et **répliquées** sur plusieurs serveurs. **CephFS** en est la partie système de fichiers, compatible POSIX.

- **Redondance et disponibilité** : la perte d'un serveur n'entraîne pas de perte de données.
- **Scalabilité** : on ajoute de la capacité en ajoutant des serveurs, sans interruption.
- **Auto-réparation** : Ceph recrée automatiquement les copies manquantes.
- **Gestion intégrée** : Ceph s'installe et s'administre depuis l'interface Proxmox (**Nœud → Ceph**).

![Installation de Ceph depuis l'interface d'un nœud Proxmox](../img/ceph-installation.png)

| Propriété | Rôle |
| --- | --- |
| `fs-name` | Nom du système de fichiers CephFS |
| `monhost` | Adresses des moniteurs Ceph (inutile si Ceph tourne sur le cluster Proxmox) |
| `path` | Point de montage local (par défaut `/mnt/pve/<STORAGE_ID>/`) |
| `username` | Utilisateur Ceph (pour un cluster Ceph externe) |
| `subdir` | Sous-dossier à monter (par défaut `/`) |
| `fuse` | Monter via FUSE plutôt qu'avec le client du noyau |

![Ajout d'un stockage CephFS](../img/stockage-cephfs.png)

Pour un cluster Ceph **externe**, il faut aussi fournir la **clé secrète** de l'utilisateur si l'authentification `cephx` est activée.

> 📖 ***Bon à savoir*** 
>
> Pour les **disques des VM**, on utilise plutôt **Ceph RBD** (stockage bloc). CephFS sert surtout aux ISO, modèles et sauvegardes partagés entre les nœuds.

## <RdIcon name="clipboard-check" /> À retenir

- Stockage **local** (propre à chaque nœud) ou **partagé** (NFS, iSCSI, Ceph), indispensable pour une migration à chaud rapide.
- Stockage **fichier** (répertoire, NFS, CephFS : tous types de contenus) ou **bloc** (LVM, iSCSI, RBD, ZFS : disques uniquement).
- Les snapshots nécessitent un stockage qui les gère (ZFS, LVM-thin, Ceph) ou le format **qcow2** sur un stockage fichier.
- Le **provisionnement fin** n'alloue que l'espace écrit : il faut **surveiller** le remplissage.
- Toute la configuration est dans **`/etc/pve/storage.cfg`**, partagé par le cluster.
- Un volume se désigne par `stockage:volume`, et se gère avec **`pvesm`** (`add`, `set`, `remove`, `alloc`, `free`, `status`, `list`, `path`).
