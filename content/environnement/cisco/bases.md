---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="settings" /> Configuration de base
<ais />

## <RdIcon name="tag" /> Identifier l'équipement

```text
Switch> enable
Switch# configure terminal
Switch(config)# hostname SW1
SW1(config)# no ip domain-lookup
SW1(config)# ip domain-name rootdev.lan
SW1(config)# banner motd #
Accès réservé au personnel autorisé. Toute connexion est journalisée.
SW1 - Baie B2, salle serveurs, site de Toulouse
#
```

| Commande | Effet |
| --- | --- |
| `hostname` | Nom de l'équipement, repris dans l'invite |
| `no ip domain-lookup` | Ne pas prendre une faute de frappe pour un nom à résoudre en DNS (évite une attente de plusieurs secondes) |
| `ip domain-name` | Domaine, nécessaire pour générer les clés SSH |
| `banner motd` | Bannière affichée à la connexion. Le premier caractère (`#`) sert de **délimiteur** de fin |

> 💡 Il n'existe pas de commande dédiée à l'**emplacement** d'un équipement : on l'indique dans la **bannière**, dans la **description** des interfaces, et dans `snmp-server location` (voir [Services réseau](./services)).

### 🏷️ Décrire les interfaces

```text
SW1(config)# interface GigabitEthernet1/0/47
SW1(config-if)# description Trunk vers SW2 Gi1/0/48
```

Une description à jour (« vers quel équipement, quel port ») fait gagner beaucoup de temps lors d'un dépannage.

## <RdIcon name="key-round" /> Protéger les accès

### 🔐 Le mode privilégié

```text
SW1(config)# enable secret MotDePasseFort!2026
```

| Commande | Stockage du mot de passe |
| --- | --- |
| `enable password` | **En clair** dans la configuration : à ne pas utiliser |
| `enable secret` | **Haché** : c'est la commande à utiliser |
| `enable algorithm-type scrypt secret` | Haché avec **scrypt** (type 9), plus robuste, sur les IOS récents |

Si les deux existent, `enable secret` est prioritaire.

### 👤 Les comptes locaux

```text
SW1(config)# username admin privilege 15 algorithm-type scrypt secret AutreMotDePasse!2026
SW1(config)# security passwords min-length 12
SW1(config)# service password-encryption
```

- `privilege 15` donne directement le mode privilégié à la connexion.
- `service password-encryption` masque les mots de passe restés **en clair** (lignes, anciennes commandes) avec un chiffrement **faible** (type 7, réversible) : utile contre la lecture par-dessus l'épaule, pas contre un attaquant.

### 🖥️ La console et les accès distants

```text
SW1(config)# line console 0
SW1(config-line)# login local
SW1(config-line)# exec-timeout 10 0
SW1(config-line)# logging synchronous
SW1(config-line)# exit
SW1(config)# line vty 0 15
SW1(config-line)# login local
SW1(config-line)# transport input ssh
SW1(config-line)# exec-timeout 10 0
```

| Commande | Effet |
| --- | --- |
| `login local` | Authentifier avec les comptes `username` |
| `exec-timeout 10 0` | Déconnexion après 10 minutes d'inactivité |
| `logging synchronous` | Les messages système n'interrompent plus la saisie |
| `transport input ssh` | Accès distant en **SSH uniquement** (Telnet transmet tout en clair) |

La configuration de SSH (clés, version) est détaillée dans [Sécurisation](./securite).

## <RdIcon name="cable" /> L'adresse de gestion

Un **commutateur** de niveau 2 n'a pas d'adresse IP sur ses ports : on lui en donne une sur une **interface de VLAN** (SVI), dans le VLAN de **gestion**.

```text
SW2(config)# vlan 99
SW2(config-vlan)# name GESTION
SW2(config-vlan)# exit
SW2(config)# interface vlan 99
SW2(config-if)# ip address 192.168.99.12 255.255.255.0
SW2(config-if)# no shutdown
SW2(config-if)# exit
SW2(config)# ip default-gateway 192.168.99.254
```

