---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="radio-tower" /> SNMP et autres fonctions
<ais />

Ce cours complète la sécurisation des commutateurs avec la **supervision SNMP**, l'**agrégation de liens**, la **gestion du parc** et quelques réglages qui réduisent la surface d'attaque et préservent la disponibilité. Les exemples de commandes sont donnés pour Cisco IOS.

## <RdIcon name="activity" /> La supervision SNMP

### 📡 Le principe

**SNMP** *(Simple Network Management Protocol)* permet à un **gestionnaire** (le serveur de supervision) de surveiller des **agents** : commutateurs, routeurs, pare-feu, serveurs, imprimantes. Chaque agent expose ses informations (charge CPU, état des interfaces, trafic, température) dans une base structurée, la **MIB**.

![Supervision SNMP : le gestionnaire interroge les agents en GET, et les agents lui remontent des alertes TRAP ou INFORM](./img/snmp.svg)

SNMP fonctionne selon trois modes :

- **GET** : le gestionnaire **interroge** l'agent pour connaître son état (port UDP **161**) ;
- **TRAP** : l'agent **prévient** le gestionnaire d'un événement (port UDP **162**) ;
- **SET** : le gestionnaire **modifie** la configuration de l'agent.

> ⚠️ **Attention :** SNMP est moins bien sécurisé que SSH ou HTTPS. Le mode **SET** est **déconseillé** : la configuration se fait par SSH. S'il est malgré tout utilisé, chaque modification doit être **journalisée**.

### 🗣️ Trap et Inform

Les notifications envoyées par l'agent existent sous deux formes :

| | **Trap** | **Inform** |
| --- | --- | --- |
| **Sens** | Unidirectionnel | Bidirectionnel |
| **Accusé de réception** | ❌ Aucun : une alerte perdue l'est définitivement | ✅ Le gestionnaire confirme ; sinon l'agent renvoie |
| **Recommandation** | | **À privilégier**, car plus fiable |

### ⏫ Les versions

| **Version** | **Sécurité** | **Recommandation** |
| --- | --- | --- |
| **SNMPv1** | Mot de passe (« communauté ») **en clair** | ❌ À proscrire |
| **SNMPv2c** | Communauté **en clair**, mais plus de fonctions (GETBULK, Inform) | ⚠️ Seulement si l'équipement ne gère pas v3, en **lecture seule** et sur le réseau d'administration |
| **SNMPv3** | **Authentification** des utilisateurs et **chiffrement** des échanges | ✅ **Recommandé** |

> 💡 Les communautés par défaut `public` (lecture) et `private` (écriture) sont les premières testées par un attaquant. Elles doivent être **supprimées** de toute configuration.

### 🔐 Configurer SNMPv3

La configuration SNMP suit les **recommandations cryptographiques** : SHA-256 au minimum pour l'authentification, AES pour le chiffrement (mode `priv`), et des mots de passe robustes. L'accès est restreint au seul serveur de supervision.

```
Switch(config)# ip access-list standard SUPERVISION
Switch(config-std-nacl)# permit host 10.0.99.30
Switch(config)# snmp-server group SUPERV v3 priv access SUPERVISION
Switch(config)# snmp-server user supervision SUPERV v3 auth sha-256 MotDePasseAuthLong priv aes 128 MotDePassePrivLong
Switch(config)# snmp-server host 10.0.99.30 informs version 3 priv supervision
Switch(config)# snmp-server enable traps
```

Les algorithmes proposés (`sha`, `sha-256`, `aes 128`, `aes 256`) dépendent de la version d'IOS : on choisit les plus robustes disponibles.

## <RdIcon name="cable" /> L'agrégation de liens

L'**agrégation de liens** regroupe plusieurs liens physiques entre deux équipements en **un seul lien logique** (Port-channel, EtherChannel ou *bond* selon les constructeurs). Le protocole standard qui négocie cette agrégation est **LACP** *(Link Aggregation Control Protocol, IEEE 802.1AX)*.

![Agrégation LACP : SW1 est relié à SW2 par Po1 (deux liens) et à SW3 par Po2 (quatre liens)](./img/lacp.svg)

Elle apporte deux bénéfices :

