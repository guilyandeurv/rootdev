---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="toggle-right" /> Commutation
<ais />

> 📖 ***Rappel*** 
>
> Les notions (VLAN, trunk, Spanning Tree, agrégation) sont expliquées dans [Cisco : commutation](/environnement/cisco/commutation) ; cette page en donne la mise en œuvre sur les commutateurs **EX**, avec la syntaxe **ELS** des modèles actuels.

## <RdIcon name="layers" /> Les VLAN

### ➕ Créer les VLAN

Sur Junos, un VLAN a un **nom** et un **identifiant** ; c'est le **nom** qu'on utilise ensuite partout.

```text
[edit]
admin@SW1# set vlans UTILISATEURS vlan-id 10
admin@SW1# set vlans VOIX vlan-id 20
admin@SW1# set vlans GESTION vlan-id 99
admin@SW1# set vlans NATIF vlan-id 999
admin@SW1# commit
admin@SW1# run show vlans
```

Le VLAN **`default`** (identifiant 1) contient les ports non configurés.

### 🔌 Les ports d'accès

```text
[edit]
admin@SW2# set interfaces interface-range POSTES member-range ge-0/0/0 to ge-0/0/23
admin@SW2# set interfaces interface-range POSTES description "Postes bureau"
admin@SW2# set interfaces interface-range POSTES unit 0 family ethernet-switching interface-mode access
admin@SW2# set interfaces interface-range POSTES unit 0 family ethernet-switching vlan members UTILISATEURS
admin@SW2# set switch-options voip interface access-ports vlan VOIX
```

| Junos | Cisco |
| --- | --- |
| `interface-range POSTES member-range ge-0/0/0 to ge-0/0/23` | `interface range Gi1/0/1 - 24` |
| `family ethernet-switching interface-mode access` | `switchport mode access` |
| `vlan members UTILISATEURS` | `switchport access vlan 10` |
| `switch-options voip interface access-ports vlan VOIX` | `switchport voice vlan 20` |
| `set interfaces ge-0/0/40 disable` | `shutdown` |

Un **interface-range** nommé est réutilisable : toute modification s'applique à tous ses membres. `access-ports` désigne tous les ports en mode accès.

### 🛣️ Les trunks

```text
[edit]
admin@SW1# set interfaces ge-0/0/45 description "Trunk vers SW3"
admin@SW1# set interfaces ge-0/0/45 native-vlan-id 999
admin@SW1# set interfaces ge-0/0/45 unit 0 family ethernet-switching interface-mode trunk
admin@SW1# set interfaces ge-0/0/45 unit 0 family ethernet-switching vlan members [ UTILISATEURS VOIX GESTION NATIF ]
admin@SW1# commit
admin@SW1# run show ethernet-switching interface ge-0/0/45
```

- Les crochets `[ … ]` donnent une **liste**. `set … vlan members VOIX` **ajoute** un VLAN à la liste (au contraire de Cisco, où il faut `add`) ; `delete … vlan members VOIX` le retire.
- Le VLAN **natif** se déclare sur l'interface **physique** (`native-vlan-id`), et doit aussi figurer dans la liste des membres.
- Junos n'a **pas** de DTP : un port n'est trunk que s'il est configuré comme tel.

## <RdIcon name="git-fork" /> Le Spanning Tree

Les commutateurs EX utilisent **RSTP** (802.1w) par défaut, avec un seul arbre pour tous les VLAN. **MSTP** (802.1s) permet plusieurs instances, et **VSTP** un arbre par VLAN, compatible avec le PVST+ de Cisco.

```text
[edit]
admin@SW1# set protocols rstp bridge-priority 4k
admin@SW2# set protocols rstp interface ge-0/0/5 edge        (à répéter pour chaque port d'accès)
admin@SW2# set protocols rstp bpdu-block-on-edge
admin@SW2# commit
admin@SW1> show spanning-tree bridge
admin@SW1> show spanning-tree interface
```

| Junos | Cisco | Effet |
| --- | --- | --- |
| `rstp bridge-priority 4k` | `spanning-tree vlan … priority 4096` / `root primary` | Devenir la **racine** (multiples de 4k, plus petit = prioritaire) |
| `rstp interface … edge` | `spanning-tree portfast` | Port vers un hôte : passage immédiat en transmission |
| `rstp bpdu-block-on-edge` | `spanning-tree portfast bpduguard default` | Bloquer un port **edge** qui reçoit une BPDU |
| `clear error bpdu interface ge-0/0/5` | `shutdown` / `no shutdown` | Réactiver un port bloqué |

> ⚠️ **Attention :** dans un réseau **mixte** Cisco et Juniper, les arbres doivent s'entendre : on utilise **MSTP** des deux côtés, ou **VSTP** côté Juniper face au Rapid PVST+ de Cisco. Sinon, le comportement du Spanning Tree aux frontières devient difficile à prévoir.

