---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-cisco" /> Cisco : prise en main
<ais />

## <RdIcon name="compass" /> L'environnement Cisco

**Cisco** est le premier constructeur mondial d'équipements réseau : commutateurs (gamme **Catalyst**), routeurs (**ISR**, **Catalyst 8000**), pare-feu (**Firepower**, **Secure Firewall**), équipements de centre de données (**Nexus**).

Ces équipements fonctionnent avec plusieurs systèmes d'exploitation, qui partagent la même logique de ligne de commande :

| Système | Équipements |
| --- | --- |
| **IOS** | Historique : anciens Catalyst (2960) et routeurs ISR G2 |
| **IOS XE** | Version moderne d'IOS (noyau Linux) : Catalyst 9000, ISR 4000, Catalyst 8000 |
| **NX-OS** | Centre de données : commutateurs Nexus |
| **IOS XR** | Routeurs d'opérateurs |

Ce cours utilise **IOS / IOS XE**, le cas le plus courant en entreprise. Les notions réseau (VLAN, routage, NAT) sont présentées dans les cours [LAN](/reseaux/lan), [WAN](/reseaux/wan) et [NAT et PAT](/reseaux/nat). Le même plan est suivi par le cours [Juniper](/environnement/juniper/intro), pour comparer les deux constructeurs.

> 📖 ***Bon à savoir*** 
>
> Pour s'entraîner sans matériel : **Cisco Packet Tracer** (gratuit, simulateur), **Cisco Modeling Labs** (images IOS réelles), ou **GNS3** / **EVE-NG** avec des images virtuelles.

## <RdIcon name="cable" /> Se connecter à l'équipement

### 🔌 Le port console

Un équipement neuf n'a pas d'adresse IP : la première configuration se fait par le **port console**, avec un câble **RJ45-série** (câble « bleu »), ou un câble **USB** sur les modèles récents.

Un logiciel de terminal (**PuTTY**, **Tera Term**, `screen` ou `minicom` sous Linux) se connecte avec les paramètres suivants :

| Paramètre | Valeur |
| --- | --- |
| Vitesse | **9600** bauds |
| Bits de données | 8 |
| Parité | Aucune |
| Bits d'arrêt | 1 |
| Contrôle de flux | Aucun |

```bash
# Depuis Linux ou macOS, avec un adaptateur USB-série
screen /dev/ttyUSB0 9600
```

Une fois l'équipement configuré, on l'administre **à distance**, en **SSH** (voir [Configuration de base](./bases)).

### 🚀 Le premier démarrage

Sans configuration enregistrée, IOS propose un **assistant** :

```text
Would you like to enter the initial configuration dialog? [yes/no]:
```

On répond **`no`** : la configuration se fait à la main, ce qui est plus clair et reproductible.

## <RdIcon name="terminal" /> La ligne de commande

### 🪜 Les modes

La CLI Cisco est organisée en **modes** imbriqués. L'invite indique le mode courant :

| Mode | Invite | Accès | Usage |
| --- | --- | --- | --- |
| Utilisateur | `Switch>` | À la connexion | Consultation limitée |
| Privilégié | `Switch#` | `enable` | Toutes les commandes `show`, sauvegarde, redémarrage |
| Configuration globale | `Switch(config)#` | `configure terminal` | Réglages de l'équipement |
| Interface | `Switch(config-if)#` | `interface GigabitEthernet1/0/1` | Réglages d'un port |
| Ligne | `Switch(config-line)#` | `line vty 0 15` | Accès console et distants |
| VLAN | `Switch(config-vlan)#` | `vlan 10` | Réglages d'un VLAN |
| Routage | `Switch(config-router)#` | `router ospf 1` | Protocole de routage |

```text
Switch> enable
Switch# configure terminal
Switch(config)# interface GigabitEthernet1/0/1
Switch(config-if)# description Poste accueil
Switch(config-if)# exit
Switch(config)# end
Switch#
```

| Commande | Effet |
| --- | --- |
| `exit` | Remonter d'un niveau |
| `end` ou `Ctrl+Z` | Revenir directement au mode privilégié |
| `do show …` | Lancer une commande `show` sans quitter le mode configuration |
| `no …` | **Annuler** une commande (`no shutdown`, `no ip address`) |
| `default interface Gi1/0/1` | Remettre un port à sa configuration d'usine |

> ⚠️ **Attention :** sur Cisco, chaque commande de configuration est **appliquée immédiatement** à la configuration en cours. Une erreur sur l'interface par laquelle on est connecté coupe la session. Voir l'astuce `reload in` dans [Configuration de base](./bases).

### ⌨️ L'aide et les raccourcis

