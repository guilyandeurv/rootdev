---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="gauge" /> Gérer les performances
<ais />

## <RdIcon name="activity" /> Introduction à la gestion des performances

La gestion des performances d'un système Linux est cruciale pour optimiser l'exécution des applications. Une mauvaise gestion peut causer des **ralentissements**, des **pannes** ou une **surconsommation d'énergie**, et finit par impacter la stabilité du système.

Linux utilise des mécanismes sophistiqués pour gérer les ressources matérielles (**CPU**, **mémoire**, **disque**, **réseau**). Ces ressources demandent une surveillance continue pour détecter et résoudre les problèmes de performance avant qu'ils ne deviennent bloquants.

> 📖 ***Définition : qu'est-ce qu'un goulet d'étranglement ?***
>
> Un **goulet d'étranglement** est un point qui limite les performances globales du système. Exemples :
>
> - **Processeur** : CPU à 100 %
> - **Mémoire** : utilisation excessive du swap
> - **Disque** : espace insuffisant ou disque saturé en lectures/écritures
> - **Réseau** : connexions ralenties
>
> **Impact** : résoudre le goulet d'étranglement améliore les performances sans modification majeure du reste du système.

La gestion des performances vise donc à optimiser l'utilisation des ressources grâce à une **surveillance proactive** des processus, de la mémoire, du disque et du réseau.

## <RdIcon name="wrench" /> Outils de surveillance des performances

Linux offre de nombreux outils pour surveiller les ressources système en temps réel et identifier les problèmes :

| Outil | Rôle |
| --- | --- |
| `top` | Surveillance basique du CPU, de la mémoire et des processus en temps réel |
| `htop` | Version améliorée de `top`, avec interface colorée et filtres |
| `vmstat` | Mémoire virtuelle, processus et entrées/sorties (I/O) |
| `iotop` | I/O disque par processus |
| `dmesg` | Messages du noyau |
| `journalctl` | Journaux système (systemd) |
| `nmon` | Vue détaillée des ressources, avec génération de rapports |
| `netstat` | État des connexions et des interfaces réseau |
| `ss` | Remplaçant moderne de `netstat` |
| `iftop` | Trafic réseau en temps réel |
| `sar` | Collecte de statistiques système sur la durée |
| `perf` | Analyse fine des performances, plutôt destinée aux développeurs |

## <RdIcon name="memory-stick" /> Optimiser la gestion de la mémoire

Une bonne gestion de la mémoire assure la fluidité des applications et la réactivité du système ; une mauvaise gestion provoque ralentissements et plantages. Linux combine **mémoire physique** (RAM) et **mémoire virtuelle**, avec une optimisation dynamique qu'il faut surveiller régulièrement.

### 🖥️ Mémoire virtuelle et swap

Le **swap** étend la mémoire physique en utilisant de l'espace disque pour les données peu utilisées. Le disque étant bien plus lent que la RAM, une utilisation excessive du swap dégrade fortement les performances.

📟 **Commandes de surveillance** :

```bash
free -h        # utilisation de la RAM et du swap
swapon -s      # liste des partitions/fichiers de swap
vmstat 1       # gestion mémoire, rafraîchie chaque seconde
```

> 💡 Un usage **intensif et permanent** du swap indique souvent un besoin de RAM supplémentaire.

### 🫣 Caches et buffers

Linux conserve les données fréquemment lues dans des **caches** et **buffers** pour limiter les accès disque. La colonne `buff/cache` de `free -h` montre leur taille.

- `free -h` : affiche l'usage des caches
- `sync` : force l'écriture sur disque des données en attente en mémoire

📟 **Vider le cache** (après un `sync`) :

```bash
sync
sudo sh -c "echo 3 > /proc/sys/vm/drop_caches"
```

> ⚠️ **Attention** : la mémoire occupée par le cache est rendue automatiquement aux applications quand elles en ont besoin. Vider le cache régulièrement **réduit** les performances, puisque les données devront être relues depuis le disque. À réserver aux tests et diagnostics.

### 🏪 Limiter les ressources avec `ulimit`

`ulimit` limite les ressources qu'un shell et ses processus fils peuvent consommer. Pratique pour éviter qu'un script mal conçu ne consomme toute la mémoire disponible.

```bash
ulimit -a          # affiche toutes les limites actuelles
ulimit -v 2000000  # limite la mémoire virtuelle à ~2 Go (en Ko)
```

