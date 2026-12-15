---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="stethoscope" /> Supervision et dépannage
<ais />

> 📖 ***Rappel*** 
>
> La méthode de dépannage (observer, collecter, analyser, tester, documenter) est présentée dans [Troubleshooting](/environnement/linux/admin/troubleshoot), et l'analyse CPU, mémoire et disques dans [Gérer les performances](/environnement/linux/admin/performances). Ce cours ajoute les outils et les réflexes propres à RHEL.

## <RdIcon name="activity" /> Observer les ressources

### ⚡ En temps réel

| Commande | Ce qu'elle montre |
| --- | --- |
| `top` / `htop` | Processus, charge, CPU (`us`, `sy`, `wa` = attente disque, `st` = volé par l'hyperviseur) |
| `free -h` | Mémoire : la colonne **available** est celle qui compte |
| `vmstat 2` | Toutes les 2 s : processus en attente (`r`, `b`), swap (`si`, `so`), E/S, CPU |
| `iostat -xz 2` | Par disque : `%util`, latence (`r_await`, `w_await`), file d'attente |
| `pidstat 2` | CPU par processus (`-r` mémoire, `-d` disque) |
| `uptime` | Charge moyenne sur 1, 5 et 15 minutes |

```text
$ vmstat 2
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1  0      0 812340   2104 4521876    0    0     3    18  210  380  4  1 94  1  0
 9  4  51200  10240   1024  204800  120  340  2400  5100 1800 3200 35 15 10 40  0
```

La 2e ligne décrit une machine en difficulté : 9 processus attendent le CPU, 4 sont **bloqués** sur des E/S (`b`), le système **swappe** (`si`, `so`) et passe 40 % du temps à attendre les disques (`wa`).

### 📼 Dans le temps : `sar`

Les outils précédents ne montrent que l'**instant présent**. **`sar`** (paquet `sysstat`) enregistre les métriques toutes les 10 minutes, ce qui permet de répondre à « que s'est-il passé cette nuit à 3 h ? ».

```bash
dnf install sysstat
systemctl enable --now sysstat
sar -u                          # CPU de la journée
sar -r                          # mémoire
sar -d -p                       # disques (noms lisibles)
sar -n DEV                      # réseau par interface
sar -q                          # charge et file d'attente
sar -u -f /var/log/sa/sa14      # le 14 du mois
sar -u -s 02:00:00 -e 04:00:00  # entre 2 h et 4 h
```

Pour un historique plus fin et des graphiques, **PCP** (*Performance Co-Pilot*) prend le relais (`dnf install pcp-zeroconf`, puis `pmstat`, `pcp atop`, ou Grafana).

## <RdIcon name="microscope" /> Les outils d'analyse

### 🧾 `dmesg`

Le **tampon du noyau** : pilotes, erreurs matérielles, disques, OOM killer.

```bash
dmesg -T                         # avec des dates lisibles
dmesg -T --level=err,warn
dmesg -wT                        # en continu
journalctl -k -b -1              # messages du noyau du démarrage précédent
```

À chercher : `I/O error`, `EXT4-fs error`, `XFS ... metadata corruption`, `Out of memory`, `hung_task`, `MCE` (erreur matérielle du processeur ou de la mémoire), `link is down`.

### 🔬 `strace`

`strace` affiche les **appels système** d'un processus : quels fichiers il ouvre, ce qui échoue, où il attend.

```bash
strace -f -e trace=file -o trace.txt monprogramme   # fichiers ouverts, processus enfants inclus
strace -p 1234                                      # s'attacher à un processus en cours
strace -c -p 1234                                   # statistiques des appels (Ctrl+c pour finir)
strace -f -e trace=open,openat -e status=failed monprogramme   # seulement les échecs
```

Le cas typique : un programme échoue avec un message vague ; `strace` montre `openat(".../config.yml") = -1 ENOENT` ou `= -1 EACCES`, et le problème est trouvé.

### 📂 `lsof`

```bash
lsof -p 1234                     # fichiers ouverts par un processus
lsof /var/log/messages           # qui utilise ce fichier ?
lsof +D /srv/data                # qui utilise ce répertoire ? (umount impossible)
lsof -i :443                     # qui écoute ou parle sur le port 443 ?
lsof +L1                         # fichiers SUPPRIMÉS mais encore ouverts
```

### 💥 kdump

Quand le **noyau plante** (*kernel panic*), la machine redémarre et la cause est perdue. **kdump** réserve une petite zone de mémoire où un second noyau démarre au moment du plantage, pour **enregistrer la mémoire** (le *vmcore*) dans `/var/crash/`. Le support Red Hat a besoin de ce fichier pour analyser un plantage.

```bash
dnf install kexec-tools
kdumpctl reset-crashkernel --kernel=ALL   # réserve la mémoire recommandée (paramètre crashkernel=)
reboot
systemctl enable --now kdump
kdumpctl status
cat /etc/kdump.conf                       # destination (local, NFS, SSH), compression
```

> ⚠️ **Attention :** pour **tester**, `echo c > /proc/sysrq-trigger` provoque un plantage volontaire et immédiat. À ne faire que sur une machine de test ou dans une fenêtre de maintenance.

L'analyse du vmcore se fait avec l'outil **`crash`** et les symboles de débogage du noyau, ou en l'envoyant au support.

## <RdIcon name="siren" /> Les pannes classiques

### 💽 Disque plein

```bash
df -h                                       # quel système de fichiers ?
du -xh --max-depth=1 /var | sort -h         # quel répertoire ? (-x : rester sur ce système de fichiers)
find /var -xdev -size +500M -exec ls -lh {} \;
journalctl --disk-usage
```

Coupables fréquents : journaux (`/var/log`), journal systemd, cache `dnf`, vieux noyaux, dumps (`/var/crash`), images de VM ou de conteneurs.

> ⚠️ **Attention :** si `df` indique un disque plein mais que `du` ne trouve rien, un fichier **supprimé** est encore **ouvert** par un processus : l'espace n'est libéré qu'à sa fermeture. `lsof +L1` le trouve ; on redémarre le service concerné (ou on vide le fichier par `/proc/PID/fd/N`).

### 🔢 Plus d'inodes

« **No space left on device** » alors que `df -h` montre de la place : les **inodes** sont épuisés (des millions de petits fichiers).

```bash
df -i
for d in /var/*; do echo "$(find "$d" -xdev | wc -l) $d"; done | sort -n | tail
```

Coupables fréquents : sessions PHP, files d'attente de courrier, caches applicatifs. On supprime les fichiers inutiles, et on corrige la cause (tâche de nettoyage).

### 🔪 L'OOM killer

Quand la mémoire (RAM et swap) est épuisée, le noyau **tue** un processus pour survivre : l'**OOM killer** (*Out Of Memory*).

```bash
journalctl -k | grep -i -E "out of memory|oom-kill|killed process"
dmesg -T | grep -i oom
```

```text
Out of memory: Killed process 4321 (java) total-vm:12345678kB, anon-rss:7890123kB ...
```

- Le processus choisi est celui qui a le **score** le plus élevé (`/proc/PID/oom_score`), en général le plus gros consommateur.
- Pour protéger un service critique : `OOMScoreAdjust=-900` dans un drop-in systemd ; pour limiter un service : `MemoryMax=4G`.
- La vraie correction : trouver la **fuite** ou **dimensionner** la mémoire (`sar -r` pour l'historique).

### 🧊 Montage NFS bloqué

Un serveur NFS injoignable **fige** tout ce qui touche le montage : `df`, `ls`, et les processus restent en état **D** (attente non interruptible), impossibles à tuer.

```bash
ps -eo stat,pid,user,cmd | awk '$1 ~ /^D/'    # processus bloqués
rpcinfo -t nfs.example.com nfs 4              # le serveur répond-il ?
mount | grep nfs ; nfsstat -m
umount -l /projets                            # démontage paresseux : détacher maintenant
umount -f /projets                            # forcer
```

- Les montages `hard` (défaut) **attendent** le serveur indéfiniment : c'est voulu, pour ne pas corrompre les données. Le service reprend quand le serveur revient.
- Prévention : **autofs** (montage à la demande), option `_netdev` dans `fstab`, `nofail` pour ne pas bloquer le démarrage.

### 🥾 Échec de démarrage

| Symptôme | Cause probable | Réaction |
| --- | --- | --- |
| Prompt **emergency mode** | Erreur dans `/etc/fstab`, disque absent | `mount -o remount,rw /`, corriger `fstab`, `systemctl daemon-reload`, redémarrer |
| `dracut-initqueue timeout`, shell `dracut:/#` | Racine introuvable : LVM, UUID, pilote absent de l'initramfs | Démarrer sur un noyau précédent ; `lsblk`, `lvm vgscan` ; régénérer l'initramfs (`dracut -f`) |
| Menu GRUB absent, `grub>` | Configuration GRUB cassée | Démarrer sur le média, mode **Rescue**, `chroot /mnt/sysroot`, `grub2-mkconfig` |
| Démarrage très long puis connexion refusée | Contextes SELinux erronés | `touch /.autorelabel` (depuis le mode rescue) |
| Service critique en échec | Configuration erronée | `systemctl --failed`, `journalctl -b -u service` |

Les modes **rescue** et **emergency** et la procédure `rd.break` sont détaillés dans [Système et services](./systeme).

## <RdIcon name="life-buoy" /> Le support Red Hat

### 🗂️ sosreport

Avant d'ouvrir un dossier au support, on joint un **sosreport** : une archive avec la configuration, les journaux et l'état du système.

```bash
dnf install sos
sos report                         # interactif : numéro de dossier, puis collecte
sos report --batch --case-id 04123456
sos report --upload                # envoi direct au dossier du support
```

L'archive est créée dans `/var/tmp/`. Elle contient des données sensibles (noms, adresses, configurations) : l'option **`--clean`** (ou `sos clean`) masque adresses IP, noms d'hôtes et utilisateurs avant de la transmettre.

### 📚 La base de connaissances

Le **portail client** Red Hat (`access.redhat.com`) contient des dizaines de milliers d'**articles** et de **solutions** rédigés à partir des dossiers de support, les **errata**, les fiches de **CVE**, la documentation de chaque version et les **Labs** (générateurs de configuration). C'est le premier endroit où chercher un message d'erreur.

### 💡 Red Hat Insights

**Insights** analyse en continu les systèmes enregistrés et signale de manière **proactive** :

- les **risques** connus (configurations qui ont causé des pannes chez d'autres clients) ;
- les **vulnérabilités** (CVE) qui concernent réellement chaque machine ;
- l'écart aux règles de **conformité** (OpenSCAP), les **correctifs** manquants, la **dérive** de configuration entre serveurs ;
- des **playbooks** de remédiation.

```bash
rhc connect                       # enregistrer et connecter (ou : insights-client --register)
insights-client --status
insights-client                   # envoyer un rapport maintenant
```

Les résultats sont sur la console **`console.redhat.com`**. Insights est inclus dans l'abonnement RHEL.

### 📆 Le cycle de vie

Chaque version majeure de RHEL est supportée **10 ans** :

| Phase | Durée | Contenu |
| --- | --- | --- |
| **Full Support** | ~5 ans | Correctifs, nouvelles fonctionnalités, nouveau matériel ; une version mineure tous les 6 mois |
| **Maintenance Support** | ~5 ans | Correctifs de sécurité et de bugs importants uniquement |
| **Extended Life** (option payante) | Quelques années de plus | Correctifs critiques pour les systèmes qui ne peuvent pas migrer |

Les versions, l'EUS et la mise à niveau sont détaillés dans [Maintenance et cycle de vie](./cycle-de-vie).

## <RdIcon name="clipboard-check" /> À retenir

- `vmstat`, `iostat -xz`, `free -h`, `top` pour l'instant ; **`sar`** (sysstat) pour l'historique.
- `dmesg -T`, **`strace`** (appels système), **`lsof`** (`+L1` : fichiers supprimés encore ouverts) ; **kdump** pour comprendre un plantage du noyau.
- Pannes classiques : disque plein (`du -x`, `lsof +L1`), **inodes** (`df -i`), **OOM killer** (`journalctl -k`), **NFS bloqué** (processus en état D), **échec de démarrage** (`fstab`, initramfs, GRUB, SELinux).
- Support : **`sos report`**, base de connaissances du portail client, **Insights** (`rhc connect`).
- RHEL est supporté **10 ans** par version majeure.