- **la répartition du trafic** : les flux sont distribués sur tous les liens, et les débits s'additionnent ;
- **la redondance** : si un lien tombe, le trafic continue sur les autres, sans recalcul Spanning Tree.

Dans l'exemple, le commutateur SW1 utilise deux agrégats :

- **Po1** : interfaces Gi0/8 et Gi0/16, vers SW2 ;
- **Po2** : interfaces Gi0/3, Gi0/4, Gi0/13 et Gi0/17, vers SW3.

```
SW1(config)# interface range GigabitEthernet0/8 , GigabitEthernet0/16
SW1(config-if-range)# channel-group 1 mode active
SW1(config)# interface range GigabitEthernet0/3 - 4 , GigabitEthernet0/13 , GigabitEthernet0/17
SW1(config-if-range)# channel-group 2 mode active
```

Le mode `active` envoie des messages LACP pour négocier l'agrégat ; l'autre extrémité doit être en `active` ou `passive`. On vérifie avec `show etherchannel summary`.

> 💡 Un flux donné emprunte toujours le **même lien** (choisi selon les adresses source et destination) : une seule connexion ne dépasse pas le débit d'un lien physique. C'est l'ensemble des flux qui profite de l'agrégat.

## <RdIcon name="wrench" /> La gestion du parc

### 🛠️ MCO et MCS

- Le **maintien en condition opérationnelle** *(MCO)* garantit que les équipements continuent de rendre le **service attendu** : remplacement du matériel défaillant, contrats de support, pièces de rechange.
- Le **maintien en condition de sécurité** *(MCS)* garantit qu'ils restent **protégés** face à l'évolution des menaces : veille sur les vulnérabilités, correctifs, revue des configurations.

### 🖥️ Un parc homogène

Un parc de commutateurs **homogène**, en modèles matériels comme en versions logicielles :

- **simplifie** l'administration et la documentation ;
- **réduit les erreurs** de configuration ;
- **facilite** le MCO et le MCS : une seule veille, un seul processus de mise à jour.

### ✅ Les mises à jour

Les mises à jour corrigent les **failles de sécurité**, mais provoquent une **indisponibilité** temporaire (redémarrage). Elles doivent être :

- **suivies** grâce à la veille sur les bulletins de l'éditeur et du CERT-FR ;
- **testées** sur un équipement de maquette avant leur déploiement ;
- **planifiées** à des horaires adaptés, avec un plan de retour arrière.

> ⚠️ **Attention :** un équipement dont le constructeur a arrêté le support (*End of Life*) ne reçoit plus de correctifs. Il doit être **remplacé**.

### 🔁 La gestion du changement

La configuration des commutateurs doit **suivre les évolutions du SI** : départ d'un service, déménagement de bureaux, nouveaux VLAN. Les ports qui ne servent plus sont **désactivés** sans attendre, et chaque modification est **tracée** et validée.

### 🏢 La centralisation

Une **équipe unique** administre l'ensemble des commutateurs, avec des outils centralisés (gestion de configuration, supervision). Les configurations restent **cohérentes** et les écarts sont détectés plus facilement.

### 💾 La sauvegarde et la restauration des configurations

Des **sauvegardes régulières** permettent de remettre rapidement en service un commutateur après une panne matérielle ou une erreur de configuration.

![Sauvegarde des configurations : les équipements envoient leur configuration chiffrée à un serveur de sauvegarde répliqué, et peuvent la restaurer](./img/sauvegarde-configs.svg)

- Les sauvegardes passent par le **réseau d'administration**, avec un protocole **chiffré** (SCP, SFTP) plutôt que TFTP ou FTP.
- Elles sont **automatiques** (après chaque enregistrement et périodiquement) et **conservées** sur plusieurs versions.
- Les procédures de **restauration** sont **testées régulièrement** : une sauvegarde jamais restaurée n'est pas une sauvegarde fiable.

```
Switch(config)# ip scp server enable
Switch(config)# archive
Switch(config-archive)# path scp://sauvegarde@10.0.99.40/configs/$h-$t
Switch(config-archive)# write-memory
Switch(config-archive)# time-period 1440
```

La restauration d'une configuration archivée peut se faire avec `configure replace`.

> ⚠️ **Attention :** les fichiers de configuration contiennent des **secrets** (clés RADIUS, communautés, empreintes de mots de passe). Le serveur de sauvegarde doit être protégé comme un équipement sensible.

