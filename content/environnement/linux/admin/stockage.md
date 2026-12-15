---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="hard-drive-download" /> Organiser et partager son stockage
<ais />

Ce cours se divise en deux parties : la **gestion du stockage** (disques, partitions, LVM), puis le **partage de fichiers** avec un serveur **FTP**.

## <RdIcon name="hard-drive" /> Les concepts fondamentaux du stockage

La gestion du stockage regroupe les outils et méthodes qui permettent d'organiser les données et d'en assurer la disponibilité. Les notions essentielles :

- **Disques** : supports de stockage physiques
    - disques durs (HDD)
    - SSD et NVMe (stockage flash, **sans pièces mobiles**)
    - clés USB
- **Partitions** : **divisions logiques** d'un disque, formatées pour stocker des données.
- **Systèmes de fichiers** : organisent les données sur une partition.
    - **ext4** : système par défaut de la plupart des distributions
    - **XFS** : performant pour les gros volumes de données
    - **Btrfs** : fonctionnalités avancées (snapshots, compression)
- **Points de montage** : dossiers de l'arborescence par lesquels on accède au contenu d'une partition (ex. `/home`, `/mnt/data`).

📟 **Voir les disques et partitions** :

```bash
lsblk -f          # arborescence disques → partitions, avec système de fichiers et point de montage
sudo fdisk -l     # détail des tables de partitions
df -h             # espace utilisé par système de fichiers monté
```

## <RdIcon name="layout-grid" /> Méthode 1 : le partitionnement standard

Lors de l'installation de Linux ou de l'ajout d'un disque, on le divise en **partitions** pour séparer le système, les applications et les données personnelles. La méthode standard est simple et adaptée aux systèmes dont les besoins de stockage évoluent peu.

### 🎼 Qu'est-ce qu'une partition ?

Une partition est une **division logique** d'un disque physique, que le système traite comme un disque distinct.

***Partitions classiques sous Linux :***

- **`/boot`** : fichiers de démarrage du système
- **`/`** (racine) : système d'exploitation et configuration
- **`/home`** : fichiers personnels des utilisateurs
- **swap** : extension de la mémoire vive

> 💡 Le **swap** est une zone du disque utilisée comme mémoire virtuelle quand la RAM est insuffisante. Plus lent que la RAM, il évite cependant les plantages en cas de surcharge mémoire. Une utilisation excessive ralentit le système.

### 🎛️ Types de partitions (table MBR)

- **Partition principale** : jusqu'à **4** par disque
- **Partition étendue** : une partition principale particulière, qui sert de **conteneur** pour dépasser la limite de 4
- **Partition logique** : créée **à l'intérieur** de la partition étendue ; elle s'utilise comme une partition principale

La limite de 4 partitions principales vient de la structure du secteur de démarrage **MBR** : sa table ne contient que 4 emplacements. La partition étendue et ses partitions logiques contournent cette limite.

::: info 🔍 MBR ou GPT ?
Cette limite de 4 ne concerne que les tables **MBR** (anciennes, limitées aux disques de 2 To). Les tables **GPT**, standard sur les machines UEFI récentes, acceptent jusqu'à **128 partitions** sans notion de partition étendue ou logique.
:::

### 🧰 Outils de partitionnement

- **`fdisk`** : outil en ligne de commande (MBR et GPT dans les versions récentes)
- **`parted`** : alternative orientée GPT, adaptée aux disques de plus de 2 To
- **GParted** : interface graphique

### 💻 Exemple : préparer un nouveau disque

```bash
sudo fdisk /dev/sdb                  # n = nouvelle partition, w = écrire la table
sudo mkfs.ext4 /dev/sdb1             # formater en ext4
sudo mkdir -p /mnt/data
sudo mount /dev/sdb1 /mnt/data       # monter (temporaire)
sudo blkid /dev/sdb1                 # récupérer l'UUID pour un montage permanent
```

Pour un montage **permanent**, on ajoute une ligne dans `/etc/fstab` :

```
UUID=xxxx-xxxx  /mnt/data  ext4  defaults  0  2
```

Puis on vérifie sans redémarrer avec `sudo mount -a`.

> ⚠️ Une erreur dans `/etc/fstab` peut bloquer le démarrage : toujours tester avec `sudo mount -a` avant de redémarrer.

### ✅ 🟥 Avantages et inconvénients