- L'interface `Vlan99` ne passe à l'état **up** que si au moins un port actif appartient au VLAN 99 (un port d'accès ou un trunk qui le transporte).
- **`ip default-gateway`** sert aux commutateurs de niveau 2 ; un équipement qui **route** (`ip routing`) utilise une route par défaut (`ip route 0.0.0.0 0.0.0.0 …`, voir [Routage](./routage)).

Un **routeur** reçoit son adresse directement sur une interface physique (voir [Routage](./routage)).

## <RdIcon name="clock" /> L'heure

Des journaux à la bonne heure sont indispensables pour corréler les événements. On règle le fuseau horaire, puis on synchronise sur un serveur **NTP** :

```text
SW1(config)# clock timezone CET 1 0
SW1(config)# clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
SW1(config)# ntp server 192.168.99.10
SW1(config)# service timestamps log datetime msec localtime show-timezone
SW1(config)# end
SW1# show clock detail
SW1# show ntp associations
SW1# show ntp status
```

Sans NTP, on peut régler l'horloge à la main, en mode **privilégié** (et non en configuration) : `clock set 16:58:30 15 Dec 2026` (mois en anglais). Elle dérivera ensuite.

## <RdIcon name="save" /> Enregistrer la configuration

### 📄 Running et startup

| Configuration | Emplacement | Rôle |
| --- | --- | --- |
| **running-config** | Mémoire vive | Configuration **en cours**, modifiée à chaque commande |
| **startup-config** | NVRAM | Configuration **chargée au démarrage** |

Tant qu'on n'a pas enregistré, un redémarrage **perd** toutes les modifications.

```text
SW1# copy running-config startup-config
SW1# write memory                    (ancienne commande, même effet)
SW1# show running-config
SW1# show startup-config
SW1# show archive config differences nvram:startup-config system:running-config
```

La dernière commande montre ce qui a changé depuis le dernier enregistrement.

### 🛟 Se protéger d'une erreur à distance

Avant une modification risquée à distance (ACL, adresse de l'interface de gestion), on programme un **redémarrage de sécurité** :

```text
SW1# reload in 10
SW1# configure terminal
SW1(config)# ...modification risquée...
```

- Si l'accès est perdu, l'équipement **redémarre** dans 10 minutes sur la **startup-config**, sans la modification fautive.
- Si tout va bien : `reload cancel`, puis `copy running-config startup-config`.

IOS XE propose aussi `configure terminal revert timer 10` avec la fonction **archive**, qui annule la modification au lieu de redémarrer (à confirmer avec `configure confirm`).

### 📤 Sauvegarder sur un serveur

```text
SW1# copy running-config tftp:
Address or name of remote host []? 192.168.99.10
Destination filename [sw1-confg]? sw1-2026-12-15.cfg
!!
1120 bytes copied in 2.004 secs (560 bytes/sec)

SW1# copy tftp: running-config
Address or name of remote host []? 192.168.99.10
Source filename []? sw1-2026-12-15.cfg
Destination filename [running-config]?
```

> ⚠️ **Attention :** copier **vers** la running-config **fusionne** le fichier avec la configuration en cours, sans retirer ce qui n'y figure pas. Pour **remplacer** entièrement la configuration : `configure replace tftp://192.168.99.10/sw1-2026-12-15.cfg`.

TFTP ne chiffre rien et n'authentifie personne : on lui préfère **SCP** (`copy running-config scp:`, avec `ip scp server enable` pour l'autre sens), sur le réseau de gestion.

Pour une sauvegarde **automatique** à chaque enregistrement :

```text
SW1(config)# archive
SW1(config-archive)# path scp://sauvegarde:MotDePasse@192.168.99.10/configs/$h-
SW1(config-archive)# write-memory
SW1(config-archive)# time-period 1440
```

`$h` est remplacé par le nom de l'équipement ; `write-memory` déclenche une copie à chaque `copy run start`, `time-period` une copie par jour. En entreprise, un outil comme **Oxidized** ou **RANCID** collecte les configurations de tous les équipements et en garde l'historique.

### 🗑️ Repartir de zéro

```text
SW1# erase startup-config
SW1# delete flash:vlan.dat          (commutateurs : les VLAN sont stockés à part)
SW1# reload
```

## <RdIcon name="eye" /> Consulter l'état

| Commande | Affiche |
| --- | --- |
| `show version` | Modèle, version d'IOS, durée de fonctionnement, numéro de série |
| `show running-config` | Configuration en cours |
| `show ip interface brief` | Interfaces, adresses IP, état (**Status** physique / **Protocol** logique) |
| `show interfaces status` | Ports d'un commutateur : état, VLAN, vitesse, duplex |
| `show interfaces Gi1/0/1` | Détail et compteurs d'erreurs d'un port |
| `show vlan brief` | VLAN et ports associés |
| `show mac address-table` | Table des adresses MAC apprises |
| `show ip arp` | Table ARP |
| `show ip route` | Table de routage |
| `show cdp neighbors` / `show lldp neighbors` | Équipements voisins directement connectés |
| `show logging` | Journal en mémoire |
| `show inventory` | Matériel et modules |

## <RdIcon name="clipboard-check" /> À retenir

- `hostname`, `no ip domain-lookup`, `banner motd`, `description` sur chaque lien.
- **`enable secret`** (jamais `enable password`), comptes `username … secret`, `login local`, `exec-timeout`, `transport input ssh`.
- Un commutateur de niveau 2 s'administre par une **SVI** (`interface vlan 99`) et `ip default-gateway`.
- Fuseau horaire, **NTP** et horodatage des journaux.
- **running-config** ≠ **startup-config** : `copy running-config startup-config` ; `reload in 10` avant une modification risquée à distance.
- Sauvegarde vers un serveur (SCP de préférence), automatique avec `archive`.
