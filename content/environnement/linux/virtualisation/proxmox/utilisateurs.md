---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="user-cog" /> Utilisateurs et permissions
<ais />

## <RdIcon name="users" /> Principes

Proxmox VE accepte plusieurs **sources d'authentification** : **Linux PAM**, son propre **serveur d'authentification**, **LDAP**, **Active Directory** et **OpenID Connect**. Il s'intègre ainsi facilement à l'annuaire existant d'une organisation.

Les droits reposent sur un système d'**autorisations basées sur les rôles** (*RBAC*) : on attribue à un utilisateur, un groupe ou un jeton un **rôle** sur un **objet** précis (une VM, un stockage, un nœud, un pool…). Chacun n'a ainsi accès qu'à ce dont il a besoin, ce qui limite les risques.

Tout se gère dans **Datacenter → Permissions**, ou en ligne de commande avec l'outil **`pveum`** *(Proxmox VE User Manager)*.

## <RdIcon name="user" /> Les utilisateurs

Les utilisateurs sont enregistrés dans **`/etc/pve/user.cfg`** (sans les mots de passe). Chacun est identifié sous la forme **`<utilisateur>@<domaine>`**, par exemple `root@pam` ou `alice@pve`.

Pour chaque utilisateur, on peut définir :

- prénom, nom et adresse e-mail ;
- les **groupes** auxquels il appartient ;
- une **date d'expiration** *(facultatif)* ;
- un commentaire ;
- son **statut** : actif ou désactivé ;
- ses **clés d'authentification à deux facteurs** *(facultatif)*.

![Liste des utilisateurs et fenêtre de création](../img/utilisateurs.png)

📟 **En ligne de commande** :

```bash
pveum user add alice@pve --firstname Alice --email alice@example.com
pveum passwd alice@pve
pveum user list
pveum user modify alice@pve --enable 0      # désactiver le compte
```

> ⚠️ **Attention :** désactiver ou supprimer un compte empêche les **nouvelles** connexions, mais **n'interrompt pas** les tâches déjà en cours (sessions de terminal, consoles ouvertes).

### 🤵 L'utilisateur root

`root@pam` dispose de **tous les privilèges**. Il se connecte via **Linux PAM** avec le mot de passe root du système. On ne peut pas le supprimer, mais on peut modifier ses attributs. Il reçoit toutes les notifications système.

> 💡 On évite d'utiliser `root@pam` au quotidien : on crée des comptes nominatifs avec les droits nécessaires, et on protège root par l'**authentification à deux facteurs**.

### 👨‍👩‍👧‍👦 Les groupes

Un utilisateur peut appartenir à **plusieurs groupes**. On attribue de préférence les permissions **aux groupes** plutôt qu'aux utilisateurs : l'administration est plus simple et plus lisible.

```bash
pveum group add admin --comment "Administrateurs système"
pveum user modify alice@pve --groups admin
```

## <RdIcon name="key-round" /> Les jetons API

Les **jetons API** (*API tokens*) permettent à des scripts, des logiciels ou d'autres systèmes d'accéder à l'**API REST** sans utiliser le mot de passe d'un utilisateur.

- Un jeton appartient à un utilisateur, mais peut avoir ses **propres permissions** et sa propre **date d'expiration**.
- S'il est compromis, on le **révoque** sans toucher au compte de l'utilisateur.