| **Avantages** | **Inconvénients** |
| --- | --- |
| **Simplicité** : facile à comprendre et à mettre en place | **Manque de flexibilité** : redimensionner une partition ou ajouter de l'espace est compliqué, surtout si elle contient des données |
| **Contrôle** : maîtrise directe de la configuration des partitions | **Limite des partitions principales** (MBR) : 4 au maximum sans partition étendue |
| **Compatibilité** : supporté par toutes les distributions et tous les matériels | |

## <RdIcon name="layers" /> Méthode 2 : LVM (Logical Volume Manager)

**LVM** est une méthode avancée et plus flexible : il permet de gérer dynamiquement l'espace disque, ce qui le rend très utile sur les serveurs et dans les centres de données.

### ❔ Qu'est-ce que LVM ?

LVM est une **couche logicielle** entre le système d'exploitation et les disques. Elle regroupe plusieurs disques en un **groupe de volumes**, découpé ensuite en **volumes logiques** redimensionnables.

### 🧱 Composants

- **PV** (*Physical Volume*) : disque ou partition physique intégré à LVM
- **VG** (*Volume Group*) : ensemble de PV mis en commun
- **LV** (*Logical Volume*) : espace de stockage virtuel découpé dans le VG, qu'on formate et monte comme une partition

```text
 /dev/sdb   /dev/sdc        ← disques
    │          │
   PV         PV            ← pvcreate
    └────┬─────┘
        VG  vg_data         ← vgcreate
    ┌────┴─────┐
  LV web    LV backup       ← lvcreate, puis mkfs + mount
```

### 💻 Commandes essentielles

```bash
# 1. Déclarer les disques comme volumes physiques
sudo pvcreate /dev/sdb /dev/sdc

# 2. Les regrouper dans un groupe de volumes
sudo vgcreate vg_data /dev/sdb /dev/sdc

# 3. Créer un volume logique de 20 Go
sudo lvcreate -n lv_web -L 20G vg_data

# 4. Formater et monter
sudo mkfs.ext4 /dev/vg_data/lv_web
sudo mount /dev/vg_data/lv_web /var/www

# Agrandir à chaud de 5 Go (et le système de fichiers avec -r)
sudo lvextend -r -L +5G /dev/vg_data/lv_web

# Ajouter un disque au groupe
sudo vgextend vg_data /dev/sdd

# Consulter l'état
sudo pvs ; sudo vgs ; sudo lvs
```

### ✅ 🟥 Avantages et inconvénients

| **Avantages** | **Inconvénients** |
| --- | --- |
| **Flexibilité** : ajout et retrait d'espace facilités | **Complexité** : plus difficile à configurer et à gérer que le partitionnement standard |
| **Snapshots** : instantanés pour les sauvegardes ou les tests | **Performance** : légère surcharge, rarement perceptible |
| **Gestion unifiée** : plusieurs disques combinés en un seul espace | |
| **Redimensionnement à chaud** : sans redémarrage, idéal pour les serveurs | |

### 🧭 Bonnes pratiques

- **Sauvegarder avant** de supprimer ou modifier des partitions et volumes : la perte de données est **irréversible**.
- Choisir le **partitionnement standard** pour la simplicité, **LVM** pour la flexibilité.
- Surveiller l'usage du **swap** pour éviter les ralentissements.

## <RdIcon name="folder-sync" /> Fonctionnement d'un serveur FTP

Un serveur **FTP** (*File Transfer Protocol*) permet de transférer des fichiers entre un client et un serveur via le réseau. Il repose sur une architecture **client-serveur** et sur le protocole **TCP**.

### 🏗️ Architecture client-serveur

Le **serveur** attend les connexions et gère les transferts ; le **client** (FileZilla, commande `ftp`…) initie la connexion, puis envoie ou récupère les fichiers.

FTP utilise **deux canaux** distincts : un pour les **commandes**, un pour les **données**.

### 🚄 Modes de transfert

- **Mode actif** : le client ouvre la connexion de commandes (port 21) ; c'est le **serveur** qui se connecte en retour au client pour les données (depuis le port 20).
- **Mode passif** : le client établit **toutes** les connexions, vers un port de données choisi par le serveur. Cela évite les problèmes de pare-feu et de NAT côté client.

### 🚢 Ports

- **Port 21** : commandes
- **Port 20** : données en mode actif (port variable en mode passif)

### 🛡️ Sécurité

FTP transmet identifiants et fichiers **en clair**. Deux alternatives sécurisées existent :

- **FTPS** : FTP avec chiffrement TLS
- **SFTP** : protocole différent, qui passe par **SSH** (port 22)

### 🛜 Déroulement d'une connexion

