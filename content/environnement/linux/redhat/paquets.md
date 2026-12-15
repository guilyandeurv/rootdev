---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="package" /> Paquets et dépôts
<ais />

> 📖 ***Rappel*** 
>
> Le principe des gestionnaires de paquets et des dépôts est présenté avec `apt` dans [Gestion des programmes](/environnement/linux/intro/gestion-programmes). Sur RHEL, le format est **RPM** et l'outil principal **`dnf`** (`yum` en est un alias).

## <RdIcon name="boxes" /> Les dépôts de RHEL

RHEL est distribué dans deux dépôts principaux :

| Dépôt | Contenu |
| --- | --- |
| **BaseOS** | Le cœur du système : noyau, systemd, outils de base. Supporté pendant toute la vie de la version |
| **AppStream** | Applications, langages, bases de données, outils (Python, PostgreSQL, httpd…), parfois en **plusieurs versions** avec des durées de support différentes |

D'autres dépôts s'activent selon les besoins : **CodeReady Builder** (paquets de développement), **High Availability** (Pacemaker), **Supplementary**.

> ⚠️ **Attention :** **EPEL** (*Extra Packages for Enterprise Linux*, maintenu par Fedora) apporte des milliers de paquets supplémentaires, mais **non supportés par Red Hat**. Sur un serveur de production, on vérifie la politique de l'entreprise avant de l'activer.

## <RdIcon name="terminal" /> `dnf`

### 🧰 Les commandes courantes

```bash
dnf search nginx                 # chercher par nom et description
dnf info nginx                   # détails d'un paquet
dnf provides /usr/bin/dig        # quel paquet fournit ce fichier ? (bind-utils)
dnf provides "*/semanage"        # avec un joker

dnf install nginx
dnf install ./paquet-local.rpm   # installer un rpm en résolvant ses dépendances
dnf reinstall nginx
dnf remove nginx
dnf autoremove                   # dépendances devenues inutiles

dnf check-update                 # mises à jour disponibles
dnf update                       # tout mettre à jour (upgrade est un synonyme)
dnf update openssl               # un seul paquet

dnf list installed
dnf list --available "php*"
dnf repolist                     # dépôts actifs
dnf repolist all
dnf clean all                    # vider le cache
```

### 📦 Les groupes

Un **groupe** installe un ensemble cohérent de paquets :

```bash
dnf group list
dnf group info "Server with GUI"
dnf group install "Virtualization Host"
```

### ⏪ L'historique et l'annulation

`dnf` enregistre chaque transaction. On peut **revenir en arrière** :

```bash
dnf history                      # liste des transactions
dnf history info 42              # détail de la transaction 42
dnf history undo 42              # annuler la transaction 42
dnf history rollback 40          # revenir à l'état après la transaction 40
dnf history userinstalled        # paquets installés explicitement
```

> ⚠️ **Attention :** l'annulation d'une mise à jour suppose que l'**ancienne version** soit encore disponible dans un dépôt. Elle ne remplace pas un **snapshot** ou une sauvegarde avant une intervention.

### 🧱 Les modules (RHEL 8 et 9)

Les **modules** permettent de choisir entre plusieurs versions d'une application dans AppStream (les **flux**, *streams*).

```bash
dnf module list nodejs
dnf module enable nodejs:20
dnf module install nodejs:20/common   # flux 20, profil common
dnf module reset nodejs               # revenir à l'état initial avant de changer de flux
```

> 📖 ***Bon à savoir*** 
>
> Sur RHEL 9, la plupart des versions par défaut sont livrées en **paquets normaux** ; les modules ne servent plus qu'aux versions alternatives. **RHEL 10 abandonne les modules** : les versions alternatives y sont des paquets distincts (par exemple `postgresql16`).

## <RdIcon name="file-box" /> `rpm`

`rpm` manipule les paquets **un par un**, sans résoudre les dépendances. On l'utilise surtout pour **interroger** la base des paquets installés.

```bash
rpm -qa                          # tous les paquets installés
rpm -qa | grep kernel
rpm -qi openssh-server           # informations
rpm -ql openssh-server           # fichiers installés par le paquet
rpm -qc openssh-server           # ses fichiers de configuration
rpm -qd openssh-server           # sa documentation
rpm -qf /etc/ssh/sshd_config     # quel paquet possède ce fichier ?
rpm -q --changelog openssl | head   # historique des correctifs (numéros de CVE)
rpm -q --scripts httpd           # scripts lancés à l'installation et la désinstallation

rpm -qpl paquet.rpm              # lister un fichier .rpm non installé (-p)
rpm2cpio paquet.rpm | cpio -idv  # extraire son contenu sans l'installer
```

