---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="users" /> Gestion d'annuaire : LDAP & OpenLDAP
<ais />

## <RdIcon name="book-user" /> Introduction aux annuaires et à LDAP

### 🔎 Qu'est-ce qu'un annuaire numérique ?

Un **annuaire numérique** est une base de données qui **centralise** les informations d'une organisation (utilisateurs, groupes, machines, ressources). Contrairement à une base de données classique, il est optimisé pour la **lecture** et la **recherche** rapides, les écritures étant plus rares.

**Usages courants :**

- Authentification des utilisateurs
- Services d'annuaire centralisés (carnet d'adresses, informations RH…)
- Gestion des accès et des droits

### 💻 Le protocole LDAP

**LDAP** (*Lightweight Directory Access Protocol*) est un protocole standard pour interroger et gérer un annuaire. Les données y sont organisées en arborescence : le **DIT** (*Directory Information Tree*).

Principes clés :

- **Client-serveur** : le client envoie des requêtes au serveur pour lire ou modifier des entrées.
- **Structure hiérarchique** : les entrées sont rangées dans une arborescence.
- **Standard ouvert** : utilisé par **OpenLDAP** comme par **Active Directory** de Microsoft.

## <RdIcon name="thumbs-up" /> Avantages des annuaires numériques

| **Fonctionnalité** | **Bénéfices** |
| --- | --- |
| **Centralisation** | Gestion unique des identités et des ressources, sans données dupliquées |
| **Interopérabilité** | Intégration facile avec d'autres systèmes et applications (SSO, gestion des droits…) |
| **Scalabilité** | Gère des millions d'entrées grâce à une structure optimisée pour la recherche |
| **Sécurité** | Contrôle d'accès granulaire et chiffrement des communications (TLS) |
| **Facilité de gestion** | Ajout, modification et suppression d'entrées via des fichiers LDIF ou des interfaces web |

## <RdIcon name="book-open" /> Les fondamentaux du protocole LDAP

### 📊 Modèle de données

Chaque entrée du DIT est identifiée de façon unique par son **DN** (*Distinguished Name*), qui décrit son chemin complet jusqu'à la racine. Elle contient des **attributs**, définis par ses **classes d'objets**.

### 📁 Exemple d'arborescence

```text
dc=example,dc=com                  ← racine (domaine example.com)
 │
 ├── ou=Users                      ← unité organisationnelle
 │    └── cn=John Doe              ← DN : cn=John Doe,ou=Users,dc=example,dc=com
 │
 └── ou=Groups
      └── cn=Admins
```

Abréviations courantes :

| Abréviation | Signification | Exemple |
| --- | --- | --- |
| `dc` | *Domain Component* — composant du nom de domaine | `dc=example,dc=com` |
| `ou` | *Organizational Unit* — unité organisationnelle (service, catégorie) | `ou=Users` |
| `cn` | *Common Name* — nom de l'objet | `cn=John Doe` |
| `uid` | *User ID* — identifiant de connexion | `uid=jdoe` |
| `sn` | *Surname* — nom de famille | `sn=Doe` |

### ➕ Principales opérations LDAP

| **Opération** | **Description** |
| --- | --- |
| **Bind** | Authentification auprès du serveur |
| **Search** | Recherche d'entrées à l'aide de filtres |
| **Add** | Ajout d'une entrée |
| **Modify** | Modification des attributs d'une entrée |
| **Delete** | Suppression d'une entrée |
| **Unbind** | Fin de la connexion |

### ⛴️ Ports

- **389** : LDAP standard, non chiffré (ou chiffré après négociation **StartTLS**)
- **636** : **LDAPS**, LDAP chiffré par TLS dès la connexion

## <RdIcon name="blocks" /> Architecture d'un annuaire LDAP

### 🧩 Composantes principales

1. **Objet** (entrée) : représente une entité unique (utilisateur, groupe…).
2. **Attribut** : propriété descriptive d'un objet (nom, e-mail…).
3. **Classe d'objets** : modèle qui définit les attributs **obligatoires** et **facultatifs** d'un objet.
4. **Schéma** : ensemble des règles qui définissent les classes, les attributs et leurs relations.

### 📝 Classes d'objets courantes

