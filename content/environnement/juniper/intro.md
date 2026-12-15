---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-juniper" /> Juniper : prise en main
<ais />

## <RdIcon name="compass" /> L'environnement Juniper

**Juniper Networks** est un constructeur d'équipements réseau, historiquement très présent chez les **opérateurs**, et de plus en plus en entreprise. Il a été racheté par **HPE** en 2025.

| Gamme | Équipements |
| --- | --- |
| **EX** | Commutateurs d'entreprise (EX2300, EX3400, EX4400) |
| **SRX** | Pare-feu et routeurs de site (SRX300, SRX1500, vSRX virtuel) |
| **MX** | Routeurs d'opérateurs et de cœur de réseau |
| **QFX** | Commutateurs de centre de données |
| **Mist** | Wi-Fi et gestion des équipements depuis le cloud |

Tous fonctionnent avec le même système : **Junos OS** (sur une base FreeBSD), ou sa variante **Junos OS Evolved** (sur une base Linux), avec la **même** ligne de commande. C'est un atout majeur de Juniper : un seul système, une seule syntaxe, du petit commutateur au routeur d'opérateur.

Ce cours suit **le même plan** que le cours [Cisco](/environnement/cisco/intro), avec le même labo, pour comparer les deux constructeurs à chaque étape.

> 📖 ***Bon à savoir*** 
>
> Pour s'entraîner sans matériel : Juniper fournit gratuitement des images virtuelles (**vJunos-switch**, **vJunos-router**, **vSRX**), utilisables dans **EVE-NG**, **GNS3** ou **Containerlab**. Le site **Juniper vLabs** propose aussi des labos en ligne.

## <RdIcon name="cable" /> Se connecter à l'équipement

### 🔌 Le port console

Comme chez Cisco, la première configuration se fait par le **port console** (RJ45 ou USB), avec les mêmes paramètres : **9600** bauds, 8 bits, sans parité, 1 bit d'arrêt, sans contrôle de flux.

```bash
screen /dev/ttyUSB0 9600
```

### 🚀 Le premier démarrage

Un équipement neuf démarre avec la configuration **d'usine**. On se connecte avec le compte **`root`**, **sans mot de passe**. On arrive alors dans le **shell** du système (invite `%`), et pas encore dans la CLI de Junos :

```text
login: root

root@:RE:0% cli
root>
```

La commande **`cli`** lance l'interface de Junos. Un utilisateur autre que root arrive directement dans la CLI.

> ⚠️ **Attention :** Junos **refuse** toute validation de configuration tant que le mot de passe de root n'est pas défini (voir [Configuration de base](./bases)).

Sur les commutateurs EX récents, le mode **ZTP** (*Zero Touch Provisioning*) est actif par défaut : l'équipement cherche à récupérer une configuration par DHCP. On le désactive pour une configuration manuelle : `delete chassis auto-image-upgrade`.

## <RdIcon name="terminal" /> La ligne de commande

### 🪜 Deux modes

La CLI de Junos n'a que **deux** modes :

| Mode | Invite | Usage | Équivalent Cisco |
| --- | --- | --- | --- |
| **Opérationnel** | `admin@SW1>` | Consulter l'état (`show`), tester (`ping`), redémarrer | Mode privilégié `#` |
| **Configuration** | `admin@SW1#` | Modifier la configuration | `configure terminal` |

```text
admin@SW1> configure
Entering configuration mode

[edit]
admin@SW1# set system host-name SW1

[edit]
admin@SW1# commit and-quit
admin@SW1>
```

La ligne `[edit]` indique **où** l'on se trouve dans la hiérarchie de la configuration.

### 🌳 La configuration est un arbre

La configuration de Junos est une **hiérarchie**, comme une arborescence de dossiers :

```text
system {
    host-name SW1;
    services {
        ssh;
    }
}
interfaces {
    ge-0/0/1 {
        description "Poste accueil";
        unit 0 {
            family ethernet-switching {
                vlan {
                    members UTILISATEURS;
                }
            }
        }
    }
}
```

On peut la modifier de deux façons :