![Création d'un jeton API](../img/jeton-api.png)

Deux types de jetons :

| Type | Droits |
| --- | --- |
| **Privilèges séparés** (*Privilege Separation* cochée) | Uniquement les droits attribués **au jeton** par des ACL, dans la limite de ceux de l'utilisateur |
| **Privilèges complets** | Exactement les mêmes droits que l'utilisateur |

```bash
pveum user token add automation@pve monjeton --privsep 1 --expire 0
pveum acl modify /vms --token 'automation@pve!monjeton' --role PVEVMUser
```

> ⚠️ **Attention :** la valeur secrète du jeton n'est affichée **qu'une seule fois**, à sa création. On la stocke aussitôt dans un coffre-fort de mots de passe.

Pour utiliser le jeton, on ajoute cet en-tête HTTP aux requêtes vers l'API :

```text
Authorization: PVEAPIToken=USER@REALM!TOKENID=UUID
```

## <RdIcon name="group" /> Les pools de ressources

Un **pool** regroupe des **VM**, des **conteneurs** et des **stockages**. On donne alors une permission sur le pool tout entier, au lieu de la répéter sur chaque élément.

On les combine souvent avec les groupes : par exemple, le groupe `dev` reçoit le rôle `PVEVMAdmin` sur le pool `dev`, qui contient les VM et le stockage de l'équipe de développement.

![Création d'un pool de ressources](../img/pool.png)

```bash
pveum pool add dev --comment "Environnement de développement"
pveum acl modify /pool/dev --group dev --role PVEVMAdmin
```

## <RdIcon name="id-card" /> Les domaines d'authentification

Un **domaine** (*realm*) relie des utilisateurs à un système d'authentification. Les domaines sont configurés dans **`/etc/pve/domains.cfg`**.

| Domaine | Fonctionnement |
| --- | --- |
| **Linux PAM** (`pam`) | Comptes système du nœud, créés avec `adduser`. Le compte doit exister sur **chaque nœud** |
| **Proxmox VE** (`pve`) | Comptes propres à Proxmox ; mots de passe hachés dans `/etc/pve/priv/shadow.cfg` |
| **LDAP** | Annuaire externe, par exemple **OpenLDAP** |
| **Active Directory** | Annuaire Microsoft, interrogé en LDAP |
| **OpenID Connect** | Authentification déléguée à un fournisseur d'identité, basée sur **OAuth 2.0** |

### 💻 Linux PAM

Le domaine `pam` utilise les comptes **système** : un compte Linux correspondant doit exister sur chaque nœud, et l'utilisateur se connecte avec son mot de passe système. Ce domaine existe par défaut et ne peut pas être supprimé. On peut y imposer la 2FA et en faire le domaine par défaut.

### 🖲️ Serveur d'authentification Proxmox VE

Le domaine `pve` fonctionne comme un fichier de mots de passe Unix, créé par défaut. Les utilisateurs y sont **entièrement gérés par Proxmox**, sans compte système : un mot de passe est défini à la création. Adapté aux installations petites et moyennes.

### 📒 LDAP

Proxmox VE peut s'appuyer sur un annuaire **LDAP** externe (voir le cours [Gestion d'annuaire : LDAP & OpenLDAP](/environnement/linux/admin/annuaire)). Les utilisateurs sont recherchés sous une **branche de base** (`base_dn`), à partir d'un **attribut** (`user_attr`).

> 📖 ***Exemple*** 
>
> Pour l'utilisateur `uid=user1,ou=People,dc=ldap-test,dc=com` :
>
> - `base_dn` = `ou=People,dc=ldap-test,dc=com`
> - `user_attr` = `uid`

