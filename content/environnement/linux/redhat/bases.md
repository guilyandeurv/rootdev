---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="terminal" /> Bases Linux sur RHEL
<ais />

> 📖 ***Rappel*** 
>
> Ce cours complète les bases vues dans [Commandes de base](/environnement/linux/intro/commandes-base), [Histoire et principes clés](/environnement/linux/intro/histoire-principes) et [Les fondamentaux de Linux](/environnement/linux/linux). Il se concentre sur ce qui manque à ces cours, et sur ce qui change sous RHEL.

## <RdIcon name="square-terminal" /> Le shell au quotidien

### 🔀 Pipes et redirections

| Syntaxe | Effet |
| --- | --- |
| `cmd > fichier` | Sortie standard vers un fichier (écrase) |
| `cmd >> fichier` | Sortie standard ajoutée à la fin du fichier |
| `cmd 2> erreurs.log` | Sortie d'erreur vers un fichier |
| `cmd > tout.log 2>&1` | Sortie standard **et** erreurs dans le même fichier |
| `cmd &> tout.log` | Même effet, écriture courte (Bash) |
| `cmd < fichier` | Entrée standard depuis un fichier |
| <code>cmd1 &#124; cmd2</code> | Sortie de `cmd1` envoyée en entrée de `cmd2` |
| <code>cmd &#124; tee fichier</code> | Affiche **et** écrit dans un fichier |

```bash
# Les 5 utilisateurs qui ont le plus de processus
ps -eo user= | sort | uniq -c | sort -rn | head -5

# Ignorer les erreurs de permission pendant une recherche
find / -name "*.conf" 2>/dev/null
```

### 📕 Trouver de l'aide

```bash
man 5 passwd          # section 5 : format du fichier /etc/passwd
man -k selinux        # chercher dans les descriptions (comme apropos)
mandb                 # reconstruire l'index si man -k ne trouve rien
cmd --help
ls /usr/share/doc/    # documentation et exemples fournis par les paquets
```

| Section | Contenu |
| --- | --- |
| 1 | Commandes utilisateur |
| 5 | Formats de fichiers de configuration |
| 8 | Commandes d'administration |

### 🔍 `grep`, `find` et `tar`

```bash
grep -r "PermitRootLogin" /etc/ssh/   # récursif
grep -v "^#" /etc/chrony.conf | grep -v "^$"   # sans commentaires ni lignes vides
grep -E "error|fail" /var/log/messages   # expression régulière étendue
grep -i -n -c motif fichier            # insensible à la casse, numéros de ligne, comptage

find /var -size +100M                         # fichiers de plus de 100 Mo
find /home -user bob -type f                  # fichiers appartenant à bob
find /etc -mtime -1                           # modifiés depuis moins de 24 h
find / -perm -4000 -type f 2>/dev/null        # fichiers setuid
find /tmp -name "*.tmp" -mtime +7 -delete     # supprimer les .tmp de plus de 7 jours
find /srv -type f -exec chmod 640 {} \;       # exécuter une commande sur chaque résultat

tar -czvf etc.tar.gz /etc        # créer une archive gzip
tar -cJvf etc.tar.xz /etc        # créer une archive xz (plus compacte)
tar -tvf etc.tar.gz              # lister
tar -xzvf etc.tar.gz -C /tmp     # extraire dans /tmp
tar --selinux --acls --xattrs -czf sauvegarde.tar.gz /srv   # conserver contextes SELinux et ACL
```

> ⚠️ **Attention :** sur RHEL, une sauvegarde `tar` sans `--selinux` perd les **contextes SELinux**. Après restauration, on les réapplique avec `restorecon -Rv` (voir [Sécurité sur RHEL](./securite)).

### ✏️ Vim en bref

Vim est l'éditeur installé par défaut sur RHEL (`vi` en installation minimale, `vim-enhanced` pour la version complète).

| Touche ou commande | Action |
| --- | --- |
| `i` / `a` / `o` | Insérer avant le curseur / après / sur une nouvelle ligne |
| `Échap` | Revenir en mode normal |
| `:w` / `:q` / `:wq` / `:q!` | Enregistrer / quitter / les deux / quitter sans enregistrer |
| `dd` / `yy` / `p` | Couper une ligne / copier / coller |
| `u` / `Ctrl+r` | Annuler / rétablir |
| `/motif` puis `n` | Chercher / occurrence suivante |
| `:%s/ancien/nouveau/g` | Remplacer partout |
| `gg` / `G` / `:42` | Début / fin du fichier / ligne 42 |
| `:set nu` | Afficher les numéros de ligne |

## <RdIcon name="folder-tree" /> Arborescence et liens

### 📂 Les répertoires clés (FHS)

