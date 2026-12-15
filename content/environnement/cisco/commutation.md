---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="toggle-right" /> Commutation
<ais />

> 📖 ***Rappel*** 
>
> Le rôle des commutateurs et les sous-réseaux sont présentés dans [Les réseaux locaux (LAN)](/reseaux/lan). La sécurité des VLAN (VLAN natif, DTP, PVLAN) est approfondie dans [Sécurisation des commutateurs](/reseaux/durcissement/security-commu).

## <RdIcon name="layers" /> Les VLAN

Un **VLAN** découpe un commutateur physique en plusieurs **réseaux logiques** isolés : les postes du VLAN 10 ne voient pas ceux du VLAN 20 sans passer par un routeur. Chaque VLAN correspond en général à un **sous-réseau IP**.

### ➕ Créer les VLAN

```text
SW1(config)# vlan 10
SW1(config-vlan)# name UTILISATEURS
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name VOIX
SW1(config-vlan)# vlan 99
SW1(config-vlan)# name GESTION
SW1(config-vlan)# vlan 999
SW1(config-vlan)# name NATIF
SW1(config-vlan)# end
SW1# show vlan brief
```

Le **VLAN 1** existe toujours et ne se supprime pas : tous les ports y sont par défaut. On ne l'utilise **pas** pour les données ni pour la gestion.

### 🔌 Les ports d'accès

Un **port d'accès** appartient à **un seul** VLAN ; les trames y circulent **sans étiquette**. C'est le cas des ports de postes, imprimantes, serveurs.

```text
SW2(config)# interface range GigabitEthernet1/0/1 - 24
SW2(config-if-range)# description Postes bureau
SW2(config-if-range)# switchport mode access
SW2(config-if-range)# switchport access vlan 10
SW2(config-if-range)# switchport voice vlan 20
SW2(config-if-range)# spanning-tree portfast
SW2(config-if-range)# spanning-tree bpduguard enable
SW2(config-if-range)# no shutdown
```

- **`interface range`** applique la configuration à plusieurs ports d'un coup.
- **`switchport mode access`** force le mode accès (et désactive la négociation **DTP**).
- **`switchport voice vlan 20`** : un téléphone IP branché sur le port utilise le VLAN 20 (étiqueté), le PC branché derrière le téléphone le VLAN 10.
- **`portfast`** et **`bpduguard`** : voir Spanning Tree plus bas.

> 💡 Une faute de frappe (`swhitchport`) donne `% Invalid input detected at '^' marker.` : le `^` est placé sous l'erreur.

### 🛣️ Les trunks

Un **trunk** transporte **plusieurs** VLAN sur un même lien (entre commutateurs, ou vers un routeur ou un hyperviseur). Chaque trame porte une **étiquette 802.1Q** qui indique son VLAN, sauf celles du **VLAN natif**.

```text
SW1(config)# interface range GigabitEthernet1/0/45 - 46
SW1(config-if-range)# description Trunks vers SW2 et SW3
SW1(config-if-range)# switchport trunk encapsulation dot1q
SW1(config-if-range)# switchport mode trunk
SW1(config-if-range)# switchport trunk allowed vlan 10,20,99
SW1(config-if-range)# switchport trunk native vlan 999
SW1(config-if-range)# switchport nonegotiate
SW1(config-if-range)# end
SW1# show interfaces trunk
```

| Commande | Effet |
| --- | --- |
| `switchport trunk encapsulation dot1q` | Choisir 802.1Q. Seulement sur les modèles qui gèrent aussi l'ancien ISL (3560, 3750) ; ailleurs (2960, Catalyst 9000), la commande n'existe pas : 802.1Q est le seul choix |
| `switchport mode trunk` | Forcer le mode trunk |
| `switchport trunk allowed vlan` | Ne transporter **que** les VLAN nécessaires (`add` / `remove` pour modifier la liste) |
| `switchport trunk native vlan 999` | VLAN natif sur un VLAN **inutilisé**, identique des deux côtés |
| `switchport nonegotiate` | Désactiver DTP |