## <RdIcon name="sliders-horizontal" /> Les autres fonctionnalités

### 👍 Fonctionnalités à activer

**Le chiffrement des mots de passe dans la configuration.** Sans lui, certains secrets apparaissent **en clair** dans la configuration affichée ou sauvegardée.

```
Switch(config)# service password-encryption
```

Sur Cisco, ce service masque les secrets qui n'ont pas d'autre protection (clés RADIUS et TACACS+, mots de passe des lignes), mais avec un algorithme **réversible** (type 7) : il ne protège que des regards indiscrets. Les comptes locaux doivent utiliser l'attribut `secret` avec un **hachage robuste** :

```
Switch(config)# username admin algorithm-type scrypt secret MotDePasseRobuste
```

### 👎 Fonctionnalités à désactiver

Chaque service inutile élargit la **surface d'attaque**. On désactive notamment :

| **Service** | **Pourquoi** | **Commande** |
| --- | --- | --- |
| **Résolution DNS** | Inutile au fonctionnement du commutateur ; une commande mal tapée déclenche une requête DNS | `no ip domain-lookup` |
| **CDP** | Protocole Cisco de découverte qui diffuse **en clair** le modèle, la version et les adresses de l'équipement | `no cdp run` (ou `no cdp enable` par interface) |
| **Serveur DHCP** | Ce n'est pas le rôle d'un commutateur | `no service dhcp` |

> 💡 **LLDP**, l'équivalent standard de CDP, pose le même problème : on le désactive, ou on le limite aux ports qui en ont besoin (téléphones IP).

### 🙋 La gestion de la disponibilité

**Le processeur.** Une utilisation anormale du CPU peut signaler une attaque par déni de service ou une boucle. On la **supervise** par SNMP, avec une alerte au-delà d'un seuil, et on réserve du temps processeur aux tâches critiques.

```
Switch(config)# process cpu threshold type total rising 80 interval 5
Switch(config)# snmp-server enable traps cpu threshold
```

**La mémoire.** On surveille la mémoire disponible, et on **réserve** un espace pour que les journaux **syslog** puissent toujours être écrits, même en cas de saturation.

**Les connexions TCP.** Les services d'administration n'écoutent que sur l'**interface d'administration**, et des **délais d'expiration** courts limitent l'effet d'une attaque **SYN Flood**.

> 📖 ***SYN Flood***
>
> Attaque par déni de service qui envoie un grand nombre de demandes de connexion TCP (paquets SYN) sans jamais les terminer. L'équipement garde chaque connexion à moitié ouverte en mémoire, jusqu'à saturation.

```
Switch(config)# ip tcp synwait-time 10
Switch(config)# service tcp-keepalives-in
```

### 0️⃣ L'interface Null0

**Null0** est une interface **virtuelle**, toujours présente, qui ne peut ni recevoir ni transmettre de trafic : tout ce qui lui est envoyé est **détruit**. Elle sert de destination au trafic à rejeter, par exemple pour bloquer un réseau malveillant par une simple route, sans ACL.

```
Switch(config)# ip route 203.0.113.0 255.255.255.0 Null0
Switch(config)# interface Null0
Switch(config-if)# no ip unreachables
```

Par défaut, Null0 renvoie un message **ICMP de type 3** (destination inaccessible) pour chaque paquet détruit. On désactive ces messages (`no ip unreachables`) pour économiser les ressources et ne rien révéler à l'émetteur.

## <RdIcon name="clipboard-check" /> À retenir

- **SNMPv3** (authentification et chiffrement) est recommandé ; le mode **SET** est déconseillé et les **Inform** sont préférés aux Trap.
- **LACP** agrège plusieurs liens en un lien logique : répartition du trafic et redondance.
- Le **MCO** garantit le service, le **MCS** la sécurité ; un parc **homogène**, **à jour** et **centralisé** facilite les deux.
- Les configurations sont **sauvegardées** automatiquement par un protocole chiffré, et la **restauration** est testée.
- On chiffre les secrets de la configuration, on désactive **DNS**, **CDP** et **DHCP**, et on surveille **CPU**, **mémoire** et **connexions TCP**.
- **Null0** détruit le trafic qu'on lui route ; on y désactive les messages ICMP de type 3.
