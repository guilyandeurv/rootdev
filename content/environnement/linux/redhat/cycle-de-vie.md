---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="calendar-range" /> Maintenance et cycle de vie
<ais />

## <RdIcon name="git-branch" /> Les versions de RHEL

### 🔢 Majeures et mineures

| Type | Exemple | Rythme | Contenu |
| --- | --- | --- | --- |
| **Majeure** | RHEL 9 → RHEL 10 | Environ tous les **3 ans** | Nouveau noyau, nouvelles versions des composants, changements incompatibles possibles |
| **Mineure** | RHEL 9.4 → 9.5 | Tous les **6 mois** | Correctifs, matériel, nouvelles fonctionnalités, **sans rupture** de compatibilité |

```bash
cat /etc/redhat-release
uname -r
subscription-manager release --show
```

Par défaut, `dnf update` fait passer le système à la **dernière** version mineure disponible : une machine RHEL 9 « suit » 9.4, 9.5, 9.6…

### 📌 EUS : rester sur une version mineure

Certains environnements ne peuvent pas changer de version mineure tous les 6 mois : applications **certifiées** sur une version précise, systèmes **qualifiés** dont toute évolution doit être validée. L'option **EUS** (*Extended Update Support*) prolonge le support de certaines versions mineures (les versions **paires** pour RHEL 9) : on reçoit les correctifs de sécurité **sans** passer à la version mineure suivante.

```bash
subscription-manager release --set=9.4      # figer la version mineure
subscription-manager repos \
  --disable=rhel-9-for-x86_64-baseos-rpms --enable=rhel-9-for-x86_64-baseos-eus-rpms \
  --disable=rhel-9-for-x86_64-appstream-rpms --enable=rhel-9-for-x86_64-appstream-eus-rpms
dnf clean all && dnf update
subscription-manager release --unset        # revenir au flux normal
```

D'autres offres existent pour des besoins particuliers : **E4S** / *Update Services for SAP Solutions*, et le support prolongé des versions majeures (**ELS**). Les dates exactes de chaque version sont publiées sur la page *Red Hat Enterprise Linux Life Cycle* du portail client.

## <RdIcon name="arrow-up-circle" /> Les mises à niveau majeures avec Leapp

**Leapp** met à niveau un système **sur place** d'une version majeure à la suivante, en conservant la configuration et les données. On ne saute pas de version : 7 → 8 → 9 → 10, en partant à chaque fois d'une version mineure récente (par exemple **8.10** pour aller vers 9). Les chemins pris en charge sont listés dans l'article *Supported in-place upgrade paths* du portail client.

### 1️⃣ Préparer

```bash
dnf update && reboot                         # être sur la dernière version mineure
dnf install leapp-upgrade
```

- **Sauvegarder** : snapshot de la VM, snapshot LVM ou sauvegarde complète (ReaR, voir plus bas).
- Vérifier l'espace libre dans `/var` et `/boot`, et désactiver les dépôts tiers non compatibles.

### 2️⃣ Analyser

```bash
leapp preupgrade
less /var/log/leapp/leapp-report.txt
```

Le rapport classe les problèmes par gravité. Les **inhibiteurs** (*inhibitors*) bloquent la mise à niveau tant qu'ils ne sont pas corrigés : pilote retiré, paquet incompatible, paramètre de configuration obsolète, question à laquelle répondre :

```bash
leapp answer --section remove_pam_pkcs11_module_check.confirm=True
```

On relance `leapp preupgrade` jusqu'à ce qu'il n'y ait plus d'inhibiteur.

### 3️⃣ Mettre à niveau

```bash
leapp upgrade
reboot
```

Au redémarrage, une entrée spéciale (`RHEL-Upgrade-Initramfs`) effectue la mise à niveau, puis la machine redémarre sur la nouvelle version.

### 4️⃣ Vérifier et nettoyer

```bash
cat /etc/redhat-release
less /var/log/leapp/leapp-upgrade.log
rpm -qa | grep -E '\.el8'                    # paquets restés de l'ancienne version
dnf remove leapp-upgrade-el8toel9 leapp       # outils de migration
```

Puis : contrôler les services, SELinux (`getenforce`), les politiques cryptographiques, et faire les ajustements signalés dans le rapport.

> 💡 Pour les systèmes critiques, on compare souvent avec une **réinstallation** de la nouvelle version, suivie d'une migration des données et de la configuration (automatisée avec Ansible) : plus de travail, mais un système propre et maîtrisé. **Convert2RHEL**, de son côté, convertit une machine CentOS, Rocky Linux ou AlmaLinux en RHEL.

## <RdIcon name="archive-restore" /> Sauvegarde et restauration

La stratégie de sauvegarde (complète, incrémentielle, différentielle, règle 3-2-1, tests) et les outils `tar` et **rsync** sont présentés dans [Sauvegarde et restauration](/environnement/linux/admin/sauvegarde). Sur RHEL, trois outils complètent ce dispositif.

### 🛟 ReaR : reconstruire un serveur

**ReaR** (*Relax-and-Recover*) crée une **image de secours amorçable** (ISO, USB, PXE) qui contient tout le nécessaire pour **recréer** le serveur sur une machine vierge : partitions, LVM, RAID, systèmes de fichiers, chargeur de démarrage. Il peut aussi faire la **sauvegarde** des données, ou s'appuyer sur un logiciel de sauvegarde existant.

```bash
dnf install rear
```

```text
# /etc/rear/local.conf
OUTPUT=ISO
OUTPUT_URL=nfs://backup.example.com/rear
BACKUP=NETFS
BACKUP_URL=nfs://backup.example.com/rear
BACKUP_PROG_EXCLUDE=("${BACKUP_PROG_EXCLUDE[@]}" '/var/tmp/*' '/srv/cache/*')
```