### 🔎 Vérifier l'intégrité

`rpm -V` compare les fichiers installés à ceux d'origine :

```bash
rpm -V openssh-server
rpm -Va                          # tous les paquets (long)
```

```text
S.5....T.  c /etc/ssh/sshd_config
```

| Lettre | Différence |
| --- | --- |
| `S` | Taille |
| `5` | Empreinte (contenu) |
| `M` | Droits ou type |
| `U` / `G` | Propriétaire / groupe |
| `T` | Date de modification |
| `c` | Fichier de configuration |

Un fichier de configuration modifié est normal ; un **binaire** modifié (`/usr/bin/…` avec un `5`) est suspect.

### 🔏 Les signatures

Chaque paquet Red Hat est **signé** avec une clé GPG. `dnf` refuse un paquet dont la signature n'est pas valide (`gpgcheck=1`).

```bash
rpm -qa gpg-pubkey*                          # clés importées
rpm --import /etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release
rpm -K paquet.rpm                            # vérifier la signature d'un fichier .rpm
rpm -qi paquet | grep Signature
```

> ⚠️ **Attention :** on ne désactive jamais `gpgcheck` pour « faire passer » une installation. Une signature invalide signale un paquet altéré ou une clé manquante, à importer depuis une source sûre.

## <RdIcon name="badge-check" /> Abonnement et dépôts

### 🎫 `subscription-manager`

Un système RHEL doit être **enregistré** pour accéder aux dépôts Red Hat :

```bash
subscription-manager register --username monlogin          # ou --org et --activationkey
subscription-manager status
subscription-manager identity
subscription-manager repos --list-enabled
subscription-manager repos --enable codeready-builder-for-rhel-9-x86_64-rpms
subscription-manager unregister
```

Avec le mode **Simple Content Access**, activé par défaut, il n'y a plus d'abonnement à « attacher » à chaque machine : l'enregistrement suffit. En entreprise, on utilise une **clé d'activation** (*activation key*), qui évite de saisir un mot de passe et fixe les dépôts.

La commande **`rhc connect`** enregistre le système et le connecte en même temps à la console Red Hat (Insights, automatisation à distance).

### 📁 Les fichiers `.repo`