```text
[edit]
admin@SW1# set interfaces ge-0/0/1 description "Poste accueil"
```

ou en se **déplaçant** dans l'arbre :

```text
[edit]
admin@SW1# edit interfaces ge-0/0/1

[edit interfaces ge-0/0/1]
admin@SW1# set description "Poste accueil"

[edit interfaces ge-0/0/1]
admin@SW1# top
```

| Commande | Effet |
| --- | --- |
| `set …` | Ajouter ou modifier un élément |
| `delete …` | Supprimer un élément (équivalent de `no` chez Cisco) |
| `edit …` | Descendre dans la hiérarchie |
| `up` / `top` | Remonter d'un niveau / revenir à la racine |
| `show` | Afficher la configuration **à partir du niveau courant** |
| `run …` | Lancer une commande opérationnelle depuis la configuration (équivalent de `do` chez Cisco) |
| `rename`, `copy`, `insert` | Renommer, dupliquer, réordonner des éléments |

### ✅ La configuration candidate et `commit`

C'est la **grande différence** avec Cisco. Les modifications ne s'appliquent **pas** immédiatement : elles s'accumulent dans une **configuration candidate**. Elles ne deviennent actives qu'au **`commit`**, en une seule fois, après vérification.

```text
                     set / delete                    commit
  configuration ───────────────────► candidate ─────────────────► active
     active                                    (vérification de
                                                la syntaxe et de
                                                la cohérence)
```

| Commande | Effet |
| --- | --- |
| <code>show &#124; compare</code> | Voir les différences entre la candidate et l'active |
| `commit check` | Vérifier sans appliquer |
| `commit` | Appliquer |
| `commit confirmed 5` | Appliquer, et **annuler automatiquement** dans 5 minutes sans nouveau `commit` |
| `commit comment "ticket 1234"` | Appliquer avec un commentaire |
| `commit and-quit` | Appliquer et revenir au mode opérationnel |
| `rollback 0` | **Abandonner** les modifications non validées |
| `rollback 1` puis `commit` | **Revenir** à la configuration précédente |

Junos conserve les **50 dernières** configurations validées : `show system commit` liste qui a validé quoi et quand.

> 💡 **`commit confirmed`** est le réflexe de toute modification à distance : si la modification coupe l'accès, Junos revient de lui-même à la configuration précédente. C'est l'équivalent, en plus propre, du `reload in` de Cisco.

Plusieurs administrateurs peuvent configurer en même temps. Pour travailler sur une copie privée, ou bloquer les autres : `configure private` ou `configure exclusive`.

### ⌨️ Aide, raccourcis et filtres

| Saisie | Effet |
| --- | --- |
| `?` | Commandes et options possibles |
| `Espace` ou `Tab` | Compléter le mot |
| `Ctrl+A` / `Ctrl+E` | Début / fin de ligne |
| `Ctrl+W` | Effacer le mot précédent |
| `Ctrl+C` | Interrompre une commande (`ping`, `monitor`) |
| `help topic` / `help reference` | Documentation intégrée |

```text
admin@SW1> show configuration | display set           (configuration en commandes "set", facile à copier)
admin@SW1> show interfaces terse | match ge-0/0
admin@SW1> show log messages | last 50
admin@SW1> show route | count
admin@SW1> show configuration | no-more               (sans pagination)
admin@SW1> show interfaces ge-0/0/1 extensive | save /var/tmp/ge-0-0-1.txt
```

### 🏷️ Le nom des interfaces

Junos nomme les interfaces selon le schéma **type-fpc/pic/port** :

| Nom | Signification |
| --- | --- |
| `ge-0/0/1` | Port **1 Gbit/s** n° 1, module (PIC) 0, membre (FPC) 0 |
| `xe-0/2/0` | Port **10 Gbit/s** |
| `et-0/0/48` | Port **40 ou 100 Gbit/s** |
| `ae0` | Agrégat de liens (*aggregated Ethernet*) |
| `irb` | Interfaces de **niveau 3 des VLAN** (équivalent des SVI `Vlan10` de Cisco) |
| `lo0` | Interface de bouclage |
| `me0`, `fxp0`, `em0` | Port de **gestion** hors bande, selon le modèle |
| `vme` | Interface de gestion d'un **Virtual Chassis** (pile de commutateurs) |

