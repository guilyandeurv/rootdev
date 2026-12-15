---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="archive" /> Sauvegarde et restauration
<ais />

## <RdIcon name="shield-check" /> La sauvegarde dans Proxmox VE

Proxmox VE intègre une solution de sauvegarde qui exploite les capacités de chaque stockage et de chaque type d'invité. L'administrateur choisit l'équilibre entre **cohérence** des données et **temps d'arrêt**.

- Les sauvegardes sont **toujours complètes** : elles contiennent la **configuration** de la VM ou du conteneur **et ses données**.
- Elles se lancent depuis l'interface web ou avec l'outil **`vzdump`**.

> 📖 Les principes généraux (types de sauvegarde, règle 3-2-1, tests de restauration) sont présentés dans le cours [Sauvegarde et restauration](/environnement/linux/admin/sauvegarde).

### 💾 Le stockage de sauvegarde

Il faut d'abord **déclarer un stockage** qui accepte le contenu `backup` (voir [Stockage](./stockage)) :

- **Proxmox Backup Server** (PBS) : **recommandé**. Il découpe les sauvegardes en fragments **dédupliqués**, ce qui économise énormément d'espace, et permet des sauvegardes **incrémentielles**, la restauration de fichiers isolés et la restauration à chaud.
- **Stockage fichier** (répertoire, **NFS**, CIFS) : bonne alternative. Chaque sauvegarde est alors une archive complète.

Les sauvegardes peuvent ensuite être archivées sur **bande** pour une copie hors site.

## <RdIcon name="settings-2" /> Les modes de sauvegarde

Chaque mode fait un compromis différent entre cohérence et disponibilité.

### 🖥️ Pour les machines virtuelles

| Mode | Fonctionnement | Interruption | Cohérence |
| --- | --- | --- | --- |
| **stop** | Arrête la VM, démarre la sauvegarde, puis relance la VM si elle était démarrée | Courte | **Maximale** |
| **suspend** | Met la VM en pause le temps de démarrer la sauvegarde | Plus longue que *snapshot* | Pas meilleure que *snapshot* |
| **snapshot** | Sauvegarde pendant que la VM fonctionne | **Minimale** | Bonne, excellente avec l'agent invité |

> 💡 En mode **snapshot**, si l'**agent invité QEMU** est activé, Proxmox **fige le système de fichiers** de la VM (`guest-fsfreeze`) au début de la sauvegarde : les données sont cohérentes sans arrêter la VM. Le mode **suspend** n'est conservé que pour la compatibilité et n'est **pas recommandé** pour les VM.

### 📦 Pour les conteneurs

| Mode | Fonctionnement | Interruption |
| --- | --- | --- |
| **stop** | Arrête le conteneur pendant toute la sauvegarde | Longue |
| **suspend** | Copie les données avec `rsync`, suspend brièvement le conteneur pour copier les derniers changements, puis le relance. Nécessite de l'espace temporaire | Courte |
| **snapshot** | Suspend le conteneur, crée un **snapshot** du stockage, le relance, archive le snapshot en `tar`, puis le supprime | Minimale (stockage avec snapshots requis) |

Les **points de montage supplémentaires** d'un conteneur ne sont pas sauvegardés par défaut : on active l'option **Backup** sur chacun d'eux. Les montages de périphériques et les *bind mounts* ne sont **jamais** sauvegardés.

## <RdIcon name="file-archive" /> Les fichiers de sauvegarde

### 💾 Nommage

`vzdump` nomme les fichiers d'après le **type** d'invité, son **identifiant** et la **date** :

```text
vzdump-lxc-105-2009_10_09-11_04_43.tar
vzdump-qemu-100-2024_02_07-09_57_49.vma.zst
```

Plusieurs sauvegardes peuvent ainsi cohabiter dans le même répertoire, et être triées par les règles de rétention.

### 📥 Compression

| Extension | Algorithme |
| --- | --- |
| `.zst` | **Zstandard (zstd)** : le plus performant, multi-thread |
| `.gz` ou `.tgz` | **gzip** (multi-thread avec `pigz`) |
| `.lzo` | **lzo** : très rapide, compression plus faible |

**zstd** est le choix par défaut et le plus efficace. Sans extension de compression, le fichier n'a pas été compressé. Le nombre de threads est réglable pour `zstd` et `pigz`.

## <RdIcon name="calendar-clock" /> Les tâches de sauvegarde planifiées

En plus des sauvegardes manuelles, on définit des **tâches périodiques** (*backup jobs*) dans **Datacenter → Backup**, ou via l'API `/cluster/backup`.