::: info 🔍 `ulimit -m` ou `ulimit -v` ?
`ulimit -m` (mémoire physique) existe toujours, mais les noyaux Linux récents **l'ignorent**. Pour une limite réellement appliquée, on utilise `ulimit -v` (mémoire virtuelle), ou les limites de systemd (`MemoryMax=`) pour un service.
:::

### 💽 Identifier les processus gourmands en mémoire

- **`ps aux`** : liste des processus et leur utilisation mémoire (`%MEM`, `RSS`)
- **`top`** : visualisation en temps réel (touche `M` pour trier par mémoire)
- **`smem`** : vue détaillée qui tient compte de la mémoire partagée entre processus

```bash
ps aux --sort=-%mem | head
```

Ces outils permettent de repérer les processus problématiques, pour optimiser leur code ou ajuster leur nombre.

### 💾 Réglages du noyau

Les paramètres mémoire du noyau se trouvent dans `/proc/sys/vm/` et se manipulent avec `sysctl` :

- **`vm.swappiness`** (0 à 100) : tendance du noyau à utiliser le swap. Une valeur basse (ex. `10`) privilégie la RAM.
- **`vm.vfs_cache_pressure`** : tendance à libérer le cache des inodes et répertoires. Une valeur basse conserve davantage de cache.

```bash
sysctl vm.swappiness                 # lire la valeur actuelle
sudo sysctl vm.swappiness=10         # modifier jusqu'au prochain redémarrage
echo "vm.swappiness=10" | sudo tee /etc/sysctl.d/99-swappiness.conf  # rendre permanent
```

## <RdIcon name="cpu" /> Analyse du CPU et des processus

Le CPU exécute les instructions des applications et des processus système. Une surcharge provoque ralentissements ou blocages : sa surveillance est indispensable.

### 🤔 Comprendre l'utilisation du CPU

Le temps CPU se répartit en quatre catégories principales (visibles dans la ligne `%Cpu(s)` de `top`) :

| Catégorie | Dans `top` | Signification |
| --- | --- | --- |
| Utilisateur | `us` | Exécution des applications |
| Système | `sy` | Tâches du noyau |
| Attente I/O | `wa` | CPU en attente du disque ou du réseau |
| Inactivité | `id` | CPU au repos |

> 💡 Un `wa` élevé avec un CPU peu chargé signifie que le goulet d'étranglement est le **stockage**, pas le processeur.

### 🔎 Outils de surveillance CPU

- **`top`** / **`htop`** : vue temps réel des processus et de leur usage CPU
- **`ps aux --sort=-%cpu`** : processus triés par consommation CPU décroissante
- **`mpstat -P ALL 1`** : statistiques par cœur (paquet `sysstat`)
- **`iostat`** : temps d'attente liés aux I/O

```bash
ps aux --sort=-%cpu | head
```

### 🔝 Gérer les priorités avec `nice` et `renice`

La priorité (« niceness ») va de **-20** (prioritaire) à **19** (le moins prioritaire). Seul root peut augmenter la priorité d'un processus.

```bash
nice -n 10 my_program      # lancer un programme avec une priorité basse
renice -n 10 -p 1234       # modifier la priorité du processus 1234
```

### 😋 Tracer les appels système avec `strace`

`strace` suit les appels système d'un processus pour repérer ce qui le bloque ou le ralentit :

```bash
sudo strace -p 1234        # s'attacher au processus 1234
sudo strace -c -p 1234     # résumé : nombre et durée des appels par type
```

### 🧟 Processus zombies et orphelins

- Un **processus zombie** est terminé, mais son parent n'a pas encore récupéré son code de retour : il occupe toujours une entrée dans la table des processus.
- Un **processus orphelin** a perdu son parent ; il est alors rattaché à `init`/`systemd` (PID 1).

```bash
ps aux | awk '$8 ~ /Z/'    # processus à l'état Z (zombie)
```

> 💡 On ne peut pas « tuer » un zombie : il faut que son parent le récupère, ou terminer le parent.

### 🚀 Pistes d'optimisation

- Optimiser le code des applications
- Mettre à jour les logiciels
- Limiter le nombre de processus simultanés
- Répartir la charge sur plusieurs cœurs

## <RdIcon name="hard-drive" /> Analyse du stockage et des I/O

Le stockage et les I/O sont essentiels pour la performance, en particulier en production (bases de données, traitement vidéo…). Une mauvaise gestion ralentit le système et tous les services qui en dépendent.

### 💾 Architecture de stockage Linux

Linux gère le stockage en plusieurs couches : **système de fichiers**, **LVM** et **systèmes réseau** (NFS, CIFS). Les données peuvent provenir de disques locaux, de grappes RAID ou d'un stockage réseau.

