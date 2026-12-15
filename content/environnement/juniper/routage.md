---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="router" /> Routage
<ais />

> 📖 ***Rappel*** 
>
> Les notions (routes statiques, distance administrative, inter-VLAN, OSPF, redondance de passerelle) sont expliquées dans [Cisco : routage](/environnement/cisco/routage). Cette page en donne la mise en œuvre sur Junos.

## <RdIcon name="ethernet-port" /> Les interfaces

Sur Junos, l'adresse IP se place sur une **unité logique** de l'interface, dans une **famille** de protocole (`inet` pour IPv4, `inet6` pour IPv6). Les interfaces sont **actives** par défaut.

```text
[edit]
admin@R1# set interfaces ge-0/0/0 description "Lien Internet (FAI)"
admin@R1# set interfaces ge-0/0/0 unit 0 family inet address 203.0.113.2/30
admin@R1# set interfaces ge-0/0/1 description "Lien routé vers SW1"
admin@R1# set interfaces ge-0/0/1 unit 0 family inet address 192.168.1.1/30
admin@R1# set interfaces ge-0/0/2 description "Lien vers R2 ge-0/0/2"
admin@R1# set interfaces ge-0/0/2 unit 0 family inet address 10.0.12.1/30
admin@R1# set interfaces ge-0/0/2 unit 0 family inet6 address 2001:db8:12::1/64
admin@R1# commit
admin@R1> show interfaces terse
```

```text
Interface               Admin Link Proto    Local                 Remote
ge-0/0/0                up    up
ge-0/0/0.0              up    up   inet     203.0.113.2/30
ge-0/0/1                up    up
ge-0/0/1.0              up    up   inet     192.168.1.1/30
ge-0/0/2                up    up
ge-0/0/2.0              up    up   inet     10.0.12.1/30
                                   inet6    2001:db8:12::1/64
```

| Junos | Cisco |
| --- | --- |
| `unit 0 family inet address 10.0.12.1/30` | `ip address 10.0.12.1 255.255.255.252` |
| Notation **CIDR** (`/30`) | Masque décimal |
| Interface active par défaut ; `disable` pour couper | `shutdown` par défaut sur un routeur ; `no shutdown` |
| IPv6 dès qu'une adresse `inet6` est configurée | `ipv6 unicast-routing` |

## <RdIcon name="signpost" /> Le routage statique

Toutes les options de routage générales sont sous **`routing-options`** :

```text
[edit]
admin@R1# set routing-options static route 10.20.0.0/16 next-hop 10.0.12.2
admin@R1# set routing-options static route 0.0.0.0/0 next-hop 203.0.113.1
admin@R1# set routing-options static route 0.0.0.0/0 qualified-next-hop 198.51.100.1 preference 200
admin@R1# commit
admin@R1> show route
admin@R1> show route protocol static
admin@R1> show route 10.20.5.12
```

- `qualified-next-hop … preference 200` crée une route **flottante** de secours.
- Junos parle de **préférence** là où Cisco parle de **distance administrative** : même principe, la plus faible l'emporte, mais avec des valeurs différentes.

| Source | Préférence Junos | Distance Cisco |
| --- | --- | --- |
| Connectée (*direct*) | 0 | 0 |
| Statique | **5** | 1 |
| OSPF interne | **10** | 110 |
| OSPF externe | 150 | 110 |
| BGP | **170** | 20 (eBGP) / 200 (iBGP) |

```text
admin@R1> show route
inet.0: 9 destinations, 10 routes (9 active, 0 holddown, 0 hidden)
+ = Active Route, - = Last Active, * = Both

0.0.0.0/0          *[Static/5] 01:12:40
                    >  to 203.0.113.1 via ge-0/0/0.0
                    [Static/200] 01:12:40
                    >  to 198.51.100.1 via ge-0/0/3.0
10.0.12.0/30       *[Direct/0] 01:15:02
                    >  via ge-0/0/2.0
10.20.0.0/16       *[OSPF/10] 00:20:11, metric 2
                    >  to 10.0.12.2 via ge-0/0/2.0
```

