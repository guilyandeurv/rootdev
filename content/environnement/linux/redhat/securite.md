---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="shield-check" /> Sécurité sur RHEL
<ais />

## <RdIcon name="shield-half" /> SELinux

**SELinux** (*Security-Enhanced Linux*) est un **contrôle d'accès obligatoire** (MAC). Les droits classiques (ugo, ACL) sont **discrétionnaires** : le propriétaire d'un fichier en décide. SELinux ajoute une **politique** définie par le système, que même root ne contourne pas.

Concrètement : un serveur web compromis, même s'il tourne en root, ne peut lire que ce que la politique autorise au **type** `httpd_t`. Il ne peut pas lire `/etc/shadow` ni les fichiers personnels, ni ouvrir une connexion sortante vers une base de données si ce n'est pas autorisé.

SELinux est **activé par défaut** sur RHEL, et il le reste en production.

### 🎚️ Les modes

| Mode | Effet |
| --- | --- |
| **Enforcing** | La politique est **appliquée** : les accès interdits sont bloqués et journalisés |
| **Permissive** | Rien n'est bloqué, mais les refus sont **journalisés** : utile pour diagnostiquer |
| **Disabled** | SELinux est désactivé : **déconseillé** |

```bash
getenforce
sestatus
setenforce 0          # passer en permissive jusqu'au redémarrage (1 pour enforcing)
```

Le mode au démarrage est dans `/etc/selinux/config` (`SELINUX=enforcing`).

> ⚠️ **Attention :** depuis RHEL 9, `SELINUX=disabled` dans ce fichier ne désactive plus SELinux complètement ; il faut le paramètre noyau `selinux=0` (`grubby --update-kernel=ALL --args=selinux=0`). Repasser de disabled à enforcing impose un **réétiquetage complet**. Pour diagnostiquer, on utilise **permissive**, jamais disabled.

On peut aussi rendre **un seul domaine** permissif, sans toucher au reste du système :

```bash
semanage permissive -a httpd_t
semanage permissive -d httpd_t
```

### 🏷️ Les contextes

Chaque fichier, processus et port porte une **étiquette** (contexte) de la forme `utilisateur:rôle:type:niveau`. Dans la politique par défaut (*targeted*), c'est le **type** qui compte : la règle de base est « un processus de type X peut accéder à un fichier de type Y ».

```bash
ls -Z /var/www/html
# system_u:object_r:httpd_sys_content_t:s0 index.html
ps -eZ | grep httpd
# system_u:system_r:httpd_t:s0   1234 ?  00:00:00 httpd
id -Z
ss -tlpnZ                # ports et contextes des processus
```

| Processus | Type | Fichiers autorisés (exemples) |
| --- | --- | --- |
| httpd | `httpd_t` | `httpd_sys_content_t` (lecture), `httpd_sys_rw_content_t` (écriture), `httpd_log_t` |
| sshd | `sshd_t` | `ssh_home_t` (`~/.ssh`) |
| named | `named_t` | `named_zone_t` |
| VM KVM | `svirt_t` | `svirt_image_t` |

### 🛠️ Corriger un contexte de fichier

Un fichier **créé** hérite du contexte de son répertoire parent ; un fichier **déplacé** (`mv`) **garde** son contexte d'origine. C'est la cause la plus fréquente de problèmes :

```bash
mv ~/index.html /var/www/html/     # garde user_home_t → httpd ne peut pas le lire
restorecon -v /var/www/html/index.html   # remet le contexte attendu pour cet emplacement
```

Pour un emplacement **non standard**, on déclare d'abord la règle d'étiquetage, puis on l'applique :

```bash
semanage fcontext -a -t httpd_sys_content_t "/srv/web(/.*)?"
restorecon -Rv /srv/web
semanage fcontext -l | grep /srv/web
matchpathcon /srv/web/index.html          # contexte attendu
```

| Commande | Effet |
| --- | --- |
| `restorecon` | Applique le contexte **défini par la politique** : la bonne méthode |
| `semanage fcontext` | **Modifie la politique** d'étiquetage, de façon permanente |
| `chcon` | Change le contexte **directement**, de façon **temporaire** : perdu au prochain `restorecon` ou réétiquetage |

`touch /.autorelabel` puis un redémarrage réétiquette **tout** le système.

### 🔘 Les booléens

Les **booléens** activent des comportements optionnels prévus par la politique, sans écrire de règle :