1. **Authentification** : sur le port 21, avec identifiants
2. **Connexion de données** : ouverture du canal de transfert
3. **Transfert** : échange de fichiers et de commandes

### 🪧 Permissions et journalisation

- **Lecture seule** : téléchargement uniquement
- **Lecture-écriture** : téléchargement et envoi
- **Anonyme** : accès limité sans authentification

Le serveur **journalise** les connexions, déconnexions, tentatives d'authentification et transferts, pour la sécurité et l'audit.

## <RdIcon name="server-cog" /> Mettre en place un serveur FTP avec vsftpd

**Prérequis** : une machine Linux (Debian/Ubuntu) et les droits `sudo`.

### 1️⃣ Installation

```bash
sudo apt update
sudo apt install vsftpd
```

### 2️⃣ Configuration

On sauvegarde la configuration d'origine avant de la modifier :

```bash
sudo cp /etc/vsftpd.conf /etc/vsftpd.conf.bak
sudo nano /etc/vsftpd.conf
```

Paramètres essentiels :

```ini
# Pas d'accès anonyme, connexion des utilisateurs locaux, envoi autorisé
anonymous_enable=NO
local_enable=YES
write_enable=YES

# Enfermer chaque utilisateur dans son dossier
chroot_local_user=YES

# Dossier racine FTP de chaque utilisateur (voir étape 3)
user_sub_token=$USER
local_root=/home/$USER/ftp

# Plage de ports pour le mode passif
pasv_min_port=40000
pasv_max_port=40100
```

> ⚠️ vsftpd n'accepte pas de commentaire en fin de ligne : un `#` doit toujours être en début de ligne.

### 3️⃣ Utilisateur et arborescence

```bash
sudo adduser ftpuser                                # crée l'utilisateur et son mot de passe
sudo mkdir -p /home/ftpuser/ftp/files
sudo chown nobody:nogroup /home/ftpuser/ftp         # racine du chroot : non modifiable
sudo chmod a-w /home/ftpuser/ftp
sudo chown ftpuser:ftpuser /home/ftpuser/ftp/files  # dossier où l'utilisateur peut écrire
```

> 💡 Avec `chroot_local_user=YES`, vsftpd refuse que la racine du chroot soit accessible en écriture par l'utilisateur. D'où cette structure : une racine `ftp/` en lecture seule, et un sous-dossier `files/` qui lui appartient.

### 4️⃣ Démarrage du service

```bash
sudo systemctl restart vsftpd
sudo systemctl enable vsftpd
```

### 5️⃣ Pare-feu

```bash
sudo ufw allow 20:21/tcp
sudo ufw allow 40000:40100/tcp    # ports du mode passif
```

### 6️⃣ Test

Avec un client graphique (FileZilla) ou depuis le terminal :

```bash
ftp <adresse_IP_du_serveur>
```

## <RdIcon name="terminal" /> Commandes FTP essentielles

Une fois connecté avec `ftp <adresse>` :

| Commande | Action |
| --- | --- |
| `ls` | Lister les fichiers distants |
| `cd <dossier>` | Changer de répertoire distant |
| `get <fichier>` | Télécharger un fichier |
| `put <fichier>` | Envoyer un fichier |
| `mkdir <dossier>` | Créer un répertoire |
| `delete <fichier>` | Supprimer un fichier |
| `bye` | Se déconnecter |

### 🧭 Bonnes pratiques

- Privilégier **SFTP** ou **FTPS** dès que le réseau n'est pas de confiance.
- Restreindre les permissions (`chroot_local_user`, pas d'accès anonyme).
- Journaliser l'activité pour l'audit et la sécurité.
- Tester les connexions après chaque modification de configuration.

## <RdIcon name="clipboard-check" /> À retenir

- **Stockage** : disques, partitions (principale, étendue, logique), systèmes de fichiers (ext4, XFS, Btrfs), points de montage, swap.
- **Partitionnement standard** : simple et compatible, mais rigide (limite de 4 partitions principales en MBR).
- **LVM** : PV → VG → LV ; redimensionnement à chaud, snapshots, multi-disques.
- **Commandes clés** : `lsblk`, `fdisk`, `parted`, `mkfs`, `mount`, `pvcreate`, `vgcreate`, `lvcreate`, `lvextend`.
- **FTP** : client-serveur sur TCP, modes actif/passif, ports 20 et 21, non chiffré → préférer **FTPS** ou **SFTP**.
- **vsftpd** : `apt install vsftpd`, `/etc/vsftpd.conf`, `systemctl`, `ufw`, test avec `ftp`.