Le `*` désigne la route **active** ; la table `inet.0` est la table IPv4 principale (`inet6.0` pour IPv6).

## <RdIcon name="split" /> Le routage inter-VLAN

### 🥢 Sur un routeur, avec des sous-interfaces

```text
[edit]
admin@R1# set interfaces ge-0/0/1 vlan-tagging
admin@R1# set interfaces ge-0/0/1 unit 10 vlan-id 10 family inet address 192.168.10.254/24
admin@R1# set interfaces ge-0/0/1 unit 20 vlan-id 20 family inet address 192.168.20.254/24
admin@R1# set interfaces ge-0/0/1 unit 99 vlan-id 99 family inet address 192.168.99.254/24
```

`vlan-tagging` active l'étiquetage 802.1Q ; chaque **unité** correspond à un VLAN (équivalent de `interface Gi0/0/1.10` + `encapsulation dot1Q 10`).

### 🏎️ Sur le commutateur de niveau 3, avec des IRB

C'est la variante du labo : **SW1 route les VLAN**, et il est relié à R1 par un lien routé.

```text
[edit]
admin@SW1# set interfaces irb unit 10 family inet address 192.168.10.254/24
admin@SW1# set interfaces irb unit 20 family inet address 192.168.20.254/24
admin@SW1# set interfaces irb unit 99 family inet address 192.168.99.254/24
admin@SW1# set vlans UTILISATEURS l3-interface irb.10
admin@SW1# set vlans VOIX l3-interface irb.20
admin@SW1# set vlans GESTION l3-interface irb.99
admin@SW1# set interfaces ge-0/0/1 description "Lien routé vers R1"
admin@SW1# set interfaces ge-0/0/1 unit 0 family inet address 192.168.1.2/30
admin@SW1# commit
```

- Il n'y a pas d'équivalent à `ip routing` : un EX route dès qu'il a des interfaces de niveau 3.
- Un port avec `family inet` (au lieu de `family ethernet-switching`) est un **port routé** (équivalent de `no switchport`).

## <RdIcon name="waypoints" /> OSPF

```text
[edit]
admin@R1# set routing-options router-id 1.1.1.1
admin@R1# set protocols ospf area 0.0.0.0 interface ge-0/0/1.0
admin@R1# set protocols ospf area 0.0.0.0 interface ge-0/0/2.0
admin@R1# set protocols ospf reference-bandwidth 100g

admin@SW1# set routing-options router-id 3.3.3.3
admin@SW1# set protocols ospf area 0.0.0.0 interface ge-0/0/1.0
admin@SW1# set protocols ospf area 0.0.0.0 interface irb.10 passive
admin@SW1# set protocols ospf area 0.0.0.0 interface irb.20 passive
admin@SW1# set protocols ospf area 0.0.0.0 interface irb.99 passive
admin@SW1# set protocols ospf reference-bandwidth 100g
```

| Junos | Cisco |
| --- | --- |
| On déclare les **interfaces** dans la zone | `network … wildcard area 0` (ou `ip ospf 1 area 0`) |
| `area 0.0.0.0` (ou `area 0`) | `area 0` |
| `interface irb.10 passive` | `passive-interface` |
| `routing-options router-id` | `router-id` |
| `reference-bandwidth 100g` | `auto-cost reference-bandwidth 100000` |

```text
admin@R1> show ospf neighbor
Address          Interface              State           ID               Pri  Dead
10.0.12.2        ge-0/0/2.0             Full            2.2.2.2          128    35
192.168.1.2      ge-0/0/1.0             Full            3.3.3.3          128    38
admin@R1> show ospf interface
admin@R1> show route protocol ospf
```

### 📜 Les politiques de routage

Chez Juniper, un protocole n'annonce **que** ce qu'une **politique** (*policy*) l'autorise à annoncer. Pour diffuser la route par défaut dans OSPF (l'équivalent de `default-information originate`), on écrit une politique qu'on **exporte** :