```bash
getsebool -a | grep httpd
semanage boolean -l | grep httpd_can_network_connect   # avec description
setsebool -P httpd_can_network_connect_db on            # -P : permanent
```

| Booléen | Autorise |
| --- | --- |
| `httpd_can_network_connect` | httpd à ouvrir des connexions réseau (proxy inverse) |
| `httpd_can_network_connect_db` | httpd à joindre une base de données |
| `httpd_enable_homedirs` | httpd à servir `~/public_html` |
| `use_nfs_home_dirs` | Répertoires personnels sur NFS |
| `virt_use_nfs` | Images de VM sur NFS |
| `ftpd_full_access` | Accès complet pour le serveur FTP |

### 🚪 Les ports

Un service ne peut écouter que sur les ports de son **type** :

```bash
semanage port -l | grep http_port_t
# http_port_t  tcp  80, 81, 443, 488, 8008, 8009, 8443, 9000
semanage port -a -t http_port_t -p tcp 8090
semanage port -d -t http_port_t -p tcp 8090
```

### 🔎 Diagnostiquer un refus

Les refus (**AVC**, *Access Vector Cache*) sont enregistrés dans `/var/log/audit/audit.log`.

```bash
ausearch -m AVC -ts recent              # refus des 10 dernières minutes
ausearch -m AVC -c httpd -ts today      # pour une commande
ausearch -m AVC -ts recent | audit2why  # pourquoi, et comment corriger
sealert -a /var/log/audit/audit.log     # analyse détaillée (paquet setroubleshoot-server)
journalctl -t setroubleshoot
```

```text
type=AVC msg=audit(1765790000.123:456): avc:  denied  { read } for  pid=1234 comm="httpd"
  name="index.html" scontext=system_u:system_r:httpd_t:s0
  tcontext=unconfined_u:object_r:user_home_t:s0 tclass=file permissive=0
```

On lit : le processus `httpd` (**scontext**, type `httpd_t`) s'est vu refuser la **lecture** (`read`) d'un fichier (**tcontext**) de type `user_home_t`. Correction : `restorecon`.

**La démarche** :

1. Le problème disparaît-il en **permissive** (`setenforce 0`) ? Sinon, SELinux n'est pas en cause.
2. Lire le refus avec `ausearch` et `audit2why` / `sealert`.
3. Corriger dans cet ordre : **contexte** (`restorecon`, `semanage fcontext`), **booléen**, **port**.
4. En dernier recours, un **module de politique** personnalisé :

```bash
ausearch -m AVC -c monapp --raw | audit2allow -M monapp_local
cat monapp_local.te              # LIRE ce qui va être autorisé
semodule -i monapp_local.pp
semodule -l | grep monapp
```

> ⚠️ **Attention :** `audit2allow` autorise **tout** ce qui a été refusé, y compris d'éventuelles actions malveillantes. On relit le fichier `.te` avant d'installer le module, et on préfère toujours un contexte ou un booléen.

5. Revenir en **enforcing** (`setenforce 1`).

> 💡 Certains refus ne sont pas journalisés (règles `dontaudit`). Si un problème persiste sans AVC visible : `semodule -DB` les affiche, `semodule -B` les masque à nouveau.

## <RdIcon name="key-round" /> SSH et cryptographie

### 🔑 L'authentification par clé

```bash
ssh-keygen -t ed25519 -C "alice@poste"      # paire de clés, protégée par une phrase de passe
ssh-copy-id -i ~/.ssh/id_ed25519.pub alice@srv-web01
ssh alice@srv-web01
eval "$(ssh-agent)" && ssh-add              # garder la clé déverrouillée pour la session
```

- La clé publique s'ajoute à `~/.ssh/authorized_keys` sur le serveur (droits **600**, dossier `~/.ssh` en **700**).
- Si les clés ne fonctionnent pas après une copie manuelle : `restorecon -Rv ~/.ssh` (contexte `ssh_home_t`).

Le durcissement de `sshd_config` est détaillé dans [Réseau sur RHEL](./reseau).

### 🔒 Les politiques cryptographiques

RHEL règle les algorithmes autorisés de **tout le système** (OpenSSL, GnuTLS, OpenSSH, Kerberos, Java…) en un seul endroit : les **politiques cryptographiques**.

