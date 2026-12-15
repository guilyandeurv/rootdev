---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="router" /> Routage
<ais />

> 📖 ***Rappel*** 
>
> Le rôle des routeurs et le découpage en sous-réseaux sont présentés dans [Les réseaux locaux (LAN)](/reseaux/lan) et [Le modèle TCP/IP](/reseaux/tcp).

## <RdIcon name="ethernet-port" /> Les interfaces d'un routeur

Sur un routeur, chaque interface physique est dans un **réseau différent** et reçoit une adresse IP. Les interfaces d'un routeur sont **désactivées** par défaut.

```text
R1(config)# interface GigabitEthernet0/0/0
R1(config-if)# description Lien Internet (FAI)
R1(config-if)# ip address 203.0.113.2 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface GigabitEthernet0/0/2
R1(config-if)# description Lien vers R2 Gi0/0/2
R1(config-if)# ip address 10.0.12.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# end
R1# show ip interface brief
```

```text
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0/0   203.0.113.2     YES manual up                    up
GigabitEthernet0/0/1   unassigned      YES unset  up                    up
GigabitEthernet0/0/2   10.0.12.1       YES manual up                    up
```

| Status / Protocol | Signification |
| --- | --- |
| `up` / `up` | Tout va bien |
| `down` / `down` | Câble débranché, équipement d'en face éteint |
| `administratively down` / `down` | Interface désactivée : il manque `no shutdown` |
| `up` / `down` | Problème de niveau 2 (encapsulation, négociation) |

Chaque interface configurée crée une route **connectée** (`C`) dans la table de routage.

### 🌐 IPv6

```text
R1(config)# ipv6 unicast-routing
R1(config)# interface GigabitEthernet0/0/2
R1(config-if)# ipv6 address 2001:db8:12::1/64
R1(config-if)# end
R1# show ipv6 interface brief
```

## <RdIcon name="signpost" /> Le routage statique

Une **route statique** indique à la main par où joindre un réseau. Elle convient aux petits réseaux, et à la route **par défaut** vers Internet.

```text
R1(config)# ip route 10.20.0.0 255.255.0.0 10.0.12.2
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1# show ip route
R1# show ip route static
```