- **`person`** / **`inetOrgPerson`** : une personne (`cn`, `sn`, `mail`, `uid`…)
- **`groupOfNames`** : un groupe, avec ses membres (`member`)
- **`organizationalUnit`** : une unité de l'arborescence (service, département)
- **`posixAccount`** / **`posixGroup`** : compte et groupe utilisables pour une connexion Linux (`uidNumber`, `homeDirectory`…)

## <RdIcon name="download" /> Installer et configurer OpenLDAP

### 🐧 Installation sur Ubuntu / Debian

1. Mettre à jour le système :

    ```bash
    sudo apt update && sudo apt upgrade -y
    ```

2. Installer le serveur (`slapd`) et les outils clients (`ldap-utils`) :

    ```bash
    sudo apt install slapd ldap-utils -y
    ```

3. L'installation demande le **mot de passe administrateur** de l'annuaire.

### ⚙️ Configuration initiale

Pour définir le domaine (ex. `example.com` → `dc=example,dc=com`) et le nom de l'organisation, on relance l'assistant :

```bash
sudo dpkg-reconfigure slapd
```

📟 **Vérifier** que l'annuaire répond :

```bash
ldapsearch -x -H ldap://localhost -b "dc=example,dc=com"
```

::: info 🔍 Où est la configuration ?
OpenLDAP moderne ne se configure plus via un fichier `slapd.conf` : sa configuration est elle-même stockée **dans l'annuaire**, sous la branche `cn=config`. On la modifie avec `ldapmodify`, en s'authentifiant en tant que root local :

```bash
sudo ldapmodify -Y EXTERNAL -H ldapi:/// -f modification.ldif
```
:::

## <RdIcon name="file-pen" /> Manipuler les données avec LDIF

Le **LDIF** (*LDAP Data Interchange Format*) est un format texte qui sert à importer, exporter et modifier des entrées.

### 📝 Créer des entrées

Fichier `base.ldif` : on crée d'abord les unités organisationnelles, puis l'utilisateur et le groupe (une entrée ne peut être ajoutée que sous une entrée existante). Les entrées sont séparées par une **ligne vide**.

```text
dn: ou=Users,dc=example,dc=com
objectClass: organizationalUnit
ou: Users

dn: ou=Groups,dc=example,dc=com
objectClass: organizationalUnit
ou: Groups

dn: cn=John Doe,ou=Users,dc=example,dc=com
objectClass: inetOrgPerson
cn: John Doe
sn: Doe
uid: jdoe
mail: john.doe@example.com
userPassword: {SSHA}MotDePasseHashé

dn: cn=Admins,ou=Groups,dc=example,dc=com
objectClass: groupOfNames
cn: Admins
member: cn=John Doe,ou=Users,dc=example,dc=com
```

> 💡 Le mot de passe hashé s'obtient avec la commande `slappasswd`.

### ✏️ Modifier une entrée

Fichier `modification.ldif` :

```text
dn: cn=John Doe,ou=Users,dc=example,dc=com
changetype: modify
replace: mail
mail: j.doe@example.com
```

### ⌨️ Appliquer les fichiers LDIF

```bash
# Ajouter
ldapadd -x -D "cn=admin,dc=example,dc=com" -W -f base.ldif

# Modifier
ldapmodify -x -D "cn=admin,dc=example,dc=com" -W -f modification.ldif

# Supprimer une entrée (par son DN)
ldapdelete -x -D "cn=admin,dc=example,dc=com" -W "cn=John Doe,ou=Users,dc=example,dc=com"
```

Options communes : `-x` authentification simple, `-D` DN avec lequel on s'authentifie (*bind DN*), `-W` demande du mot de passe, `-f` fichier LDIF.

## <RdIcon name="terminal" /> Commandes LDAP essentielles

| **Commande** | **Description** |
| --- | --- |
| `ldapsearch` | Rechercher des entrées |
| `ldapadd` | Ajouter des entrées |
| `ldapmodify` | Modifier des entrées existantes |
| `ldapdelete` | Supprimer des entrées |
| `ldappasswd` | Changer le mot de passe d'une entrée |
| `slapcat` / `slapadd` | Exporter / importer tout l'annuaire (côté serveur) |

📟 **Exemples de recherche** :

```bash
# Rechercher John Doe
ldapsearch -x -b "dc=example,dc=com" -D "cn=admin,dc=example,dc=com" -W "(cn=John Doe)"

# Toutes les personnes, en n'affichant que leur nom et leur mail
ldapsearch -x -b "ou=Users,dc=example,dc=com" "(objectClass=inetOrgPerson)" cn mail
```