![Création d'une tâche de sauvegarde](../img/backup-job.png)

- Elles sont enregistrées dans **`/etc/pve/jobs.cfg`** et exécutées par le démon **`pvescheduler`**.
- Une tâche cible **tous les nœuds** ou un seul, et une sélection d'invités (tous, une liste, un pool, ou tous sauf certains).
- Le champ **Schedule** utilise un format proche des minuteries **systemd** (ex. `sun 01:00`, `*-*-* 02:30`), avec des modèles prédéfinis.
- L'option **Repeat missed** relance dès que possible une sauvegarde manquée, par exemple parce que l'hôte était éteint.
- Chaque tâche peut avoir ses propres règles de **rétention** et un **modèle de notes**.

Certains réglages de performance ne sont pas dans l'interface :

- **`bwlimit`** : limite de bande passante (Kio/s) ;
- nombre de **threads** de compression pour `zstd` ou `pigz` ;
- **`max-workers`** (VM) et **`pbs-entries-max`** (conteneurs) : parallélisme des sauvegardes.

## <RdIcon name="history" /> La rétention des sauvegardes

L'option **`prune-backups`** définit combien de sauvegardes conserver :

| Option | Conserve |
| --- | --- |
| `keep-all` | Toutes les sauvegardes (incompatible avec les autres options) |
| `keep-last` | Les **n** plus récentes |
| `keep-hourly` | La plus récente de chacune des **n** dernières heures |
| `keep-daily` | La plus récente de chacun des **n** derniers jours |
| `keep-weekly` | La plus récente de chacune des **n** dernières semaines (lundi → dimanche, calendrier ISO) |
| `keep-monthly` | La plus récente de chacun des **n** derniers mois |
| `keep-yearly` | La plus récente de chacune des **n** dernières années |

Les options sont appliquées **dans cet ordre**, et chacune ne considère que les sauvegardes qui n'ont pas déjà été retenues par les précédentes.

![Onglet Retention d'une tâche de sauvegarde](../img/backup-retention.png)

```bash
vzdump 777 --prune-backups keep-last=3,keep-daily=13,keep-yearly=9
```

> 💡 On configure plutôt la rétention **au niveau du stockage** ou de la **tâche**, dans l'interface web. L'ancienne option `maxfiles` est obsolète : on la remplace par `keep-last`, ou `keep-all` pour tout garder.

### 🔐 Exemple : sauvegarde quotidienne conservée 10 ans

| Réglage | Effet |
| --- | --- |
| `keep-last=3` | Garde aussi les sauvegardes manuelles faites avant et après une mise à jour |
| *(pas de `keep-hourly`)* | Inutile pour des sauvegardes quotidiennes |
| `keep-daily=13` | Deux semaines de sauvegardes journalières (avec les 3 précédentes) |
| `keep-weekly=8` | Deux mois de sauvegardes hebdomadaires |
| `keep-monthly=11` | Un an de sauvegardes mensuelles |
| `keep-yearly=9` | Archives annuelles, pour couvrir 10 ans au total |

> ⚠️ **Attention :** on choisit une durée de rétention **plus longue** que le minimum nécessaire. On peut toujours la réduire plus tard, mais une sauvegarde supprimée ne se récupère pas.

### 🛡️ Les sauvegardes protégées

Une sauvegarde marquée comme **protégée** ne peut plus être supprimée depuis l'interface, la ligne de commande ou l'API, et elle est **ignorée par la rétention**.

- Sur un stockage fichier, la protection prend la forme d'un fichier `<nom-de-sauvegarde>.protected` ; sur PBS (version 2.1 et suivantes), elle est gérée par le serveur.
- Elle est appliquée par Proxmox, **pas par le système de fichiers** : un utilisateur ayant accès au disque pourrait toujours effacer le fichier.
- **`max-protected-backups`** limite leur nombre par invité : illimité pour les utilisateurs ayant le privilège `Datastore.Allocate`, **5** sinon.

## <RdIcon name="rotate-ccw" /> La restauration

On restaure depuis l'interface web (onglet **Backup** de l'invité ou du stockage), ou en ligne de commande :

- **`qmrestore`** pour les machines virtuelles ;
- **`pct restore`** pour les conteneurs.

![Restauration d'une VM depuis une sauvegarde](../img/restauration-vm.png)

### 🛑 Limiter la bande passante

Restaurer une grosse sauvegarde peut saturer le stockage et ralentir les autres VM. Deux limites existent :

- **par restauration** : limite la lecture depuis l'archive ;
- **par stockage** : limite l'écriture vers un stockage donné.

Une limite par tâche **plus basse** que celle du stockage s'applique toujours ; une limite **plus haute** exige le privilège `Data.Allocate` sur le stockage.

```bash
qmrestore /mnt/backup/vzdump-qemu-888.vma.zst 601 --bwlimit 10240   # 10 Mio/s (valeur en Kio/s)
```

### 📤 Restauration à chaud (live-restore)

Avec une sauvegarde stockée sur **Proxmox Backup Server**, la VM peut **démarrer immédiatement**, pendant que ses données sont copiées en arrière-plan, en priorité les blocs qu'elle utilise.

Limites :

- les **performances** de la VM sont réduites pendant la restauration ;
- si la restauration échoue, l'état de la VM est **indéterminé** et les données écrites entre-temps peuvent être perdues.

### 🗂️ Restauration de fichiers isolés

Avec **Proxmox Backup Server**, le bouton **File Restore** permet de parcourir une sauvegarde et d'en extraire des **fichiers** ou **dossiers** (téléchargés directement, ou en archive zip). Pour lire les disques de VM sans risque pour l'hyperviseur, Proxmox démarre une **petite VM temporaire** invisible ; cela protège l'hôte, mais ne garantit pas que les fichiers extraits sont sains.

## <RdIcon name="file-cog" /> Configuration globale : `vzdump.conf`

Les valeurs par défaut de `vzdump` se règlent dans **`/etc/vzdump.conf`**, au format `option: valeur`. Les lignes vides et celles qui commencent par `#` sont ignorées, et les options de la ligne de commande sont prioritaires.

| Option | Rôle |
| --- | --- |
| `bwlimit` | Limite de bande passante (Kio/s) |
| `compress` | Algorithme de compression |
| `dumpdir` | Répertoire de destination |
| `exclude-path` | Fichiers ou dossiers à exclure |
| `ionice` | Priorité des entrées/sorties |
| `lockwait` | Attente maximale du verrou global (minutes) |
| `mode` | Mode de sauvegarde (`stop`, `suspend`, `snapshot`) |
| `notes-template` | Modèle des notes associées à la sauvegarde |
| `notification-mode` / `mailto` | Notifications *(`mailnotification` est obsolète)* |
| `pigz` / `zstd` | Nombre de threads de compression |
| `pool` | Sauvegarder tous les invités d'un pool |
| `protected` | Marquer la sauvegarde comme protégée |
| `prune-backups` | Règles de rétention *(remplace `maxfiles`, obsolète)* |
| `remove` | Appliquer la rétention après la sauvegarde |
| `script` | Script de *hook* exécuté aux différentes étapes |
| `stdexcludes` | Exclure les fichiers temporaires et journaux |
| `stopwait` | Attente maximale de l'arrêt de l'invité (minutes) |
| `storage` | Stockage de destination |
| `tmpdir` | Répertoire temporaire |

📟 **Exemple** :

```text
tmpdir: /mnt/fast_local_disk
storage: my_backup_storage
mode: snapshot
bwlimit: 10000
```

Répertoire temporaire sur un disque rapide, stockage de sauvegarde dédié, mode snapshot et débit limité à environ 10 Mo/s.

## <RdIcon name="terminal" /> Exemples de commandes

![Sauvegarde de la VM 100 avec vzdump dans le shell d'un nœud](../img/vzdump-shell.png)

```bash
# 1. Sauvegarder l'invité 777 dans le répertoire par défaut
vzdump 777

# 2. Sauvegarder avec rsync et suspension/reprise
vzdump 777 --mode suspend

# 3. Sauvegarder tous les invités et prévenir root et admin par mail
vzdump --all --mode suspend --mailto root --mailto admin

# 4. Envoyer une notification uniquement en cas d'échec
#    (syntaxe de Proxmox VE 8.1 ; les versions suivantes passent par les règles de notification)
vzdump 777 --notification-target notify-admins --notification-policy failure

# 5. Sauvegarder sans interruption dans un dossier choisi
vzdump 777 --dumpdir /mnt/backup --mode snapshot

# 6. Sauvegarder plusieurs invités
vzdump 101 102 103 --mailto root

# 7. Tout sauvegarder sauf certains invités
vzdump --all --mode suspend --exclude 101,102

# 8. Restaurer un conteneur : la sauvegarde du CT 777 devient le CT 600
pct restore 600 /mnt/backup/vzdump-lxc-777.tar

# 9. Restaurer une VM : la sauvegarde de la VM 888 devient la VM 601
qmrestore /mnt/backup/vzdump-qemu-888.vma 601

# 10. Cloner un conteneur en une commande, avec un disque racine de 4 Go
vzdump 101 --stdout | pct restore --rootfs 4 300 -
```

## <RdIcon name="clipboard-check" /> À retenir

- Les sauvegardes Proxmox sont **complètes** (configuration + données) et se font avec **`vzdump`** ou depuis l'interface.
- Modes : **stop** (cohérence maximale), **suspend** (compatibilité), **snapshot** (sans interruption, cohérent avec l'agent invité).
- **Proxmox Backup Server** est recommandé : déduplication, incrémentiel, restauration de fichiers et restauration à chaud.
- Les **tâches planifiées** sont dans `/etc/pve/jobs.cfg`, la **rétention** se règle avec `prune-backups` (`keep-last`, `keep-daily`…).
- Une sauvegarde **protégée** échappe à la rétention.
- Restauration : **`qmrestore`** (VM), **`pct restore`** (conteneurs), avec `--bwlimit` pour ménager le stockage.