## <RdIcon name="link" /> Les agrégats de liens (LAG)

Chez Juniper, un EtherChannel s'appelle un **agrégat Ethernet** (*aggregated Ethernet*), interface **`aeN`**. Il faut d'abord déclarer combien d'agrégats l'équipement peut créer.

```text
[edit]
admin@SW1# set chassis aggregated-devices ethernet device-count 4
admin@SW1# set interfaces ge-0/0/46 ether-options 802.3ad ae0
admin@SW1# set interfaces ge-0/0/47 ether-options 802.3ad ae0
admin@SW1# set interfaces ae0 description "LACP vers SW2"
admin@SW1# set interfaces ae0 aggregated-ether-options lacp active
admin@SW1# set interfaces ae0 aggregated-ether-options lacp periodic fast
admin@SW1# set interfaces ae0 native-vlan-id 999
admin@SW1# set interfaces ae0 unit 0 family ethernet-switching interface-mode trunk
admin@SW1# set interfaces ae0 unit 0 family ethernet-switching vlan members [ UTILISATEURS VOIX GESTION NATIF ]
admin@SW1# commit
admin@SW1> show lacp interfaces
admin@SW1> show interfaces ae0 terse
```

| Junos | Cisco |
| --- | --- |
| `chassis aggregated-devices ethernet device-count 4` | (rien) |
| `ge-0/0/46 ether-options 802.3ad ae0` | `channel-group 1` |
| `ae0 aggregated-ether-options lacp active` | `mode active` |
| `interface ae0` | `interface Port-channel1` |
| `show lacp interfaces` | `show etherchannel summary` |

- Les ports membres ne portent **aucune** configuration de VLAN : tout se règle sur `ae0`.
- Sans `lacp active` (ou `passive`), l'agrégat est **statique**, sans contrôle : à éviter.
- Sur les routeurs et pare-feu (MX, SRX), l'option s'écrit `gigether-options 802.3ad ae0`.

> 📖 ***Bon à savoir*** 
>
> Plusieurs commutateurs EX peuvent former un **Virtual Chassis** : ils se gèrent alors comme un seul équipement (une configuration, une adresse), et un agrégat peut répartir ses liens sur plusieurs membres. C'est l'équivalent de la pile **StackWise** de Cisco. Les interfaces du membre 1 se nomment `ge-1/0/x`.

## <RdIcon name="copy" /> La recopie de port (analyzer)

L'équivalent du SPAN de Cisco s'appelle un **analyzer** :

```text
[edit]
admin@SW1# set forwarding-options analyzer ANALYSE input ingress interface ge-0/0/1.0
admin@SW1# set forwarding-options analyzer ANALYSE input egress interface ge-0/0/1.0
admin@SW1# set forwarding-options analyzer ANALYSE output interface ge-0/0/23.0
admin@SW1# commit
admin@SW1> show forwarding-options analyzer
```

- `ingress` : trafic **reçu** par le port ; `egress` : trafic **émis**. On peut aussi copier un VLAN entier : `input ingress vlan UTILISATEURS`.
- Le port de sortie est **réservé** à l'analyse (poste avec **Wireshark**, sonde de détection d'intrusion).

## <RdIcon name="lock" /> Limiter les adresses MAC

L'équivalent du Port Security de Cisco est la **limitation des adresses MAC** par interface :

```text
[edit]
admin@SW2# set switch-options interface ge-0/0/5.0 interface-mac-limit 2
admin@SW2# set switch-options interface ge-0/0/5.0 interface-mac-limit packet-action drop-and-log
admin@SW2# set switch-options interface ge-0/0/5.0 persistent-learning
admin@SW2# commit
admin@SW2> show ethernet-switching table interface ge-0/0/5
```

| Action (`packet-action`) | Équivalent Cisco (`violation`) |
| --- | --- |
| `drop` | `protect` |
| `drop-and-log` | `restrict` |
| `shutdown` | `shutdown` |

**`persistent-learning`** mémorise les adresses apprises, comme `mac-address sticky`. Les protections DHCP Snooping et ARP Inspection sont dans [Sécurisation](./securite).

## <RdIcon name="clipboard-check" /> À retenir

- Les VLAN ont un **nom** (`set vlans UTILISATEURS vlan-id 10`), utilisé partout ensuite.
- Ports : `unit 0 family ethernet-switching interface-mode access|trunk`, `vlan members` ; **interface-range** pour grouper ; `native-vlan-id` sur l'interface physique ; pas de DTP.
- **RSTP** par défaut ; racine avec `bridge-priority`, ports `edge` + **`bpdu-block-on-edge`** ; MSTP ou VSTP face à Cisco.
- Agrégats **`ae`** : `device-count`, `ether-options 802.3ad ae0`, **`lacp active`**, configuration sur `ae0`.
- **Analyzer** pour la recopie de port ; `interface-mac-limit` pour limiter les MAC.