> 💡 Les **SSD** sont bien plus rapides que les **HDD**, mais s'usent plus vite en cas d'écritures intensives.

### 👓 Surveillance avec `iostat`

`iostat` (paquet `sysstat`) analyse les I/O des disques : taux de lecture/écriture et utilisation CPU.

```bash
iostat -x 1
```

Colonnes principales :

- **`%util`** : part du temps où le périphérique est occupé
- **`r/s`** et **`w/s`** : lectures et écritures par seconde
- **`r_await`** / **`w_await`** : temps d'attente moyen d'une requête (ms)
- **`svctm`** : temps de service moyen *(obsolète, retiré des versions récentes)*

> ⚠️ Un `%util` proche de **100 %** indique un disque saturé.

### 🔬 Analyse avec `iotop`

`iotop` affiche en temps réel la bande passante disque consommée par chaque processus (PID, utilisateur, lecture, écriture) :

```bash
sudo iotop -o    # n'affiche que les processus qui font des I/O
```

### 🔍 Santé des disques avec `smartctl`

`smartctl` (paquet `smartmontools`) interroge les données **SMART** du disque pour détecter les signes de défaillance avant la panne :

```bash
sudo smartctl -a /dev/sda
```

### 🤓 Espace disque avec `df` et `du`

```bash
df -h               # espace disponible par système de fichiers
du -sh /var/log     # taille totale d'un répertoire
du -h --max-depth=1 /var | sort -h   # repérer les plus gros sous-dossiers
```

### ⚙️ Optimisation avec `tuned`

`tuned` applique des profils de réglages système adaptés à l'usage de la machine :

```bash
sudo tuned-adm list                              # profils disponibles
sudo tuned-adm profile throughput-performance    # appliquer un profil
```

### 🕰️ Option de montage `noatime`

Par défaut, chaque lecture d'un fichier met à jour sa date d'accès (*atime*), ce qui provoque une écriture. L'option `noatime` désactive cette mise à jour dans `/etc/fstab` :

```
/dev/sda1  /  ext4  defaults,noatime  0  1
```

Utile pour les systèmes qui lisent beaucoup de fichiers.

## <RdIcon name="thumbs-up" /> Bonnes pratiques et prévention

### 👓 Surveillance continue

- **Outils** : `top`, `htop`, `iostat`, `iotop` pour le temps réel ; **Nagios**, **Zabbix** ou **Prometheus** pour automatiser la surveillance et les alertes.
- **Seuils d'alerte** : par exemple CPU à 90 %, mémoire à 80 %, disque à 95 %.

### 🧠 CPU

- Équilibrer la charge en ajustant les priorités avec `nice` et `renice`.
- Optimiser les applications pour le multicœur (mises à jour, configuration).
- Surveiller les processus gourmands avec `ps` et `top`, et les suspendre si nécessaire.

### 💾 Mémoire et swap

- Surveiller avec `free` et `vmstat` ; ajouter de la RAM ou optimiser si besoin.
- Ajuster `vm.swappiness` pour éviter un recours prématuré au swap.

### 📀 Stockage et I/O

- Activer `noatime` pour réduire les écritures inutiles.
- Répartir la charge d'I/O sur plusieurs disques avec **RAID** ou **LVM**.
- Surveiller avec `iostat`, `iotop` ou `dstat`.
- Configurer `logrotate` pour que les journaux ne remplissent pas le disque.

### ✅ Maintenance et prévention des pannes

- Maintenir noyau et logiciels à jour (`apt`, `dnf`…), supprimer les paquets inutiles (`apt autoremove`).
- Vérifier la santé des disques avec `smartctl`.
- Effectuer **et tester** des sauvegardes régulières.
- Désactiver les services inutiles (`systemctl disable --now <service>`) et planifier la maintenance avec `cron`.

## <RdIcon name="clipboard-check" /> À retenir

- **Commandes clés** :
    - Mémoire : `free`, `vmstat`, `swapon -s`, `ulimit`, `ps aux`, `smem`
    - CPU : `top`, `htop`, `ps aux --sort=-%cpu`, `mpstat`, `iostat`, `strace`, `nice`, `renice`
    - Stockage / I/O : `iostat`, `iotop`, `smartctl`, `df`, `du`, `tuned-adm`
- **Concepts** : goulet d'étranglement, mémoire virtuelle, swap, caches, swappiness, répartition du temps CPU, priorités, SSD vs HDD, `noatime`, RAID/LVM.
- **Démarche** : surveiller, identifier les processus gourmands, ajuster les priorités, optimiser mémoire et I/O, automatiser la surveillance.