Chaque interface physique contient des **unités logiques** (`unit 0`, `unit 10`) qui portent la configuration de niveau 2 ou 3 : `ge-0/0/1.0`, `irb.10`. C'est l'équivalent des sous-interfaces Cisco, mais **systématique** : même une interface simple a son `unit 0`.

## <RdIcon name="network" /> Le labo du cours

Le labo est **identique** à celui du cours [Cisco](/environnement/cisco/intro) : seuls les noms d'interfaces changent.

```text
                       Internet
                          │ 203.0.113.1
                          │
                 ge-0/0/0 │ 203.0.113.2/30
                    ┌─────┴─────┐  ge-0/0/2  10.0.12.0/30  ┌──────┐
                    │ R1 (SRX)  ├─────────────────────────┤  R2  ├── site distant 10.20.0.0/16
                    └─────┬─────┘                         └──────┘
                 ge-0/0/1 │ 192.168.1.0/30 (lien routé)
                    ┌─────┴─────┐
                    │ SW1 (EX)  │  commutateur de cœur (niveau 3)
                    └──┬─────┬──┘
     ge-0/0/46-47 (ae0)│     │  trunk
                    ┌──┴──┐ ┌┴────┐
                    │ SW2 │ │ SW3 │  commutateurs d'accès (EX)
                    └─────┘ └─────┘
```

| VLAN | Nom | Réseau | Passerelle |
| --- | --- | --- | --- |
| 10 | UTILISATEURS | 192.168.10.0/24 | 192.168.10.254 |
| 20 | VOIX | 192.168.20.0/24 | 192.168.20.254 |
| 99 | GESTION | 192.168.99.0/24 | 192.168.99.254 |
| 999 | NATIF | — | VLAN natif inutilisé |

Serveurs du VLAN de gestion : **192.168.99.10** (NTP, DHCP), **192.168.99.20** (syslog, supervision), **192.168.99.30** (RADIUS).

## <RdIcon name="map" /> Le parcours

| Page | Contenu | Équivalent Cisco |
| --- | --- | --- |
| [Configuration de base](./bases) | Nom, comptes, bannière, heure, `commit`, `rollback`, sauvegarde | [Configuration de base](/environnement/cisco/bases) |
| [Commutation](./commutation) | VLAN, accès et trunks, RSTP, agrégats LACP, recopie de port, limitation MAC | [Commutation](/environnement/cisco/commutation) |
| [Routage](./routage) | Interfaces, routes statiques, inter-VLAN, OSPF, politiques de routage, VRRP | [Routage](/environnement/cisco/routage) |
| [Services réseau](./services) | DHCP, zones et NAT sur SRX, filtres, syslog, SNMP, LLDP | [Services réseau](/environnement/cisco/services) |
| [Sécurisation](./securite) | SSH, classes de connexion, RADIUS/TACACS+, protection du moteur de routage | [Sécurisation](/environnement/cisco/securite) |
| [Dépannage et maintenance](./depannage) | Diagnostic, `monitor`, traceoptions, mise à jour de Junos, récupération du mot de passe root | [Dépannage et maintenance](/environnement/cisco/depannage) |

> 💡 Les certifications **JNCIA-Junos** puis **JNCIS-ENT** (entreprise) ou **JNCIS-SEC** (sécurité, SRX) valident ces compétences.

## <RdIcon name="clipboard-check" /> À retenir

- Un seul système, **Junos**, sur toute la gamme (EX, SRX, MX, QFX).
- Premier accès en **root sans mot de passe**, depuis le shell : `cli`.
- Deux modes : **opérationnel** `>` et **configuration** `#` (`configure`) ; `set`, `delete`, `edit`, `run`.
- Les modifications vont dans une **candidate** : `show | compare`, **`commit`**, **`commit confirmed`**, `rollback`.
- Interfaces `ge-0/0/1` avec des **unités** logiques (`.0`) ; `irb` pour le niveau 3 des VLAN.