```text
[edit]
admin@R1# set policy-options policy-statement DEFAUT-VERS-OSPF term 1 from protocol static
admin@R1# set policy-options policy-statement DEFAUT-VERS-OSPF term 1 from route-filter 0.0.0.0/0 exact
admin@R1# set policy-options policy-statement DEFAUT-VERS-OSPF term 1 then accept
admin@R1# set protocols ospf export DEFAUT-VERS-OSPF
admin@R1# commit
```

Une politique est une suite de **termes** `from` (conditions) / `then` (action), lus dans l'ordre, comme une ACL. Le même mécanisme sert à **filtrer**, **redistribuer** entre protocoles et **modifier** des routes (BGP notamment). C'est l'une des forces de Junos : une seule syntaxe pour toutes les politiques de routage.

### 🔐 Authentifier les voisins

```text
[edit]
admin@R1# set protocols ospf area 0.0.0.0 interface ge-0/0/2.0 authentication md5 1 key "CleOspfSecrete"
```

La même clé est configurée sur le voisin.

## <RdIcon name="shield-plus" /> La redondance de passerelle : VRRP

Juniper utilise **VRRP**, le protocole **standard** (Cisco propose aussi VRRP, en plus de son HSRP). Le principe est le même : une adresse virtuelle partagée, un équipement **maître**, un ou plusieurs de **secours**.

```text
[edit]
admin@SW1# set interfaces irb unit 10 family inet address 192.168.10.252/24 vrrp-group 10 virtual-address 192.168.10.254
admin@SW1# set interfaces irb unit 10 family inet address 192.168.10.252/24 vrrp-group 10 priority 200
admin@SW1# set interfaces irb unit 10 family inet address 192.168.10.252/24 vrrp-group 10 preempt
admin@SW1# set interfaces irb unit 10 family inet address 192.168.10.252/24 vrrp-group 10 accept-data

admin@SW1b# set interfaces irb unit 10 family inet address 192.168.10.253/24 vrrp-group 10 virtual-address 192.168.10.254
admin@SW1b# set interfaces irb unit 10 family inet address 192.168.10.253/24 vrrp-group 10 priority 100
```

```text
admin@SW1> show vrrp summary
Interface     State       Group   VR state       VR Mode    Type   Address
irb.10        up             10   master          Active    lcl    192.168.10.252
                                                            vip    192.168.10.254
```

- **`accept-data`** permet au maître de répondre lui-même aux `ping` vers l'adresse virtuelle (refusé par défaut, selon la norme).
- Avec la redondance, l'adresse réelle de l'IRB n'est plus la passerelle : `192.168.10.252` et `.253` pour les deux commutateurs, **`.254`** en adresse virtuelle.

> 📖 ***Bon à savoir*** 
>
> Junos sait aussi isoler des tables de routage complètes dans des **instances de routage** (`routing-instances`, type `virtual-router` ou `vrf`) : l'équivalent des **VRF** de Cisco, utilisé pour séparer des réseaux qui ne doivent jamais communiquer, ou isoler la gestion.

## <RdIcon name="clipboard-check" /> À retenir

- Adresse sur une **unité** et une **famille** : `unit 0 family inet address …/30` ; interfaces actives par défaut.
- Routes sous **`routing-options static`** ; **préférence** 5 pour le statique, 10 pour OSPF (au lieu de 1 et 110 chez Cisco).
- Inter-VLAN : unités avec `vlan-id` sur un routeur (`vlan-tagging`), ou **IRB** (`l3-interface irb.10`) sur un EX.
- **OSPF** : on déclare les **interfaces** dans `area 0.0.0.0`, `passive` vers les postes ; `show ospf neighbor`.
- Les annonces passent par des **politiques** (`policy-statement`, `export`) : c'est ainsi qu'on diffuse la route par défaut.
- **VRRP** (`vrrp-group`, `virtual-address`, `priority`, `preempt`, `accept-data`) pour une passerelle redondante.