> ⚠️ **Attention :** `switchport trunk allowed vlan 30` **remplace** la liste. Pour ajouter un VLAN sans couper les autres : `switchport trunk allowed vlan add 30`. L'oubli de `add` est une cause classique de panne.

## <RdIcon name="git-fork" /> Le Spanning Tree

### 🔁 Le problème des boucles

Pour la **redondance**, on relie les commutateurs par plusieurs chemins. Mais au niveau 2, une trame n'a pas de durée de vie : un **broadcast** (une requête ARP, par exemple) tourne indéfiniment dans une boucle et se multiplie, c'est la **tempête de broadcast**. Le réseau est saturé en quelques secondes.

Le **Spanning Tree** (STP, 802.1D) détecte les boucles et **bloque** les ports en trop, tout en gardant la redondance : si un lien tombe, un port bloqué s'ouvre.

1. Les commutateurs élisent un **pont racine** (*root bridge*) : celui qui a la plus petite **priorité** (puis la plus petite adresse MAC).
2. Chaque commutateur choisit son meilleur chemin vers la racine (**port racine**).
3. Les ports redondants sont **bloqués**.

### ⚙️ Configurer

Cisco utilise par défaut **PVST+** : un arbre par VLAN. On choisit sa variante rapide, **Rapid PVST+** (802.1w), qui converge en quelques secondes au lieu de 30 à 50 :

```text
SW1(config)# spanning-tree mode rapid-pvst
SW1(config)# spanning-tree vlan 10,20,99 root primary
SW2(config)# spanning-tree mode rapid-pvst
```

- **`root primary`** abaisse la priorité de SW1 pour qu'il soit la **racine** (équivalent de `spanning-tree vlan 10 priority 24576`). On place la racine sur le commutateur de **cœur**, jamais au hasard : sinon, c'est le plus vieux commutateur (plus petite MAC) qui gagne.
- `root secondary` désigne la racine de secours.

```text
SW1# show spanning-tree vlan 10
SW1# show spanning-tree summary
```

### 🛡️ Protéger les ports d'accès