| Répertoire | Contenu |
| --- | --- |
| `/etc` | Configuration du système |
| `/var` | Données variables : journaux (`/var/log`), files d'attente, caches, bases |
| `/var/lib` | État des services : bases rpm, images libvirt, conteneurs… |
| `/usr` | Programmes et bibliothèques (`/bin`, `/sbin`, `/lib` y pointent sur RHEL) |
| `/opt` | Logiciels tiers |
| `/srv` | Données servies (web, FTP) |
| `/home`, `/root` | Répertoires personnels |
| `/tmp` | Fichiers temporaires (nettoyés au fil de l'eau par `systemd-tmpfiles`) |
| `/boot` | Noyau, initramfs, configuration GRUB |
| `/dev` | Fichiers de périphériques |
| `/proc`, `/sys` | Systèmes de fichiers **virtuels** exposés par le noyau |
| `/run` | Données d'exécution, effacées à chaque démarrage |

### 🧠 `/proc` et `/sys`

`/proc` n'existe pas sur le disque : c'est une **vue du noyau** en temps réel.

```bash
cat /proc/cpuinfo          # processeurs
cat /proc/meminfo          # mémoire
cat /proc/cmdline          # paramètres de démarrage du noyau
cat /proc/1234/status      # état du processus 1234
ls -l /proc/1234/fd        # fichiers ouverts par ce processus
cat /proc/sys/net/ipv4/ip_forward   # paramètre du noyau
```

Les paramètres de `/proc/sys` se modifient avec **`sysctl`**, et se rendent permanents dans `/etc/sysctl.d/` :

```bash
sysctl net.ipv4.ip_forward
sysctl -w net.ipv4.ip_forward=1                                  # immédiat, perdu au redémarrage
echo "net.ipv4.ip_forward = 1" > /etc/sysctl.d/90-routage.conf   # permanent
sysctl --system                                                  # recharger tous les fichiers
```

### 🔗 Liens physiques et symboliques

Un fichier est un **inode** (métadonnées et données) auquel on accède par un ou plusieurs **noms**.

| | Lien physique (*hard link*) | Lien symbolique (*symlink*) |
| --- | --- | --- |
| Commande | `ln cible lien` | `ln -s cible lien` |
| Nature | Un **autre nom** pour le même inode | Un petit fichier qui contient un **chemin** |
| Si la cible est supprimée | Les données restent accessibles | Le lien est **cassé** |
| Répertoires | Non | Oui |
| Autre système de fichiers | Non | Oui |

```bash
ln -s /etc/nginx/sites-available/site.conf /etc/nginx/conf.d/site.conf
ls -li            # -i affiche le numéro d'inode et le compteur de liens
readlink -f lien  # chemin final pointé
find / -xtype l 2>/dev/null   # liens symboliques cassés
```

## <RdIcon name="users" /> Utilisateurs et groupes

### 👤 Gérer les comptes

| Fichier | Contenu |
| --- | --- |
| `/etc/passwd` | Comptes : nom, UID, GID, répertoire, shell |
| `/etc/shadow` | Mots de passe hachés et politique d'expiration |
| `/etc/group` | Groupes et membres |
| `/etc/login.defs` | Valeurs par défaut : UID minimal, expiration, création du répertoire personnel |
| `/etc/skel/` | Modèle copié dans chaque nouveau répertoire personnel |

```bash
useradd -c "Alice Martin" -s /bin/bash alice   # RHEL crée le répertoire personnel par défaut
passwd alice
usermod -aG wheel alice       # ajouter à un groupe secondaire (-a : sans retirer les autres)
usermod -L alice              # verrouiller le compte
groupadd -g 5000 devops
id alice
userdel -r alice              # supprimer le compte et son répertoire
```

Sur RHEL, les UID des comptes humains commencent à **1000** ; ceux en dessous sont réservés aux comptes système.

### 🛡️ `sudo` et le groupe `wheel`

Sur RHEL, les membres du groupe **`wheel`** peuvent tout faire avec `sudo` (règle `%wheel ALL=(ALL) ALL` dans `/etc/sudoers`).

Pour une délégation plus fine, on ajoute un fichier dans **`/etc/sudoers.d/`**, toujours avec `visudo` pour éviter une erreur de syntaxe qui bloquerait `sudo` :

```bash
visudo -f /etc/sudoers.d/webadmins
```

```text
# Les membres de webadmins peuvent gérer httpd, et rien d'autre
%webadmins ALL=(root) /usr/bin/systemctl restart httpd, /usr/bin/systemctl status httpd
```

```bash
sudo -l           # voir ce que l'on a le droit de faire
sudo -i           # shell root (journalisé)
```

### ⏳ Expiration des mots de passe avec `chage`

```bash
chage -l alice                 # afficher la politique de alice
chage -M 90 -m 1 -W 7 alice    # validité 90 jours, 1 jour minimum entre deux changements, alerte 7 jours avant
chage -d 0 alice               # forcer le changement au prochain login
chage -E 2027-06-30 alice      # date d'expiration du compte
chage -E -1 alice              # retirer la date d'expiration
```

Les valeurs par défaut des nouveaux comptes sont dans `/etc/login.defs` (`PASS_MAX_DAYS`, `PASS_MIN_DAYS`, `PASS_WARN_AGE`). La complexité des mots de passe se règle dans `/etc/security/pwquality.conf`.

## <RdIcon name="lock" /> Permissions

### 🔢 Rappel : ugo

Chaque fichier a des droits pour le **propriétaire** (*u*), le **groupe** (*g*) et les **autres** (*o*) : lecture (**r** = 4), écriture (**w** = 2), exécution (**x** = 1).

```bash
chmod 750 script.sh          # rwxr-x---
chmod u+x,g-w,o= fichier     # notation symbolique
chown alice:devops fichier
chown -R apache: /srv/web     # ":" seul = groupe principal de l'utilisateur
```

| Droit | Sur un fichier | Sur un répertoire |
| --- | --- | --- |
| **r** | Lire le contenu | Lister les noms |
| **w** | Modifier le contenu | Créer, renommer, supprimer des fichiers |
| **x** | Exécuter | **Traverser** (y entrer, accéder aux fichiers) |

### 🎭 umask

Le **umask** retire des droits aux fichiers et répertoires **au moment de leur création**. Les droits maximaux sont 666 pour un fichier et 777 pour un répertoire.

| umask | Fichier créé | Répertoire créé | Usage |
| --- | --- | --- | --- |
| `0022` | 644 `rw-r--r--` | 755 `rwxr-xr-x` | Défaut pour root et les comptes système |
| `0002` | 664 | 775 | Utilisateurs ayant un groupe privé du même nom (cas courant sur RHEL) |
| `0027` | 640 | 750 | Serveur durci : rien pour les autres |
| `0077` | 600 | 700 | Privé |

```bash
umask           # afficher
umask 027       # changer pour la session
```

Pour le rendre permanent : `~/.bashrc` pour un utilisateur, ou un fichier dans `/etc/profile.d/` pour tous. La valeur `UMASK` de `/etc/login.defs` s'applique aux répertoires personnels créés.

### ⭐ Les droits spéciaux

| Droit | Valeur | Sur un fichier | Sur un répertoire |
| --- | --- | --- | --- |
| **setuid** | 4000 (`u+s`) | S'exécute avec les droits du **propriétaire** (ex. `/usr/bin/passwd`) | — |
| **setgid** | 2000 (`g+s`) | S'exécute avec les droits du **groupe** | Les fichiers créés **héritent du groupe** du répertoire |
| **sticky bit** | 1000 (`o+t`) | — | Seul le **propriétaire** d'un fichier peut le supprimer (ex. `/tmp`) |

```bash
ls -ld /tmp                  # drwxrwxrwt : le "t" final est le sticky bit
ls -l /usr/bin/passwd        # -rwsr-xr-x : le "s" est le setuid

mkdir /srv/projet
chgrp devops /srv/projet
chmod 2770 /srv/projet       # dossier partagé : setgid + rwx pour le groupe
```

> ⚠️ **Attention :** un programme **setuid root** mal écrit permet une élévation de privilèges. On audite régulièrement la liste avec `find / -perm -4000 -type f`.

### 📋 Les ACL

Les **ACL** (*Access Control Lists*) donnent des droits à des utilisateurs ou groupes **supplémentaires**, au-delà du trio ugo. XFS et ext4 les prennent en charge par défaut sur RHEL.

```bash
setfacl -m u:bob:rw rapport.txt          # bob : lecture et écriture
setfacl -m g:audit:r rapport.txt         # groupe audit : lecture
setfacl -R -m g:devops:rwX /srv/projet   # récursif ; X = exécution sur les répertoires seulement
setfacl -d -m g:devops:rwX /srv/projet   # ACL par défaut : héritée par les nouveaux fichiers
setfacl -x u:bob rapport.txt             # retirer l'entrée de bob
setfacl -b rapport.txt                   # supprimer toutes les ACL

getfacl rapport.txt
```

```text
# file: rapport.txt
# owner: alice
# group: alice
user::rw-
user:bob:rw-
group::r--
group:audit:r--
mask::rw-
other::---
```

- Un `+` à la fin des droits dans `ls -l` (`-rw-rw----+`) signale des ACL.
- Le **masque** (`mask`) limite les droits effectifs de toutes les entrées nommées et du groupe : un `chmod g=r` modifie le masque, et peut donc réduire les ACL.

## <RdIcon name="clipboard-check" /> À retenir

- `2>&1`, `tee`, `find -exec`, `tar --selinux` : les outils du quotidien.
- `/proc` et `/sys` sont des vues du noyau ; `sysctl` et `/etc/sysctl.d/` règlent ses paramètres.
- Un lien **physique** est un second nom pour le même inode ; un lien **symbolique** est un chemin.
- Sur RHEL, les administrateurs sont dans le groupe **`wheel`** ; les délégations vont dans `/etc/sudoers.d/`, éditées avec `visudo`.
- `chage` règle l'expiration des mots de passe ; `/etc/login.defs` les valeurs par défaut.
- **umask** retire des droits à la création ; **setgid** sur un dossier fait hériter du groupe ; le **sticky bit** protège les fichiers des autres.
- Les **ACL** (`setfacl`, `getfacl`) ajoutent des droits fins, et les ACL **par défaut** se propagent aux nouveaux fichiers.