```bash
rear -v mkbackup        # image de secours + sauvegarde des fichiers
rear -v mkrescue        # seulement l'image de secours (si un autre logiciel sauvegarde les données)
rear checklayout        # le disque a-t-il changé depuis la dernière image ? (code retour 1 si oui)
```

**Restaurer** : démarrer sur l'ISO de ReaR, choisir *Recover*, se connecter en root, puis :

```bash
rear -v recover
```

ReaR recrée les disques, restaure les fichiers, réinstalle GRUB. On **teste** la restauration (sur une VM, par exemple) : une image de secours jamais testée n'est pas une garantie.

### 🔄 rsync

`rsync` reste l'outil de base pour copier des données de façon incrémentale vers un autre serveur. Sur RHEL, on ajoute les options qui conservent **ACL**, **attributs étendus** et donc **contextes SELinux** :

```bash
rsync -aAXH --delete --numeric-ids /srv/data/ backup.example.com:/backup/srv-data/
```

| Option | Conserve |
| --- | --- |
| `-a` | Droits, propriétaires, dates, liens symboliques |
| `-A` | ACL |
| `-X` | Attributs étendus (contextes SELinux) |
| `-H` | Liens physiques |
| `--numeric-ids` | UID et GID numériques, sans traduction par nom |

### 📸 Snapshots LVM

Un **snapshot LVM** fige un volume le temps de la sauvegarde, pour copier des données **cohérentes** pendant que le service continue de tourner (voir [Stockage sur RHEL](./stockage)) :

```bash
lvcreate -s -L 5G -n lv_data_snap /dev/vg_data/lv_data
mount -o ro,nouuid /dev/vg_data/lv_data_snap /mnt/snap
rsync -aAXH /mnt/snap/ backup.example.com:/backup/lv_data/
umount /mnt/snap && lvremove -y /dev/vg_data/lv_data_snap
```

Pour une base de données, on la met d'abord en mode sauvegarde (ou on utilise son propre outil : `pg_dump`, `mysqldump`) : un snapshot ne garantit que la cohérence **du système de fichiers**.

## <RdIcon name="file-search" /> La traçabilité des changements

Dans un environnement **qualifié**, il faut pouvoir répondre à tout moment à : **qu'est-ce qui a changé, quand, par qui, pourquoi, et a-t-il été validé ?**

### 🧰 Ce que RHEL enregistre

| Question | Outil |
| --- | --- |
| Quels paquets ont été installés, mis à jour, retirés ? | `dnf history`, `dnf history info N` |
| Un fichier livré par un paquet a-t-il été modifié ? | `rpm -V`, `rpm -Va` |
| Qui a fait quoi en root ? | **auditd** (`auid`, `ausearch -k`), journal de `sudo` |
| Que s'est-il passé, et quand ? | `journalctl`, `/var/log/secure`, `/var/log/messages` |
| Un fichier du système a-t-il été altéré ? | **AIDE** |
| La configuration diffère-t-elle entre serveurs ? | **Insights** (comparaison, *drift*) |
| Quels correctifs sont appliqués ? | `dnf updateinfo list --installed`, Satellite |

**AIDE** (*Advanced Intrusion Detection Environment*) enregistre une **empreinte** de chaque fichier surveillé et signale toute différence :

```bash
dnf install aide
aide --init
mv /var/lib/aide/aide.db.new.gz /var/lib/aide/aide.db.gz   # base de référence
aide --check                                               # comparer à la référence
aide --update                                              # après un changement VALIDÉ
```

La base de référence se conserve **hors** du serveur (ou sur un support en lecture seule) : un attaquant pourrait sinon la régénérer.

### 📋 La gestion des changements

Les outils techniques ne suffisent pas : chaque changement suit un **processus** :

1. **Demande** de changement, avec sa justification (ticket).
2. **Analyse d'impact** : quels systèmes, quels risques, quel retour arrière.
3. **Validation** sur un environnement de test ou de recette.
4. **Approbation**, puis **déploiement** dans une fenêtre planifiée.
5. **Vérification** et enregistrement des **preuves** : sortie de `dnf history`, rapport OpenSCAP, rapport AIDE, journal du playbook.

La **configuration en code** rend cette traçabilité naturelle : les playbooks Ansible, les fichiers Kickstart et les blueprints sont dans un dépôt **Git**, chaque modification est un commit relu (*merge request*) et lié au ticket. Côté paquets, les **vues de contenu** de **Satellite** garantissent que la production reçoit exactement les versions validées en recette.


> 📖 ***Bon à savoir*** 
>
> Les exigences précises (niveau d'assurance, documents à produire, rôle de l'assurance qualité) dépendent du **plan de gestion de configuration** du projet : c'est lui qui fait référence, et l'administrateur s'y conforme.

## <RdIcon name="clipboard-check" /> À retenir

- Une version **majeure** tous les ~3 ans, une **mineure** tous les 6 mois ; **EUS** fige une version mineure tout en recevant les correctifs.
- **Leapp** : `preupgrade` → corriger les **inhibiteurs** → `upgrade` → vérifier et nettoyer ; une version majeure à la fois, après sauvegarde.
- **ReaR** recrée un serveur sur une machine vierge (`mkbackup`, `recover`) ; `rsync -aAXH` conserve ACL et SELinux ; les **snapshots LVM** donnent une copie cohérente.
- Traçabilité : `dnf history`, `rpm -V`, auditd, **AIDE**, Git pour la configuration en code, Satellite pour les versions validées.
- Dans un contexte **ED-109A** : configuration identifiée et figée, changements maîtrisés et tracés, systèmes reproductibles.