| Politique | Usage |
| --- | --- |
| `DEFAULT` | Valeur par défaut, sûre pour l'usage courant |
| `LEGACY` | Compatibilité avec de vieux systèmes (moins sûr) |
| `FUTURE` | Plus strict, en prévision des attaques futures (peut casser des connexions) |
| `FIPS` | Conforme à la norme **FIPS 140** |

```bash
update-crypto-policies --show
update-crypto-policies --set FUTURE
update-crypto-policies --set DEFAULT:NO-SHA1     # politique + sous-politique
```

On **redémarre** ensuite le système (ou au moins les services) pour que tous les programmes appliquent la politique. Une politique sur mesure se décrit dans un module `.pmod` de `/etc/crypto-policies/policies/modules/`.

### 🏛️ Le mode FIPS

**FIPS 140** est une norme américaine de validation des modules cryptographiques, exigée dans certains secteurs (administrations, défense, santé). En mode FIPS, RHEL n'utilise que les **algorithmes et implémentations validés**.

```bash
fips-mode-setup --check
fips-mode-setup --enable && reboot     # RHEL 9
```

> ⚠️ **Attention :** Red Hat recommande d'activer FIPS **dès l'installation** (paramètre de démarrage `fips=1`), pour que toutes les clés soient générées dans ce mode. Sur RHEL 10, c'est la **seule** méthode prise en charge.

## <RdIcon name="scan-search" /> Audit et conformité

### 📝 auditd

Le démon **auditd** enregistre les événements de sécurité du noyau : appels système, accès aux fichiers sensibles, commandes privilégiées. C'est lui qui écrit les refus SELinux.

```text
# /etc/audit/rules.d/50-local.rules
# Surveiller les écritures et changements d'attributs des fichiers de comptes
-w /etc/passwd -p wa -k comptes
-w /etc/shadow -p wa -k comptes
-w /etc/sudoers -p wa -k sudo
-w /etc/sudoers.d/ -p wa -k sudo
# Toute commande lancée avec des droits root par un utilisateur humain
-a always,exit -F arch=b64 -S execve -F euid=0 -F auid>=1000 -F auid!=unset -k cmd_root
```

```bash
augenrules --load              # charger les règles de rules.d
auditctl -l                    # règles actives
ausearch -k comptes -i         # événements de la clé "comptes", traduits (-i)
aureport --summary
aureport -au                   # authentifications
aureport -x --summary          # exécutables
```

| Option de `-p` | Surveille |
| --- | --- |
| `r` | Lecture |
| `w` | Écriture |
| `x` | Exécution |
| `a` | Changement d'attributs |

> 📖 ***Bon à savoir*** 
>
> Le champ **`auid`** (*audit UID*) garde l'identité de **connexion** : même après `sudo -i`, on sait quel utilisateur a lancé la commande. Pour relancer auditd, on utilise `service auditd restart` (le service refuse `systemctl restart`).

### ✅ OpenSCAP et SCAP Security Guide

**SCAP** est un ensemble de normes pour décrire et vérifier automatiquement une **politique de sécurité**. Sur RHEL :

- **OpenSCAP** (`oscap`) : le scanner ;
- **SCAP Security Guide** (SSG) : les **profils** prêts à l'emploi, qui traduisent les référentiels en contrôles.

| Profil | Référentiel |
| --- | --- |
| `cis`, `cis_server_l1` | **CIS** Benchmarks |
| `stig` | **DISA STIG** (défense américaine) |
| `anssi_bp28_minimal` … `anssi_bp28_high` | Guide de l'**ANSSI** (BP-028), 4 niveaux |
| `pci-dss` | Paiement par carte |
| `ospp` | Critères communs |

```bash
dnf install openscap-scanner scap-security-guide
oscap info /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml   # profils disponibles

oscap xccdf eval \
  --profile xccdf_org.ssgproject.content_profile_anssi_bp28_intermediary \
  --results resultats.xml --report rapport.html \
  /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml
```

Le **rapport HTML** liste chaque règle (réussie ou en échec), sa justification et la correction. Pour corriger :

```bash
# Générer un playbook Ansible de remédiation pour les règles en échec
oscap xccdf generate fix --fix-type ansible --result-id "" --output remediation.yml resultats.xml
```

