---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="hard-drive" /> Stockage sur RHEL
<ais />

> 📖 ***Rappel*** 
>
> Les partitions, les tables MBR et les bases de **LVM** (volumes physiques, groupes, volumes logiques) sont présentées dans [Organiser et partager son stockage](/environnement/linux/admin/stockage). Ce cours ajoute GPT, les systèmes de fichiers de RHEL, les fonctions avancées de LVM, le RAID, le stockage réseau et le chiffrement.

## <RdIcon name="layout-list" /> Les partitions GPT

**GPT** (*GUID Partition Table*) remplace **MBR** : jusqu'à 128 partitions, des disques de plus de 2 To, et une copie de sauvegarde de la table en fin de disque. C'est la table utilisée avec **UEFI**.

```bash
lsblk -f                         # disques, partitions, systèmes de fichiers, UUID
blkid                            # UUID et types
```

### 🔧 Avec `parted`

```bash
parted /dev/sdb mklabel gpt
parted /dev/sdb mkpart donnees xfs 1MiB 20GiB
parted /dev/sdb mkpart lvm 20GiB 100%
parted /dev/sdb set 2 lvm on
parted /dev/sdb print
udevadm settle                   # attendre que le noyau crée /dev/sdb1 et /dev/sdb2
```

`parted` applique chaque commande **immédiatement**, sans confirmation.

### 🔧 Avec `fdisk` ou `gdisk`

`fdisk` gère aussi GPT (commande **`g`** pour créer une table GPT), et n'écrit rien avant la commande **`w`** :

| Touche | Action |
| --- | --- |
| `g` | Nouvelle table GPT |
| `n` | Nouvelle partition (taille : `+10G`) |
| `t` | Type (`lvm`, `swap`, `raid`, `linux`) |
| `p` | Afficher |
| `w` / `q` | Écrire et quitter / quitter sans rien écrire |

## <RdIcon name="file-stack" /> Les systèmes de fichiers

### 🆚 XFS ou ext4 ?

| | **XFS** | **ext4** |
| --- | --- | --- |
| Statut sur RHEL | **Par défaut** | Pris en charge |
| Taille maximale | Très grande (pétaoctets) | 50 To sur RHEL |
| Agrandir | Oui, **monté uniquement** (`xfs_growfs`) | Oui, à chaud (`resize2fs`) |
| **Réduire** | **Impossible** | Oui, démonté |
| Points forts | Gros fichiers, parallélisme | Petits volumes, réduction possible |

```bash
mkfs.xfs /dev/vg_data/lv_web
mkfs.ext4 /dev/sdb1
xfs_admin -L WEB /dev/vg_data/lv_web     # étiquette (e2label pour ext4)
xfs_info /srv/web
xfs_repair /dev/vg_data/lv_web           # réparer (démonté)
fsck.ext4 -f /dev/sdb1
```

> ⚠️ **Attention :** un volume XFS **ne se réduit pas**. Pour le rétrécir, il faut sauvegarder, recréer et restaurer. On dimensionne donc les volumes XFS au plus juste, et on les agrandit au besoin.

### 📌 `/etc/fstab` et les UUID

Les noms `/dev/sdb1` peuvent changer d'un démarrage à l'autre (ordre de détection). On monte donc par **UUID**, ou par le chemin LVM qui est stable :

```text
# périphérique                              point de montage  type  options          dump fsck
UUID=3f1c2a4e-8b7d-4e2f-9a61-2c5d8e7f9a10   /data            xfs   defaults          0 0
/dev/mapper/vg_data-lv_web                  /srv/web         xfs   defaults,noatime  0 0
UUID=9b2e...                                /backup          ext4  defaults,nofail   0 2
```

```bash
findmnt --verify                 # vérifier fstab AVANT de redémarrer
mount -a                         # monter tout ce qui ne l'est pas
systemctl daemon-reload          # systemd génère des units .mount depuis fstab
```

- **`nofail`** : le démarrage continue même si le disque est absent (disques externes, réseau).
- **`_netdev`** : attendre le réseau (iSCSI, NFS).

> ⚠️ **Attention :** une erreur dans `/etc/fstab` envoie le système en **mode emergency** au démarrage (voir [Système et services](./systeme)). `findmnt --verify` évite la mauvaise surprise.

## <RdIcon name="layers" /> LVM avancé