📟 **Changer un mot de passe** :

```bash
ldappasswd -x -D "cn=admin,dc=example,dc=com" -W -S "cn=John Doe,ou=Users,dc=example,dc=com"
```

## <RdIcon name="shield" /> Sécuriser et optimiser OpenLDAP

### ✅ Activer TLS

Sans TLS, les mots de passe circulent **en clair** sur le réseau.

1. **Générer un certificat** (auto-signé pour un labo ; en production, on utilise un certificat signé par une autorité) :

    ```bash
    sudo openssl req -new -x509 -days 365 -nodes \
      -out /etc/ssl/certs/ldap-cert.pem \
      -keyout /etc/ssl/private/ldap-key.pem
    sudo chgrp openldap /etc/ssl/private/ldap-key.pem
    sudo chmod 640 /etc/ssl/private/ldap-key.pem
    ```

2. **Déclarer le certificat au serveur**, dans `cn=config`. Fichier `tls.ldif` :

    ```text
    dn: cn=config
    changetype: modify
    replace: olcTLSCACertificateFile
    olcTLSCACertificateFile: /etc/ssl/certs/ldap-cert.pem
    -
    replace: olcTLSCertificateFile
    olcTLSCertificateFile: /etc/ssl/certs/ldap-cert.pem
    -
    replace: olcTLSCertificateKeyFile
    olcTLSCertificateKeyFile: /etc/ssl/private/ldap-key.pem
    ```

    ```bash
    sudo ldapmodify -Y EXTERNAL -H ldapi:/// -f tls.ldif
    ```

3. **Activer LDAPS** (port 636) dans `/etc/default/slapd`, puis redémarrer :

    ```bash
    SLAPD_SERVICES="ldap:/// ldapi:/// ldaps:///"
    ```

    ```bash
    sudo systemctl restart slapd
    ```

4. **Côté clients**, le fichier `/etc/ldap/ldap.conf` indique le certificat à approuver :

    ```bash
    TLS_CACERT /etc/ssl/certs/ldap-cert.pem
    ```

5. **Tester** :

    ```bash
    ldapsearch -x -ZZ -H ldap://ldap.example.com -b "dc=example,dc=com"   # StartTLS sur 389
    ldapsearch -x -H ldaps://ldap.example.com -b "dc=example,dc=com"      # LDAPS sur 636
    ```

### 📈 Optimisation et sauvegarde

- **Indexation** : indexer les attributs souvent recherchés (`uid`, `cn`, `mail`…) accélère fortement les recherches.
- **Sauvegardes régulières** avec `slapcat` :

    ```bash
    sudo slapcat -n 0 -l config.ldif     # base 0 : la configuration (cn=config)
    sudo slapcat -n 1 -l donnees.ldif    # base 1 : les données de l'annuaire
    ```

    La restauration se fait avec `slapadd`, **service arrêté**.

## <RdIcon name="list-checks" /> Bonnes pratiques

1. **Documentation** : décrire clairement la structure du DIT et les schémas utilisés.
2. **Sauvegardes** : régulières, et tester leur restauration.
3. **Contrôle d'accès** : définir des règles strictes (ACL) pour protéger les données sensibles, comme les mots de passe.
4. **Chiffrement** : n'accepter que des connexions TLS (StartTLS ou LDAPS).
5. **Surveillance** : suivre l'activité de l'annuaire via les journaux (`journalctl -u slapd`, syslog).
6. **Mises à jour** : garder OpenLDAP et ses dépendances à jour.

## <RdIcon name="clipboard-check" /> À retenir

- **Annuaire** : base centralisée, optimisée pour la lecture.
- **LDAP** : protocole client-serveur ; arborescence **DIT**, entrées identifiées par un **DN**, attributs, classes d'objets, schéma.
- **Opérations** : Bind, Search, Add, Modify, Delete, Unbind.
- **Ports** : **389** (LDAP / StartTLS), **636** (LDAPS).
- **Commandes** : `apt install slapd ldap-utils`, `dpkg-reconfigure slapd`, `ldapadd`, `ldapmodify`, `ldapdelete`, `ldapsearch`, `ldappasswd`, `slapcat`.
- **Sécurité** : TLS, ACL, sauvegardes avec `slapcat`, mises à jour.
