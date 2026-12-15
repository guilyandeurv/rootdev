---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="server-cog" /> Services réseau
<ais />

## <RdIcon name="ethernet-port" /> DHCP

Le fonctionnement de DHCP est présenté dans [Les réseaux locaux (LAN)](/reseaux/lan) et [Service DHCP](/environnement/linux/admin/dhcp).

### 🏠 L'équipement Cisco comme serveur DHCP

Pour un petit site, le routeur ou le commutateur de niveau 3 peut distribuer les adresses lui-même :

```text
SW1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20
SW1(config)# ip dhcp excluded-address 192.168.10.250 192.168.10.254
SW1(config)# ip dhcp pool UTILISATEURS
SW1(dhcp-config)# network 192.168.10.0 255.255.255.0
SW1(dhcp-config)# default-router 192.168.10.254
SW1(dhcp-config)# dns-server 192.168.99.10
SW1(dhcp-config)# domain-name rootdev.lan
SW1(dhcp-config)# lease 1
SW1(dhcp-config)# end
SW1# show ip dhcp binding
SW1# show ip dhcp pool
SW1# show ip dhcp conflict
```

- **`excluded-address`** réserve les adresses fixes (passerelle, serveurs, imprimantes) : à déclarer **avant** le pool.
- **`lease 1`** : bail d'un jour (`lease 0 8` = 8 heures).

### 📨 Le relais DHCP

Dans un réseau d'entreprise, un **serveur DHCP central** (Windows Server, Linux, Kea) sert tous les VLAN. Comme une requête DHCP est un **broadcast**, qui ne traverse pas les routeurs, la passerelle de chaque VLAN la **relaie** vers le serveur :

```text
SW1(config)# interface vlan 10
SW1(config-if)# ip helper-address 192.168.99.10
SW1(config-if)# interface vlan 20
SW1(config-if)# ip helper-address 192.168.99.10
```

> ⚠️ **Attention :** `ip helper-address` relaie aussi par défaut d'autres broadcasts UDP (DNS, TFTP, NetBIOS…). Si ce n'est pas souhaité : `no ip forward-protocol udp netbios-ns`, etc.

## <RdIcon name="repeat" /> NAT et PAT

Le principe est présenté dans [Le NAT et le PAT](/reseaux/nat). Sur Cisco, on déclare quelles interfaces sont **internes** (`inside`) et **externes** (`outside`), puis la règle de traduction.

### 🌍 PAT : partager l'adresse publique

```text
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# ip nat inside
R1(config-if)# interface GigabitEthernet0/0/0
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# ip access-list standard RESEAUX-INTERNES
R1(config-std-nacl)# permit 192.168.0.0 0.0.255.255
R1(config-std-nacl)# exit
R1(config)# ip nat inside source list RESEAUX-INTERNES interface GigabitEthernet0/0/0 overload
```