### 📈 Agrandir à chaud

```bash
pvcreate /dev/sdc
vgextend vg_data /dev/sdc
lvextend -r -L +10G /dev/vg_data/lv_web      # -r agrandit aussi le système de fichiers
lvextend -r -l +100%FREE /dev/vg_data/lv_web  # tout l'espace libre du groupe
```

Sans `-r`, il faut agrandir le système de fichiers ensuite : `xfs_growfs /srv/web` (XFS, sur le point de montage) ou `resize2fs /dev/vg_data/lv_web` (ext4).

Si c'est le disque d'une **VM** qui a été agrandi, on agrandit d'abord la partition puis le volume physique :

```bash
growpart /dev/vda 2              # paquet cloud-utils-growpart
pvresize /dev/vda2
lvextend -r -l +100%FREE /dev/rhel/root
```

### 📸 Les snapshots

Un **snapshot LVM** fige l'état d'un volume à un instant. Il ne stocke que les **blocs modifiés** depuis sa création (*copy-on-write*) : il lui faut assez de place pour absorber les écritures pendant sa durée de vie.

```bash
lvcreate -s -L 5G -n lv_web_snap /dev/vg_data/lv_web   # snapshot de 5 Go
lvs                                                     # la colonne Data% montre son remplissage
mount -o ro,nouuid /dev/vg_data/lv_web_snap /mnt/snap   # nouuid : obligatoire pour XFS
# ... sauvegarder /mnt/snap ...
umount /mnt/snap
lvremove /dev/vg_data/lv_web_snap

lvconvert --merge /dev/vg_data/lv_web_snap   # OU revenir à l'état du snapshot
```

> ⚠️ **Attention :** un snapshot **plein** devient **invalide** et inutilisable. Les snapshots classiques ralentissent aussi les écritures : on les garde le temps d'une sauvegarde ou d'une intervention, pas des semaines.

### 🪶 Le thin provisioning

Un **pool fin** (*thin pool*) permet de créer des volumes dont la taille annoncée **dépasse** l'espace réel : l'espace n'est consommé qu'à l'écriture.

```bash
lvcreate --type thin-pool -L 100G -n pool vg_data          # pool de 100 Go réels
lvcreate -V 80G --thin -n lv_app1 vg_data/pool             # volume de 80 Go annoncés
lvcreate -V 80G --thin -n lv_app2 vg_data/pool             # 160 Go annoncés pour 100 réels
lvcreate -s -n lv_app1_snap vg_data/lv_app1                # snapshot fin : instantané et sans taille
lvs -a vg_data
```

> ⚠️ **Attention :** si le pool se remplit, **toutes** les écritures des volumes qu'il contient échouent. On surveille `Data%` et `Meta%`, et on active l'extension automatique dans `/etc/lvm/lvm.conf` (`thin_pool_autoextend_threshold = 80`, `thin_pool_autoextend_percent = 20`).

## <RdIcon name="database" /> Swap, RAID et quotas

### 🔁 Le swap

```bash
lvcreate -L 4G -n lv_swap vg_data
mkswap /dev/vg_data/lv_swap
swapon /dev/vg_data/lv_swap
echo "/dev/vg_data/lv_swap none swap defaults 0 0" >> /etc/fstab
swapon --show
free -h
```

Un **fichier** de swap fonctionne aussi (`dd if=/dev/zero of=/swapfile bs=1M count=4096`, `chmod 600`, `mkswap`, `swapon`). La gestion de la mémoire et de la `swappiness` est détaillée dans [Gérer les performances](/environnement/linux/admin/performances).

### 🧮 Le RAID logiciel avec `mdadm`

| Niveau | Principe | Disques min. | Tolère la perte de |
| --- | --- | --- | --- |
| **RAID 0** | Répartition (*striping*) | 2 | **Aucun** disque |
| **RAID 1** | Miroir | 2 | Tous sauf un |
| **RAID 5** | Répartition + parité | 3 | 1 disque |
| **RAID 6** | Répartition + double parité | 4 | 2 disques |
| **RAID 10** | Miroirs répartis | 4 | 1 par miroir |