La syntaxe est : `ip route` **réseau de destination**, **masque**, puis **prochain saut** (l'adresse du routeur voisin) ou **interface de sortie**.

> ⚠️ **Attention :** le prochain saut est l'adresse d'un **routeur**, jamais une adresse de réseau. `ip route 192.168.1.0 255.255.255.0 192.168.0.0` est une erreur fréquente : on écrit `ip route 192.168.1.0 255.255.255.0 192.168.0.2`, où `192.168.0.2` est le routeur voisin. Désigner seulement une interface de sortie ne convient qu'aux liens **point à point** (série).

### 🪂 La route flottante

Une route **de secours** porte une **distance administrative** plus élevée : elle n'est utilisée que si la route principale disparaît.

```text
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1 200
```

### 📏 La distance administrative

Quand plusieurs sources proposent une route vers le même réseau, le routeur garde celle dont la **distance administrative** est la plus faible :

| Source | Distance |
| --- | --- |
| Connectée | 0 |
| Statique | 1 |
| eBGP | 20 |
| OSPF | 110 |
| RIP | 120 |
| iBGP | 200 |

À distance égale, c'est la route la plus **précise** (le masque le plus long) qui l'emporte.

### 📖 Lire la table de routage

```text
R1# show ip route
Codes: C - connected, S - static, O - OSPF, * - candidate default ...

Gateway of last resort is 203.0.113.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 203.0.113.1
      10.0.0.0/8 is variably subnetted, 3 subnets, 3 masks
C        10.0.12.0/30 is directly connected, GigabitEthernet0/0/2
L        10.0.12.1/32 is directly connected, GigabitEthernet0/0/2
S        10.20.0.0/16 [1/0] via 10.0.12.2
O     192.168.10.0/24 [110/2] via 192.168.1.2, 00:12:44, GigabitEthernet0/0/1
```

`[1/0]` : distance administrative / métrique. `L` : l'adresse de l'interface elle-même.

## <RdIcon name="split" /> Le routage inter-VLAN

Les VLAN sont isolés : pour qu'ils communiquent, il faut un équipement de **niveau 3**.

### 🥢 Le routeur sur un trunk (*router-on-a-stick*)

Une seule interface physique du routeur, en **trunk**, découpée en **sous-interfaces**, une par VLAN :

```text
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# no shutdown
R1(config-if)# interface GigabitEthernet0/0/1.10
R1(config-subif)# description Passerelle VLAN 10
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 192.168.10.254 255.255.255.0
R1(config-subif)# interface GigabitEthernet0/0/1.20
R1(config-subif)# encapsulation dot1Q 20
R1(config-subif)# ip address 192.168.20.254 255.255.255.0
R1(config-subif)# interface GigabitEthernet0/0/1.99
R1(config-subif)# encapsulation dot1Q 99
R1(config-subif)# ip address 192.168.99.254 255.255.255.0
R1(config-subif)# interface GigabitEthernet0/0/1.999
R1(config-subif)# encapsulation dot1Q 999 native
```

Le port du commutateur en face est un **trunk** (voir [Commutation](./commutation)). Simple, mais tout le trafic entre VLAN passe par un seul lien.

### 🏎️ Le commutateur de niveau 3

Un commutateur de **niveau 3** route lui-même entre ses **SVI**, à la vitesse du matériel. C'est la solution normale dans un réseau d'entreprise :

```text
SW1(config)# ip routing
SW1(config)# interface vlan 10
SW1(config-if)# ip address 192.168.10.254 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# interface vlan 20
SW1(config-if)# ip address 192.168.20.254 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# interface GigabitEthernet1/0/1
SW1(config-if)# description Lien routé vers R1
SW1(config-if)# no switchport
SW1(config-if)# ip address 192.168.1.2 255.255.255.252
SW1(config-if)# exit
SW1(config)# ip route 0.0.0.0 0.0.0.0 192.168.1.1
```

- **`ip routing`** active le routage (désactivé par défaut).
- **`no switchport`** transforme un port de commutateur en **port routé**, avec sa propre adresse IP.

Dans la suite du labo, on retient cette variante : **SW1 route les VLAN**, et il est relié à R1 par le lien routé `192.168.1.0/30` (R1 : `192.168.1.1` sur Gi0/0/1).

## <RdIcon name="waypoints" /> OSPF

Dès que le réseau compte plusieurs routeurs, maintenir des routes statiques devient ingérable. **OSPF** (*Open Shortest Path First*) est un protocole de routage **dynamique** et standard : les routeurs s'échangent l'état de leurs liens et calculent eux-mêmes les meilleurs chemins, et basculent en cas de panne.

| Notion | Définition |
| --- | --- |
| **Voisins** | Routeurs OSPF du même segment, qui s'échangent des messages *Hello* |
| **Zone** (*area*) | Ensemble de routeurs qui partagent la même carte du réseau ; la zone **0** (*backbone*) relie les autres |
| **Router ID** | Identifiant unique du routeur, au format d'une adresse IPv4 |
| **Coût** | Métrique d'un lien, calculée selon son débit ; OSPF choisit le chemin de coût total le plus faible |

```text
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# passive-interface default
R1(config-router)# no passive-interface GigabitEthernet0/0/1
R1(config-router)# no passive-interface GigabitEthernet0/0/2
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# network 192.168.1.0 0.0.0.3 area 0
R1(config-router)# default-information originate
R1(config-router)# auto-cost reference-bandwidth 100000

SW1(config)# router ospf 1
SW1(config-router)# router-id 3.3.3.3
SW1(config-router)# passive-interface default
SW1(config-router)# no passive-interface GigabitEthernet1/0/1
SW1(config-router)# network 192.168.1.0 0.0.0.3 area 0
SW1(config-router)# network 192.168.10.0 0.0.0.255 area 0
SW1(config-router)# network 192.168.20.0 0.0.0.255 area 0
SW1(config-router)# network 192.168.99.0 0.0.0.255 area 0
SW1(config-router)# auto-cost reference-bandwidth 100000
```

R1 échange ses routes avec R2 (site distant) et SW1 ; SW1 annonce ses VLAN sans envoyer de messages OSPF vers les postes. La route statique par défaut de SW1 devient inutile : R1 l'annonce.

| Commande | Effet |
| --- | --- |
| `router ospf 1` | Processus OSPF numéro 1 (numéro local, sans lien avec la zone) |
| `network … area 0` | Activer OSPF sur les interfaces de ce réseau. Le masque est **inversé** (*wildcard* : `0.0.0.255` pour un /24) |
| `passive-interface default` | Ne pas envoyer de messages OSPF sur les interfaces (réseaux de postes) : leurs réseaux sont annoncés, mais personne ne peut s'y faire passer pour un routeur |
| `no passive-interface` | Sauf vers les **vrais** voisins OSPF |
| `default-information originate` | Annoncer la route par défaut aux autres routeurs |
| `auto-cost reference-bandwidth` | Débit de référence en Mbit/s, pour distinguer les liens de 1, 10 et 100 Gbit/s (même valeur sur **tous** les routeurs) |

On peut aussi activer OSPF directement sur l'interface : `ip ospf 1 area 0`.

```text
R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:36    10.0.12.2       GigabitEthernet0/0/2
3.3.3.3           1   FULL/BDR        00:00:33    192.168.1.2     GigabitEthernet0/0/1
R1# show ip route ospf
R1# show ip protocols
R1# show ip ospf interface brief
```

L'état **FULL** indique que les deux routeurs ont synchronisé leurs bases. Pour devenir voisins, deux routeurs doivent avoir la **même zone**, le même **sous-réseau**, les mêmes **minuteurs** (*hello*, *dead*), la même **authentification** et une **MTU** identique.

Pour authentifier les voisins (évite qu'un routeur pirate injecte des routes) :

```text
R1(config)# key chain OSPF-CLES
R1(config-keychain)# key 1
R1(config-keychain-key)# key-string CleOspfSecrete
R1(config-keychain-key)# cryptographic-algorithm hmac-sha-256
R1(config-keychain-key)# exit
R1(config-keychain)# exit
R1(config)# interface GigabitEthernet0/0/2
R1(config-if)# ip ospf authentication key-chain OSPF-CLES
```

> 📖 ***Bon à savoir*** 
>
> **BGP** est le protocole de routage **entre** organisations (Internet, opérateurs, liens multiples vers des FAI). Il est présenté dans [Les réseaux étendus (WAN)](/reseaux/wan). **EIGRP** est un protocole propriétaire Cisco, de moins en moins utilisé au profit d'OSPF.

## <RdIcon name="shield-plus" /> La redondance de passerelle : HSRP

Si le seul équipement qui sert de **passerelle** aux postes tombe, tout le VLAN est coupé. **HSRP** (*Hot Standby Router Protocol*, propriétaire Cisco) partage une **adresse IP virtuelle** entre deux équipements : l'un est **actif**, l'autre prend le relais en quelques secondes.

```text
SW1(config)# interface vlan 10
SW1(config-if)# ip address 192.168.10.252 255.255.255.0
SW1(config-if)# standby version 2
SW1(config-if)# standby 10 ip 192.168.10.254
SW1(config-if)# standby 10 priority 110
SW1(config-if)# standby 10 preempt

SW1b(config)# interface vlan 10
SW1b(config-if)# ip address 192.168.10.253 255.255.255.0
SW1b(config-if)# standby version 2
SW1b(config-if)# standby 10 ip 192.168.10.254
```

```text
SW1# show standby brief
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   110 P Active  local           192.168.10.253  192.168.10.254
```

- Les postes utilisent **192.168.10.254** comme passerelle : l'adresse ne change jamais.
- La plus forte **priorité** (défaut 100) devient active ; **`preempt`** lui permet de reprendre la main à son retour.
- **VRRP** est l'équivalent **standard** (`vrrp 10 address-family ipv4` sur IOS XE) : c'est lui qu'on utilise avec d'autres constructeurs, et celui de Juniper (voir [Juniper : routage](/environnement/juniper/routage)).

## <RdIcon name="clipboard-check" /> À retenir

- Interfaces de routeur : `ip address`, **`no shutdown`** ; `show ip interface brief` (Status / Protocol).
- Route statique : `ip route réseau masque prochain-saut` ; route par défaut `0.0.0.0 0.0.0.0` ; route **flottante** avec une distance plus élevée.
- Inter-VLAN : sous-interfaces `encapsulation dot1Q` sur un routeur, ou **SVI + `ip routing`** sur un commutateur de niveau 3.
- **OSPF** : `router ospf`, `router-id`, `network … area 0` (masque inversé), `passive-interface default` ; `show ip ospf neighbor` (FULL).
- **HSRP** (ou VRRP) fournit une passerelle virtuelle redondante.