![Ajout d'un domaine LDAP : onglet General](../img/realm-ldap.png)

| Option | Rôle |
| --- | --- |
| **Realm** | Identifiant du domaine dans Proxmox |
| **Base Domain Name** (`base_dn`) | Branche où chercher les utilisateurs |
| **User Attribute Name** (`user_attr`) | Attribut qui contient l'identifiant (`uid`, `sAMAccountName`…) |
| **Server** / **Fallback Server** | Serveur principal et serveur de secours |
| **Port**, **SSL** | Connexion, chiffrée de préférence |
| **Bind User** (`bind_dn`) | Compte utilisé par Proxmox pour interroger l'annuaire ; son mot de passe est stocké dans `/etc/pve/priv/ldap/<realm>.pw` |

Pour vérifier le certificat du serveur, l'option `capath` pointe vers le certificat de l'autorité ou le dossier des autorités (en général `/etc/ssl/certs`).

> 📖 ***Bon à savoir*** 
>
> Un utilisateur de l'annuaire doit aussi **exister dans Proxmox** pour se connecter. La **synchronisation** du domaine crée automatiquement ces comptes.

### 🪟 Active Directory

Pour un domaine **AD**, on indique le **domaine** et l'adresse du **serveur** (FQDN ou IP), avec les mêmes options que LDAP (serveur de secours, port, SSL). Comme pour LDAP, Proxmox a généralement besoin d'un **compte de liaison** (`bind_dn`) pour interroger l'annuaire.

Active Directory ne tient **pas compte de la casse** des noms d'utilisateurs. Pour que Proxmox fasse de même :

```bash
pveum realm modify <ID> --case-sensitive 0
```

### 🔄 La synchronisation

Pour LDAP et AD, la synchronisation importe les utilisateurs et les groupes de l'annuaire. Ses options se règlent dans l'onglet **Sync Options**, ou avec `sync-defaults-options` :

![Options de synchronisation d'un domaine LDAP](../img/realm-ldap-sync.png)

| Option | Rôle |
| --- | --- |
| **Scope** | Synchroniser les utilisateurs, les groupes, ou les deux |
| **Enable new users** | Activer d'office les comptes importés |
| **Remove Vanished** → **ACL** | Supprimer les permissions des utilisateurs et groupes disparus de l'annuaire |
| **Remove Vanished** → **Entry** | Supprimer les utilisateurs et groupes disparus |
| **Remove Vanished** → **Properties** | Supprimer les attributs disparus des comptes synchronisés |
| **Preview** | Simuler la synchronisation sans rien écrire |

```bash
pveum realm sync ldap-entreprise --dry-run 1
```

## <RdIcon name="fingerprint" /> L'authentification à deux facteurs (2FA)

La 2FA s'active de deux façons :

1. **Imposée par le domaine** : via **TOTP** ou **YubiKey OTP**. Les nouveaux utilisateurs doivent configurer leur second facteur **immédiatement**, sinon ils ne peuvent pas se connecter.
2. **Choisie par l'utilisateur** : même si le domaine ne l'impose pas, chacun peut l'activer dans **Datacenter → Permissions → Two Factor**.

Facteurs disponibles :

| Facteur | Principe |
| --- | --- |
| **TOTP** | Code à usage unique calculé à partir d'un secret partagé et de l'heure, renouvelé toutes les **30 secondes** (application d'authentification) |
| **WebAuthn** | Standard pour les clés de sécurité matérielles (YubiKey, puce TPM…) |
| **Clés de récupération** | Liste de codes à usage unique, à conserver en lieu sûr en cas de perte du second facteur |
| **YubiKey OTP** | Mot de passe à usage unique généré par une clé YubiKey |

On peut configurer **plusieurs** facteurs, pour ne pas être bloqué en cas de perte de l'un d'eux. Les anciennes clés **U2F** (standard de la FIDO Alliance) fonctionnent toujours, mais **WebAuthn** est recommandé.

## <RdIcon name="shield-check" /> Les permissions

Pour agir dans Proxmox VE (lister, modifier, supprimer…), un utilisateur doit disposer des **permissions** adéquates. Une permission est un **triplet** :

```text
(chemin, utilisateur, rôle)
(chemin, groupe,      rôle)
(chemin, jeton,       rôle)
```

- le **chemin** désigne l'objet visé ;
- le **rôle** définit les actions autorisées.

### 🧑‍✈️ Les rôles prédéfinis

| Rôle | Droits |
| --- | --- |
| **Administrator** | Tous les privilèges |
| **NoAccess** | Aucun privilège : sert à **interdire** l'accès |
| **PVEAdmin** | La plupart des tâches, sauf modifier les paramètres système et les permissions |
| **PVEAuditor** | **Lecture seule** |
| **PVEDatastoreAdmin** | Créer et gérer l'espace de sauvegarde et les modèles |
| **PVEDatastoreUser** | Allouer de l'espace et consulter le stockage |
| **PVEMappingAdmin** / **PVEMappingUser** | Gérer / utiliser les correspondances de ressources (périphériques PCI, USB) |
| **PVEPoolAdmin** / **PVEPoolUser** | Gérer / consulter les pools |
| **PVESDNAdmin** / **PVESDNUser** | Configurer / utiliser les réseaux virtuels SDN |
| **PVESysAdmin** | Audit, console et journaux système |
| **PVETemplateUser** | Consulter et cloner les modèles |
| **PVEUserAdmin** | Gérer les utilisateurs |
| **PVEVMAdmin** | Administration complète des VM |
| **PVEVMUser** | Consulter, sauvegarder, configurer le CD-ROM, accéder à la console et gérer l'alimentation des VM |

![Liste des rôles prédéfinis et de leurs privilèges](../img/roles.png)

### ➕ Créer un rôle

- **Interface** : **Datacenter → Permissions → Roles → Create**, puis on nomme le rôle et on choisit ses privilèges.
- **Ligne de commande** :

```bash
# Gérer l'alimentation des VM et accéder à leur console
pveum role add VM_Power-only --privs "VM.PowerMgmt VM.Console"

# Gérer l'alimentation des nœuds et accéder à leur console
pveum role add Sys_Power-only --privs "Sys.PowerMgmt Sys.Console"
```

![Création d'un rôle avec pveum dans le shell d'un nœud](../img/role-cli.png)

> ⚠️ Les rôles dont le nom commence par **`PVE`** sont réservés aux rôles intégrés : on n'utilise pas ce préfixe pour ses propres rôles.

### 👑 Les privilèges

Un **privilège** est le droit d'effectuer **une action précise**. On ne l'attribue jamais directement : il est toujours regroupé dans un rôle.

**Privilèges système et administration :**

| Privilège | Action |
| --- | --- |
| `Group.Allocate` | Gérer les groupes |
| `Mapping.Audit` / `Mapping.Modify` / `Mapping.Use` | Voir / gérer / utiliser les correspondances de ressources |
| `Permissions.Modify` | Modifier les permissions |
| `Pool.Allocate` / `Pool.Audit` | Gérer / voir les pools |
| `Realm.Allocate` / `Realm.AllocateUser` | Gérer les domaines / y affecter des utilisateurs |
| `SDN.Allocate` / `SDN.Audit` | Configurer / voir le SDN |
| `Sys.Audit` | Voir l'état et la configuration des nœuds |
| `Sys.Console` | Accéder à la console d'un nœud |
| `Sys.Modify` | Modifier les paramètres des nœuds (réseau…) |
| `Sys.PowerMgmt` | Arrêter et redémarrer les nœuds |
| `Sys.Syslog` | Lire les journaux |
| `User.Modify` | Gérer les utilisateurs |

**Privilèges sur les VM et conteneurs :**

| Privilège | Action |
| --- | --- |
| `VM.Allocate` | Créer et supprimer des invités |
| `VM.Audit` | Voir la configuration |
| `VM.Backup` | Sauvegarder et restaurer |
| `VM.Clone` | Cloner |
| `VM.Config.CDROM`, `.CPU`, `.Cloudinit`, `.Disk`, `.HWType`, `.Memory`, `.Network`, `.Options` | Modifier la partie correspondante de la configuration |
| `VM.Console` | Accéder à la console |
| `VM.Migrate` | Migrer vers un autre nœud |
| `VM.Monitor` | Accéder au moniteur QEMU |
| `VM.PowerMgmt` | Démarrer, arrêter, redémarrer |
| `VM.Snapshot` / `VM.Snapshot.Rollback` | Créer / restaurer des snapshots |
| `SDN.Use` | Utiliser les réseaux virtuels SDN |

**Privilèges sur le stockage :**

| Privilège | Action |
| --- | --- |
| `Datastore.Allocate` | Gérer les stockages |
| `Datastore.AllocateSpace` | Allouer de l'espace (disques) |
| `Datastore.AllocateTemplate` | Envoyer des ISO et des modèles |
| `Datastore.Audit` | Parcourir le stockage |

> ⚠️ **Attention aux privilèges sensibles** : `Permissions.Modify` permet de s'accorder n'importe quel droit, et `Sys.Modify` touche à la configuration des nœuds.

### 🗺️ Les chemins

Les permissions s'appliquent à des **objets**, désignés par un **chemin** hiérarchique :

| Chemin | Objet |
| --- | --- |
| `/` | Tout le datacenter |
| `/nodes/{node}` | Un nœud |
| `/vms` | Toutes les VM et conteneurs |
| `/vms/{vmid}` | Une VM ou un conteneur |
| `/storage/{storeid}` | Un stockage |
| `/pool/{poolname}` | Un pool |
| `/sdn/zones/{zone}` | Une zone SDN |
| `/access/groups` | La gestion des groupes |
| `/access/realm/{realmid}` | Un domaine d'authentification |

### 🧬 L'héritage

Une permission posée sur un chemin peut se **propager** à tout ce qui est en dessous (option **Propagate**, activée par défaut). Les règles :

- une permission donnée **à l'utilisateur** l'emporte sur celle de ses **groupes** ;
- une permission posée **plus bas** dans l'arbre l'emporte sur celle **héritée** d'un niveau supérieur ;
- le rôle **NoAccess** annule tous les autres rôles sur ce chemin ;
- un **jeton** ne peut jamais avoir plus de droits que son utilisateur.

## <RdIcon name="flask-conical" /> Exemples pratiques

### 1️⃣ Un groupe d'administrateurs

```bash
pveum group add admin --comment "System Administrators"
pveum acl modify / --group admin --role Administrator
pveum user modify testuser@pve --groups admin
```

### 2️⃣ Des auditeurs en lecture seule

```bash
pveum acl modify / --user joe@pve --role PVEAuditor       # tout le datacenter
pveum acl modify /vms --user joe@pve --role PVEAuditor    # uniquement les VM
```

### 3️⃣ Déléguer la gestion des utilisateurs

```bash
# joe@pve peut gérer tous les utilisateurs
pveum acl modify /access --user joe@pve --role PVEUserAdmin

# ou seulement ceux du domaine "pve" qui appartiennent au groupe "customers"
pveum acl modify /access/realm/pve --user joe@pve --role PVEUserAdmin
pveum acl modify /access/groups/customers --user joe@pve --role PVEUserAdmin
```

📟 **Vérifier** les permissions :

```bash
pveum acl list
pveum user permissions joe@pve
```

## <RdIcon name="clipboard-check" /> À retenir

- Utilisateurs **`nom@domaine`**, stockés dans `/etc/pve/user.cfg`, gérés avec **`pveum`**.
- Domaines : **PAM** (comptes système), **PVE** (comptes Proxmox), **LDAP**, **Active Directory**, **OpenID Connect**.
- Permissions = **(chemin, utilisateur/groupe/jeton, rôle)** ; un rôle regroupe des **privilèges**.
- On attribue les droits aux **groupes** et sur des **pools**, pour une gestion centralisée.
- Les **jetons API** donnent un accès programmatique révocable, à privilèges séparés de préférence.
- La **2FA** (TOTP, WebAuthn, clés de récupération) protège les comptes, à commencer par `root@pam`.