```bash
mdadm --create /dev/md0 --level=1 --raid-devices=2 /dev/sdb /dev/sdc
cat /proc/mdstat                         # état et progression de la synchronisation
mdadm --detail /dev/md0
mdadm --detail --scan >> /etc/mdadm.conf # assembler le RAID au démarrage
mkfs.xfs /dev/md0

# Remplacer un disque défaillant
mdadm /dev/md0 --fail /dev/sdc --remove /dev/sdc
mdadm /dev/md0 --add /dev/sdd
```

Le service `mdmonitor` envoie un courriel en cas de panne (`MAILADDR` dans `/etc/mdadm.conf`).

> 💡 Le RAID protège contre la **panne d'un disque**, pas contre une suppression ou un rançongiciel : il ne remplace pas une sauvegarde.

### 📏 Les quotas

Les **quotas** limitent l'espace et le nombre de fichiers par utilisateur, groupe ou projet. Sur XFS, ils s'activent au **montage** :

```text
# /etc/fstab
/dev/vg_data/lv_home  /home  xfs  defaults,uquota,gquota  0 0
```

```bash
umount /home && mount /home          # les options de quota exigent un remontage
xfs_quota -x -c 'limit bsoft=900m bhard=1g isoft=9000 ihard=10000 alice' /home
xfs_quota -x -c 'report -h' /home
xfs_quota -c 'quota -h' /home        # côté utilisateur
```

- **Limite douce** (*soft*) : peut être dépassée pendant un délai de grâce (7 jours par défaut).
- **Limite dure** (*hard*) : jamais dépassée.

Sur ext4 : options `usrquota,grpquota`, puis `quotacheck -cug`, `quotaon` et `edquota`.

## <RdIcon name="network" /> Le stockage réseau

### 📂 Serveur NFS

```bash
dnf install nfs-utils
mkdir -p /exports/projets
```

```text
# /etc/exports
/exports/projets   192.168.10.0/24(rw,sync,root_squash)
/exports/iso       *(ro)
```

```bash
systemctl enable --now nfs-server
exportfs -rav                    # appliquer /etc/exports
exportfs -v
firewall-cmd --permanent --add-service=nfs
firewall-cmd --reload
```

| Option | Effet |
| --- | --- |
| `rw` / `ro` | Lecture-écriture / lecture seule |
| `sync` | Écrire sur disque avant de répondre (sûr) |
| `root_squash` | Root du client devient `nobody` (**défaut**, à garder) |
| `no_root_squash` | Root du client reste root : à éviter, sauf besoin précis (stockage de VM) |

RHEL utilise **NFSv4** par défaut : un seul port, **TCP 2049**. NFSv3 demande aussi `rpc-bind` et `mountd`.

### 💻 Client NFS

```bash
dnf install nfs-utils
showmount -e nfs.example.com     # NFSv3 ; en v4, on monte la racine pour explorer
mount -t nfs nfs.example.com:/exports/projets /mnt/projets
```

```text
# /etc/fstab
nfs.example.com:/exports/projets  /projets  nfs  defaults,_netdev  0 0
```

### 🪄 autofs

**autofs** monte un partage **à la demande**, au premier accès, et le démonte après une période d'inactivité. Pratique pour les répertoires personnels ou des partages peu utilisés.

```bash
dnf install autofs
```

```text
# /etc/auto.master.d/projets.autofs
/projets   /etc/auto.projets   --timeout=300
```

```text
# /etc/auto.projets
alpha   -rw,sync   nfs.example.com:/exports/projets/alpha
beta    -ro        nfs.example.com:/exports/projets/beta
```

```bash
systemctl enable --now autofs
ls /projets/alpha                # le montage se fait à cet instant
```

Une **carte indirecte avec joker** monte chaque répertoire personnel à la demande (`&` reprend la clé) :

```text
# /etc/auto.home  (déclarée par "/home/ldap  /etc/auto.home" dans auto.master.d)
*   -rw   nfs.example.com:/exports/home/&
```

### 🎯 iSCSI (concept)

**iSCSI** transporte des commandes **SCSI** sur un réseau IP : le serveur (**cible**, *target*) présente des disques que le client (**initiateur**) voit comme des **disques locaux** (`/dev/sdX`), au niveau **bloc**.

| | NFS | iSCSI |
| --- | --- | --- |
| Niveau | **Fichiers** | **Blocs** |
| Partage entre clients | Natif | Exige un système de fichiers de cluster (GFS2) ou un seul client à la fois |
| Usage typique | Partages, images de VM | Disques de bases de données, volumes LVM partagés |