| Saisie | Effet |
| --- | --- |
| `?` | Commandes disponibles dans le mode courant |
| `show ?` | Suites possibles d'une commande |
| `sh ip int br` | Les commandes s'**abrègent**, tant qu'il n'y a pas d'ambiguïté |
| `Tab` | Compléter le mot |
| `Ctrl+A` / `Ctrl+E` | Début / fin de ligne |
| `↑` ou `Ctrl+P` | Commande précédente |
| `Ctrl+Shift+6` | Interrompre un `ping` ou un `traceroute` |

### 🔎 Filtrer l'affichage

Les commandes `show` acceptent un **filtre** après une barre verticale :

```text
Switch# show running-config | include hostname
Switch# show running-config | section interface GigabitEthernet1/0/1
Switch# show running-config | begin line vty
Switch# show ip interface brief | exclude unassigned
Switch# terminal length 0          (afficher sans pagination, pour copier la sortie)
```

### 🏷️ Le nom des interfaces

| Nom | Abréviation | Débit |
| --- | --- | --- |
| `FastEthernet0/1` | `Fa0/1` | 100 Mbit/s |
| `GigabitEthernet1/0/1` | `Gi1/0/1` | 1 Gbit/s |
| `TenGigabitEthernet1/1/1` | `Te1/1/1` | 10 Gbit/s |
| `Vlan10` | — | Interface virtuelle d'un VLAN (SVI) |
| `Port-channel1` | `Po1` | Agrégat de liens |
| `Loopback0` | `Lo0` | Interface logique, toujours active |

La numérotation `1/0/1` se lit **membre de pile / module / port**.

## <RdIcon name="network" /> Le labo du cours

Tous les exemples du cours (et du cours [Juniper](/environnement/juniper/intro)) utilisent le même réseau :

```text
                       Internet
                          │ 203.0.113.1
                          │
                 Gi0/0/0  │ 203.0.113.2/30
                    ┌─────┴─────┐  Gi0/0/2  10.0.12.0/30   ┌──────┐
                    │    R1     ├──────────────────────────┤  R2  ├── site distant 10.20.0.0/16
                    └─────┬─────┘                          └──────┘
                 Gi0/0/1  │ 192.168.1.0/30 (lien routé, voir Routage)
                    ┌─────┴─────┐
                    │    SW1    │  commutateur de cœur (niveau 3)
                    └──┬─────┬──┘
           Gi1/0/47-48 │     │  trunk
               (LACP)  │     │
                    ┌──┴──┐ ┌┴────┐
                    │ SW2 │ │ SW3 │  commutateurs d'accès
                    └─────┘ └─────┘
```

| VLAN | Nom | Réseau | Passerelle |
| --- | --- | --- | --- |
| 10 | UTILISATEURS | 192.168.10.0/24 | 192.168.10.254 |
| 20 | VOIX | 192.168.20.0/24 | 192.168.20.254 |
| 99 | GESTION | 192.168.99.0/24 | 192.168.99.254 |
| 999 | NATIF | — | VLAN natif inutilisé |

Serveurs du VLAN de gestion : **192.168.99.10** (NTP, TFTP, DHCP), **192.168.99.20** (syslog, supervision), **192.168.99.30** (RADIUS).

## <RdIcon name="map" /> Le parcours

| Page | Contenu |
| --- | --- |
| [Configuration de base](./bases) | Nom, mots de passe, bannière, heure, enregistrer et sauvegarder la configuration |
| [Commutation](./commutation) | VLAN, ports d'accès et trunks, Spanning Tree, EtherChannel, recopie de port, sécurité des ports |
| [Routage](./routage) | Interfaces, routes statiques, routage inter-VLAN, OSPF, HSRP |
| [Services réseau](./services) | DHCP, NAT/PAT, ACL, journalisation, SNMP, LLDP |
| [Sécurisation](./securite) | SSH, comptes, AAA (RADIUS, TACACS+), services à désactiver |
| [Dépannage et maintenance](./depannage) | Commandes de diagnostic, mise à jour d'IOS, récupération de mot de passe |

> 💡 Les certifications **CCNA** puis **CCNP Enterprise** valident ces compétences.

## <RdIcon name="clipboard-check" /> À retenir

- Première configuration par le **port console** (9600 bauds, 8N1), ensuite en **SSH**.
- Modes : **utilisateur** `>`, **privilégié** `#` (`enable`), **configuration** `(config)#` (`configure terminal`).
- Les commandes s'appliquent **immédiatement** ; `no` annule ; `do` lance un `show` depuis la configuration.
- `?`, `Tab` et les abréviations ; filtres `| include`, `| section`, `| begin`.