L'option `--remediate` de `oscap xccdf eval` corrige directement, mais on préfère **relire** la remédiation : certaines règles peuvent casser un service. Le profil peut aussi être appliqué **à l'installation** (écran *Security Policy* de l'installeur, ou section `%addon` du Kickstart).

## <RdIcon name="id-card" /> Authentification et identité

### 🧱 PAM et authselect

**PAM** (*Pluggable Authentication Modules*) décide comment les programmes (login, sshd, sudo) authentifient les utilisateurs. La configuration est dans `/etc/pam.d/`.

Sur RHEL, on ne modifie **pas** ces fichiers à la main : on utilise **`authselect`**, qui génère une configuration cohérente à partir d'un **profil** et d'options.

```bash
authselect current
authselect list
authselect select sssd with-faillock with-mkhomedir --force
authselect enable-feature with-faillock
```

| Option | Effet |
| --- | --- |
| `with-faillock` | Verrouiller un compte après des échecs |
| `with-mkhomedir` | Créer le répertoire personnel à la première connexion (comptes d'annuaire) |
| `with-pwhistory` | Interdire la réutilisation des anciens mots de passe |

### 🚫 faillock

```ini
# /etc/security/faillock.conf
deny = 5
unlock_time = 900
fail_interval = 900
even_deny_root
```

```bash
faillock --user alice            # échecs enregistrés
faillock --user alice --reset    # déverrouiller
```

### 🏢 SSSD et Active Directory

**SSSD** (*System Security Services Daemon*) relie Linux à un **annuaire** (Active Directory, IdM, LDAP), avec un cache qui permet de se connecter même si l'annuaire est momentanément injoignable. Les bases de LDAP sont dans [Gestion d'annuaire](/environnement/linux/admin/annuaire).

**realmd** automatise la jonction à un domaine Active Directory :

```bash
dnf install realmd sssd adcli samba-common-tools oddjob oddjob-mkhomedir
realm discover ad.example.com
realm join --user=Administrateur ad.example.com
realm list
id alice@ad.example.com
```

Prérequis : le serveur doit **résoudre le DNS** du domaine (les contrôleurs de domaine comme serveurs DNS) et avoir l'**heure synchronisée** (Kerberos).

```bash
realm deny --all                       # personne ne se connecte…
realm permit -g "Admins Linux@ad.example.com"   # …sauf ce groupe AD
```

```ini
# /etc/sssd/sssd.conf (extrait)
[domain/ad.example.com]
# "alice" au lieu de "alice@ad.example.com" (pas de commentaire en fin de ligne dans ce fichier)
use_fully_qualified_names = False
fallback_homedir = /home/%u
```

```bash
systemctl restart sssd
sss_cache -E                           # vider le cache après un changement dans AD
```

Les droits `sudo` se donnent ensuite aux groupes AD : `%admins\ linux ALL=(ALL) ALL` dans `/etc/sudoers.d/`.

### 🪪 IdM (concept)

**Red Hat Identity Management** (IdM, projet libre **FreeIPA**) est l'équivalent d'Active Directory pour un parc Linux :

- annuaire **LDAP** (389 Directory Server) et **Kerberos** (authentification unique) ;
- **DNS** intégré et **autorité de certification** (Dogtag) ;
- règles centralisées : **HBAC** (qui peut se connecter où), **sudo**, clés SSH, politiques de mots de passe ;
- **relation d'approbation** (*trust*) avec Active Directory : les utilisateurs AD accèdent aux serveurs Linux gérés par IdM.

Un client rejoint IdM avec `ipa-client-install --domain=idm.example.com`.

## <RdIcon name="clipboard-check" /> À retenir

- SELinux reste en **enforcing** ; on diagnostique en **permissive**, jamais en disabled.
- Tout est affaire de **types** : `ls -Z`, `ps -Z` ; `mv` garde le contexte, **`restorecon`** le corrige ; `semanage fcontext` pour un nouvel emplacement.
- **Booléens** (`setsebool -P`) et **ports** (`semanage port`) avant tout module ; `ausearch -m AVC`, `audit2why`, `sealert` pour comprendre.
- `update-crypto-policies` règle la cryptographie de tout le système ; **FIPS** s'active de préférence à l'installation.
- **auditd** trace les actions sensibles (`auid`) ; **OpenSCAP** vérifie la conformité (CIS, STIG, ANSSI) et génère la remédiation.
- `authselect` (avec `with-faillock`) pour PAM ; `realm join` + SSSD pour Active Directory ; **IdM** pour un parc Linux.