Côté RHEL : la cible se configure avec **`targetcli`**, l'initiateur avec **`iscsiadm`** (paquet `iscsi-initiator-utils`) :

```bash
iscsiadm -m discovery -t sendtargets -p 192.168.10.20
iscsiadm -m node -T iqn.2026-12.com.example:stockage -p 192.168.10.20 --login
lsblk                            # le disque distant apparaît
```

On le monte dans `fstab` avec l'option **`_netdev`**. En production, on double les chemins réseau avec le **multipath** (`device-mapper-multipath`).

### 🖧 Le stockage partagé d'un cluster KVM

Pour **migrer à chaud** une VM d'un hôte à l'autre, ses disques doivent être accessibles depuis les deux hôtes :

- **NFS** : le plus simple, les images `qcow2` sont sur un partage monté au même chemin sur chaque hôte ;
- **iSCSI ou Fibre Channel** : un LUN partagé, découpé avec LVM ;
- **Ceph** (RBD) : stockage distribué, sans point unique de défaillance.

La mise en œuvre est détaillée dans [KVM sur RHEL](./kvm) (pools) et [KVM avancé](./kvm-avance) (migration).

## <RdIcon name="lock-keyhole" /> Le chiffrement avec LUKS

**LUKS** (*Linux Unified Key Setup*) chiffre un périphérique bloc entier. Le système de fichiers est créé sur le périphérique **déchiffré**, exposé dans `/dev/mapper/`.

```bash
cryptsetup luksFormat /dev/sdd1              # confirmer en tapant YES en majuscules
cryptsetup open /dev/sdd1 secret             # demande la phrase de passe → /dev/mapper/secret
mkfs.xfs /dev/mapper/secret
mount /dev/mapper/secret /secret

cryptsetup luksDump /dev/sdd1                # en-tête : algorithmes, emplacements de clés
cryptsetup luksAddKey /dev/sdd1              # ajouter une phrase de passe (8 emplacements en LUKS1, 32 en LUKS2)
cryptsetup luksHeaderBackup /dev/sdd1 --header-backup-file /root/sdd1-luks.hdr
umount /secret && cryptsetup close secret
```

Pour l'ouvrir au démarrage :

```text
# /etc/crypttab
secret   UUID=<uuid-de-sdd1>   none   luks
```

```text
# /etc/fstab
/dev/mapper/secret   /secret   xfs   defaults   0 0
```

`none` signifie que la phrase de passe est demandée **au démarrage**. Sur un serveur sans opérateur, on utilise un **fichier de clé** (à protéger) ou le déverrouillage réseau **NBDE** : le paquet **clevis** déverrouille automatiquement le disque s'il joint un serveur **Tang** du réseau interne, ou grâce à la puce **TPM 2.0**.

```bash
clevis luks bind -d /dev/sdd1 tang '{"url":"http://tang.example.com"}'
clevis luks bind -d /dev/sdd1 tpm2 '{}'
```

> ⚠️ **Attention :** sans la phrase de passe, ni une clé de secours, ni la sauvegarde de l'en-tête, les données sont **définitivement perdues**. On sauvegarde l'en-tête LUKS (`luksHeaderBackup`) dans un endroit sûr.

## <RdIcon name="clipboard-check" /> À retenir

- **GPT** avec `parted` (immédiat) ou `fdisk` (écrit avec `w`) ; `lsblk -f` et `blkid` pour s'y retrouver.
- **XFS** est le défaut : il s'agrandit (`xfs_growfs`) mais **ne se réduit pas**.
- `fstab` par **UUID**, `nofail` / `_netdev` selon le cas, et **`findmnt --verify`** avant de redémarrer.
- `lvextend -r` agrandit volume et système de fichiers ; les **snapshots** servent le temps d'une sauvegarde ; un **pool fin** plein bloque tout.
- RAID avec `mdadm` (`/proc/mdstat`), quotas XFS au montage (`uquota`) et `xfs_quota`.
- **NFS** (`/etc/exports`, `exportfs -rav`), **autofs** pour le montage à la demande, **iSCSI** pour du stockage bloc.
- **LUKS** : `luksFormat`, `open`, `/etc/crypttab` ; **clevis** et Tang ou TPM pour déverrouiller sans opérateur.