Chaque dépôt est décrit dans `/etc/yum.repos.d/*.repo`. Les dépôts Red Hat sont dans `redhat.repo`, géré par `subscription-manager` (ne pas l'éditer).

```ini
# /etc/yum.repos.d/interne.repo
[interne]
name=Dépôt interne
baseurl=https://repo.example.com/rhel9/interne/
enabled=1
gpgcheck=1
gpgkey=https://repo.example.com/RPM-GPG-KEY-interne
```

```bash
dnf config-manager --add-repo https://repo.example.com/interne.repo
dnf config-manager --set-disabled interne
dnf --disablerepo="*" --enablerepo=interne list available   # utiliser un seul dépôt
```

### 🗄️ Créer un dépôt local

Utile pour un réseau isolé, des paquets maison, ou figer une version :

```bash
dnf install createrepo_c
mkdir -p /srv/repo/interne
cp *.rpm /srv/repo/interne/
createrepo_c /srv/repo/interne        # génère le répertoire repodata/
createrepo_c --update /srv/repo/interne   # après ajout de paquets
```

Pour copier un dépôt Red Hat complet vers un serveur interne (miroir) :

```bash
dnf reposync --repoid=rhel-9-for-x86_64-baseos-rpms --download-metadata -p /srv/repo/
```

Le dépôt est ensuite servi en HTTP (httpd, nginx) ou par un partage NFS, et déclaré sur les clients avec `baseurl=http://…` ou `baseurl=file:///…`.

Pour une installation **depuis l'ISO**, monter l'image suffit : elle contient les dépôts `BaseOS` et `AppStream`.

```ini
# /etc/yum.repos.d/dvd.repo   (ISO montée sur /mnt/dvd)
[dvd-baseos]
name=DVD BaseOS
baseurl=file:///mnt/dvd/BaseOS
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release

[dvd-appstream]
name=DVD AppStream
baseurl=file:///mnt/dvd/AppStream
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release
```

### 🛰️ Red Hat Satellite (concept)

**Satellite** est la solution Red Hat pour gérer un **parc** de serveurs RHEL :

- **miroir local** des dépôts Red Hat, avec synchronisation planifiée ;
- **vues de contenu** (*content views*) : des instantanés figés des dépôts, promus d'un **environnement** à l'autre (Dev → Recette → Prod), pour que la production reçoive exactement les paquets validés ;
- gestion des **errata** et rapport de conformité par machine ;
- provisionnement (PXE, Kickstart), exécution de commandes et de playbooks Ansible à distance ;
- **Capsules** : relais pour les sites distants.

Les clients s'enregistrent auprès de Satellite au lieu de Red Hat, avec les mêmes commandes `subscription-manager`.

## <RdIcon name="shield-check" /> Mises à jour et errata

### 📰 Les errata

Red Hat publie les correctifs sous forme d'**errata** (*advisories*) :

| Type | Préfixe | Contenu |
| --- | --- | --- |
| Sécurité | **RHSA** | Correctifs de vulnérabilités, avec un niveau de gravité (Critical, Important, Moderate, Low) |
| Correctif | **RHBA** | Corrections de bugs |
| Amélioration | **RHEA** | Nouvelles fonctionnalités |

```bash
dnf updateinfo                              # résumé des errata disponibles
dnf updateinfo list --security
dnf updateinfo info RHSA-2026:1234
dnf update --security                       # seulement les correctifs de sécurité
dnf update --sec-severity=Critical          # seulement les critiques
dnf update --advisory=RHSA-2026:1234        # un erratum précis
dnf updateinfo list --cve CVE-2026-12345    # le correctif d'une CVE
```

> 📖 ***Bon à savoir*** 
>
> Red Hat **rétroporte** (*backport*) les correctifs dans la version d'origine : un paquet `openssl-3.0.7` peut contenir des correctifs publiés pour des versions bien plus récentes. On juge donc l'exposition à une CVE avec `rpm -q --changelog` ou le site de Red Hat, **pas** avec le numéro de version.

### 🤖 `dnf-automatic`

```bash
dnf install dnf-automatic
```

```ini
# /etc/dnf/automatic.conf (extrait)
[commands]
upgrade_type = security
download_updates = yes
apply_updates = yes

[emitters]
emit_via = motd
```

```bash
systemctl enable --now dnf-automatic.timer
systemctl list-timers dnf-automatic*
```

| `upgrade_type` | Effet |
| --- | --- |
| `default` | Toutes les mises à jour |
| `security` | Seulement les correctifs de sécurité |

Avec `apply_updates = no`, les mises à jour sont seulement **téléchargées** et signalées : l'administrateur les installe lors d'une fenêtre de maintenance.

### 🔁 `needs-restarting`

Après une mise à jour, les processus en cours utilisent encore les **anciennes** bibliothèques. `needs-restarting` (paquets `dnf-plugins-core` et `yum-utils`) indique quoi relancer :

```bash
dnf needs-restarting -r        # faut-il redémarrer la machine ? (noyau, glibc, systemd…)
dnf needs-restarting -s        # services à redémarrer
dnf needs-restarting           # processus concernés
```

Un code de retour **1** avec `-r` signifie qu'un redémarrage est nécessaire : utile dans un script ou un playbook.

### 🐧 Le noyau

`dnf` **conserve plusieurs noyaux** (3 par défaut, `installonly_limit` dans `/etc/dnf/dnf.conf`) : en cas de problème, on redémarre sur le précédent depuis le menu GRUB.

## <RdIcon name="clipboard-check" /> À retenir

- **BaseOS** contient le cœur du système, **AppStream** les applications ; EPEL n'est pas supporté par Red Hat.
- `dnf provides`, `dnf history undo`, `dnf update --security` ; les modules disparaissent avec RHEL 10.
- `rpm -qf` (quel paquet ?), `rpm -ql` (quels fichiers ?), `rpm -V` (fichiers modifiés ?), `rpm -K` (signature).
- `subscription-manager register` (ou `rhc connect`) ; dépôts locaux avec `createrepo_c` et `dnf reposync` ; Satellite à l'échelle d'un parc.
- Les errata **RHSA** sont les correctifs de sécurité ; les versions sont **rétroportées**.
- `dnf-automatic` automatise, `dnf needs-restarting -r` dit s'il faut redémarrer.