- La liste d'accès désigne **qui** a le droit d'être traduit.
- **`overload`** : tous les postes partagent l'adresse de l'interface Gi0/0/0, distingués par le **numéro de port** (c'est le PAT).

### 🎯 NAT statique : publier un serveur

```text
R1(config)# ip nat inside source static tcp 192.168.99.40 443 203.0.113.2 443 extendable
```

Les connexions vers `203.0.113.2:443` sont redirigées vers le serveur interne `192.168.99.40:443`.

```text
R1# show ip nat translations
Pro  Inside global       Inside local        Outside local      Outside global
tcp  203.0.113.2:51023   192.168.10.21:51023 142.250.75.14:443  142.250.75.14:443
tcp  203.0.113.2:443     192.168.99.40:443   ---                ---
R1# show ip nat statistics
R1# clear ip nat translation *
```

| Terme | Signification |
| --- | --- |
| **Inside local** | Adresse **privée** du poste interne |
| **Inside global** | Adresse **publique** qui le représente |
| **Outside global** | Adresse du serveur distant |

## <RdIcon name="list-filter" /> Les listes de contrôle d'accès (ACL)

Une **ACL** est une liste ordonnée de règles **autoriser** (`permit`) ou **refuser** (`deny`), appliquée au trafic qui **entre** ou **sort** d'une interface.

### 📐 Les règles de fonctionnement

- Les règles sont lues **de haut en bas** ; la **première** qui correspond s'applique, les suivantes sont ignorées.
- Une ACL se termine par un **`deny any` implicite** : ce qui n'est pas autorisé est refusé.
- Une seule ACL **par interface, par sens et par protocole** (IPv4, IPv6).

| Type | Critères | Où l'appliquer |
| --- | --- | --- |
| **Standard** | Adresse **source** uniquement | Près de la **destination** (sinon elle bloque trop) |
| **Étendue** | Source, destination, protocole, ports | Près de la **source** (le trafic refusé ne traverse pas le réseau) |

### 🎭 Le masque inversé (wildcard)

Les ACL (comme OSPF) utilisent un **masque inversé** : les bits à **0** doivent correspondre, les bits à **1** sont libres.

| Écriture | Correspond à |
| --- | --- |
| `192.168.10.0 0.0.0.255` | Le réseau 192.168.10.0/24 |
| `192.168.0.0 0.0.255.255` | 192.168.0.0/16 |
| `host 192.168.99.10` | Une seule adresse (= `192.168.99.10 0.0.0.0`) |
| `any` | Toutes les adresses (= `0.0.0.0 255.255.255.255`) |

### ✍️ Une ACL étendue nommée

Exemple : le VLAN des utilisateurs peut naviguer et joindre le serveur web interne, mais pas le réseau de gestion.

```text
SW1(config)# ip access-list extended UTILISATEURS-IN
SW1(config-ext-nacl)# remark Pas d'accès au réseau de gestion, sauf DHCP et DNS
SW1(config-ext-nacl)# 10 permit udp 192.168.10.0 0.0.0.255 host 192.168.99.10 eq domain
SW1(config-ext-nacl)# 20 permit udp any any eq bootps
SW1(config-ext-nacl)# 30 deny ip 192.168.10.0 0.0.0.255 192.168.99.0 0.0.0.255 log
SW1(config-ext-nacl)# 40 permit ip 192.168.10.0 0.0.0.255 any
SW1(config-ext-nacl)# exit
SW1(config)# interface vlan 10
SW1(config-if)# ip access-group UTILISATEURS-IN in
SW1(config-if)# end
SW1# show access-lists UTILISATEURS-IN
SW1# show ip interface vlan 10 | include access list
```

- Les **numéros de ligne** (`10`, `20`…) permettent d'insérer une règle plus tard (`25 permit …`) ou d'en retirer une (`no 30`) sans tout réécrire.
- `log` journalise les paquets qui correspondent à la règle.
- `show access-lists` affiche le **nombre de correspondances** de chaque règle : utile pour vérifier qu'une règle sert.

> ⚠️ **Attention :** appliquer une ACL vide de règles `permit` sur l'interface par laquelle on administre l'équipement coupe l'accès (à cause du `deny` implicite). On prépare l'ACL complète, puis on l'applique, avec `reload in 10` par sécurité.

Une ACL de type **standard** sert aussi à restreindre l'accès SSH à l'équipement (`access-class` sur les lignes vty, voir [Sécurisation](./securite)).

> 📖 ***Bon à savoir*** 
>
> Une ACL est **sans état** : elle ne suit pas les connexions. Pour autoriser les réponses du trafic sortant, il faut ouvrir le sens retour, ou utiliser un **pare-feu à états** (Cisco Secure Firewall, ou la fonction *Zone-Based Firewall* des routeurs IOS). Voir [Les Firewall](/reseaux/firewall).

## <RdIcon name="scroll-text" /> La journalisation

```text
SW1(config)# service timestamps log datetime msec localtime show-timezone
SW1(config)# logging buffered 64000 informational
SW1(config)# logging host 192.168.99.20
SW1(config)# logging trap informational
SW1(config)# logging source-interface Vlan99
SW1(config)# logging origin-id hostname
SW1# show logging
```

| Niveau | Nom | Exemple |
| --- | --- | --- |
| 0 | emergencies | Équipement inutilisable |
| 1 | alerts | Action immédiate nécessaire |
| 2 | critical | Panne matérielle |
| 3 | errors | Erreur sur une interface |
| 4 | warnings | Violation de Port Security |
| 5 | notifications | Interface qui monte ou descend |
| 6 | informational | ACL avec `log`, connexion d'un administrateur |
| 7 | debugging | Sortie des commandes `debug` |

Un niveau inclut tous les niveaux **plus graves** (`logging trap informational` envoie les niveaux 0 à 6).

```text
%LINK-3-UPDOWN: Interface GigabitEthernet1/0/5, changed state to down
%SEC-6-IPACCESSLOGP: list UTILISATEURS-IN denied tcp 192.168.10.21(51234) -> 192.168.99.30(22), 1 packet
```

Format : `%INSTALLATION-NIVEAU-MNÉMONIQUE: message`.

## <RdIcon name="radio-tower" /> SNMP

**SNMP** permet à un outil de supervision (Zabbix, LibreNMS, Centreon) de lire l'état des équipements : interfaces, trafic, CPU, erreurs. On utilise **SNMPv3**, qui authentifie et chiffre ; les versions 1 et 2c transmettent la « communauté » (le mot de passe) **en clair**.

```text
SW1(config)# ip access-list standard SUPERVISION
SW1(config-std-nacl)# permit host 192.168.99.20
SW1(config-std-nacl)# exit
SW1(config)# snmp-server view LECTURE iso included
SW1(config)# snmp-server group SUPERVISION v3 priv read LECTURE access SUPERVISION
SW1(config)# snmp-server user zabbix SUPERVISION v3 auth sha MotDePasseAuth!26 priv aes 128 MotDePassePriv!26
SW1(config)# snmp-server location Toulouse - salle serveurs - baie B2
SW1(config)# snmp-server contact reseau@rootdev.lan
SW1(config)# snmp-server enable traps
SW1(config)# snmp-server host 192.168.99.20 version 3 priv zabbix
SW1# show snmp user
```

- **`priv`** : authentification **et** chiffrement.
- L'ACL `SUPERVISION` limite les requêtes au serveur de supervision.
- Les **traps** sont des alertes envoyées spontanément par l'équipement (interface tombée, redémarrage).

## <RdIcon name="share-2" /> CDP et LLDP

Ces protocoles font découvrir les **voisins directs** : nom, modèle, adresse, port utilisé. Très utile pour documenter et dépanner.

| Protocole | Origine |
| --- | --- |
| **CDP** | Propriétaire Cisco, actif par défaut |
| **LLDP** | Standard (802.1AB), compatible avec les autres constructeurs et les téléphones IP |

```text
SW1(config)# lldp run
SW1# show lldp neighbors
SW1# show cdp neighbors detail
```

> ⚠️ **Attention :** ces protocoles **divulguent** des informations (modèle, version d'IOS, adresses) à quiconque se branche. On les désactive sur les ports vers l'extérieur et vers les postes : `no cdp enable` et `no lldp transmit` sur l'interface (voir [Sécurisation](./securite)).

## <RdIcon name="clipboard-check" /> À retenir

- DHCP : pool local (`ip dhcp pool`, `excluded-address`) ou **relais** vers un serveur central (`ip helper-address` sur chaque passerelle).
- NAT : interfaces `ip nat inside` / `outside`, PAT avec **`overload`**, NAT statique pour publier un serveur ; `show ip nat translations`.
- ACL : lues de haut en bas, **`deny` implicite** final ; standard près de la destination, **étendue près de la source** ; masque inversé ; `ip access-group … in|out`.
- Journaux horodatés vers un serveur syslog (`logging host`, `logging trap`).
- **SNMPv3** en mode `priv`, limité par une ACL ; **LLDP** pour découvrir les voisins, désactivé vers l'extérieur.