| Fonction | Rôle |
| --- | --- |
| **PortFast** | Le port passe **immédiatement** en transmission (un poste n'attend plus 30 s son adresse DHCP). Seulement sur les ports vers des **hôtes** |
| **BPDU Guard** | Si un port PortFast reçoit une **BPDU** (un commutateur y a été branché), il est **désactivé** (*err-disabled*) |
| **Root Guard** | Empêche un commutateur branché sur ce port de devenir racine |

```text
SW2(config)# spanning-tree portfast default        (PortFast sur tous les ports d'accès)
SW2(config)# spanning-tree portfast bpduguard default
SW2(config)# errdisable recovery cause bpduguard
SW2(config)# errdisable recovery interval 300
```

Un port en **err-disabled** se réactive avec `shutdown` puis `no shutdown`, ou automatiquement avec `errdisable recovery`. `show interfaces status err-disabled` les liste.

> 📖 ***Bon à savoir*** 
>
> Pour les grands réseaux, **MST** (802.1s) regroupe plusieurs VLAN dans une même instance, et interopère avec les autres constructeurs. Juniper utilise RSTP ou MSTP par défaut (voir [Juniper : commutation](/environnement/juniper/commutation)).

## <RdIcon name="link" /> L'EtherChannel

Un **EtherChannel** regroupe plusieurs liens physiques en **un seul lien logique** (`Port-channel`) : le débit s'additionne, et la perte d'un lien ne coupe rien. Sans lui, le Spanning Tree bloquerait tous les liens sauf un.

| Mode | Protocole | Négociation |
| --- | --- | --- |
| `active` / `passive` | **LACP** (802.3ad, standard) | `active` initie ; au moins un côté en `active` |
| `desirable` / `auto` | PAgP (propriétaire Cisco) | Équivalent pour PAgP |
| `on` | Aucun | Forcé, sans contrôle : à éviter |

```text
SW1(config)# interface range GigabitEthernet1/0/47 - 48
SW1(config-if-range)# description LACP vers SW2
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# exit
SW1(config)# interface Port-channel1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport trunk native vlan 999
SW1(config-if)# end
SW1# show etherchannel summary
```

```text
Group  Port-channel  Protocol    Ports
------+-------------+-----------+------------------------------
1      Po1(SU)         LACP      Gi1/0/47(P)  Gi1/0/48(P)
```

`SU` : agrégat de niveau 2, en service ; `P` : port intégré à l'agrégat. Les ports membres doivent avoir **la même configuration** (vitesse, duplex, mode, VLAN) ; on configure ensuite l'interface `Port-channel`, qui la propage aux membres.

> ⚠️ **Attention :** câbler les deux liens **avant** d'avoir configuré l'agrégat des deux côtés crée une boucle, que le Spanning Tree doit rattraper. On configure d'abord, on câble ensuite.

## <RdIcon name="copy" /> La recopie de port (SPAN)

**SPAN** (*Switched Port Analyzer*) copie le trafic d'un ou plusieurs ports (ou VLAN) vers un **port d'analyse**, où l'on branche un poste avec **Wireshark** ou une sonde de détection d'intrusion (voir [Wireshark](/reseaux/depannage/wireshark)).

```text
SW1(config)# monitor session 1 source interface GigabitEthernet1/0/1 both
SW1(config)# monitor session 1 destination interface GigabitEthernet1/0/24
SW1# show monitor session 1
```

- `both` : trafic entrant et sortant (`rx` ou `tx` pour un seul sens). La source peut aussi être un VLAN : `source vlan 10`.
- Le port de destination ne sert **plus** qu'à l'analyse.
- **RSPAN** et **ERSPAN** envoient la copie vers un autre commutateur, par un VLAN dédié ou un tunnel GRE.

## <RdIcon name="lock" /> La sécurité des ports

**Port Security** limite les adresses MAC autorisées sur un port d'accès : une prise réseau ne sert pas à brancher un commutateur ou un point d'accès pirate.

```text
SW2(config)# interface range GigabitEthernet1/0/1 - 24
SW2(config-if-range)# switchport port-security
SW2(config-if-range)# switchport port-security maximum 2
SW2(config-if-range)# switchport port-security mac-address sticky
SW2(config-if-range)# switchport port-security violation restrict
SW2(config-if-range)# end
SW2# show port-security
SW2# show port-security interface Gi1/0/5
```

| Réaction (`violation`) | Effet |
| --- | --- |
| `shutdown` (défaut) | Le port passe en **err-disabled** |
| `restrict` | Les trames des MAC en trop sont jetées, l'incident est **journalisé** |
| `protect` | Les trames sont jetées, **sans** journal |

`maximum 2` : un téléphone IP et un PC. `sticky` mémorise les adresses apprises dans la configuration.

Les autres protections de la couche 2 (**DHCP Snooping**, **Dynamic ARP Inspection**, **802.1X**) sont détaillées dans [Sécurisation](./securite) et [Sécurisation des commutateurs](/reseaux/durcissement/security-commu).

## <RdIcon name="clipboard-check" /> À retenir

- On crée les VLAN (`vlan 10`, `name`), puis on affecte les ports : **accès** (un VLAN, sans étiquette) ou **trunk** (802.1Q, plusieurs VLAN).
- Trunk : `allowed vlan` restreint (attention au mot-clé **`add`**), VLAN **natif** inutilisé, `nonegotiate`.
- Spanning Tree : **`rapid-pvst`**, racine choisie (`root primary`) sur le cœur, **PortFast + BPDU Guard** sur les ports d'accès.
- EtherChannel **LACP** (`channel-group 1 mode active`), configuré avant d'être câblé ; `show etherchannel summary`.
- **SPAN** (`monitor session`) pour analyser le trafic ; **Port Security** pour limiter les MAC.
