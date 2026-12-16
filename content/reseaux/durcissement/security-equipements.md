---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="settings-2" /> Sécurisation des équipements
<ais />

Ce cours poursuit la [sécurisation des commutateurs](./security-commu). Il porte sur la **protection des ports**, les mécanismes qui garantissent la **disponibilité** du réseau, la **synchronisation horaire** et la **journalisation**.

Les exemples de commandes sont donnés pour Cisco IOS ; les autres constructeurs proposent des fonctions équivalentes sous d'autres noms.

## <RdIcon name="ethernet-port" /> La sécurisation des ports

Les **commutateurs de desserte** sont la porte d'entrée physique du SI : chaque prise réseau d'un bureau ou d'une salle de réunion permet de s'y brancher. Leur protection est essentielle.

### 🔌 Désactiver les ports inutilisés

C'est la première ligne de défense : un port non utilisé est **désactivé** et placé dans un **VLAN de quarantaine** sans accès.

```
Switch(config)# interface range GigabitEthernet0/20 - 24
Switch(config-if-range)# switchport access vlan 999
Switch(config-if-range)# shutdown
```

Les ports actifs doivent être protégés contre les branchements non autorisés. Deux mécanismes existent.

### 🔒 Port Security

**Port Security** limite le **nombre d'adresses MAC** autorisées sur un port, et peut les mémoriser.

```
Switch(config)# interface GigabitEthernet0/5
Switch(config-if)# switchport mode access
Switch(config-if)# switchport port-security
Switch(config-if)# switchport port-security maximum 2
Switch(config-if)# switchport port-security mac-address sticky
Switch(config-if)# switchport port-security violation restrict
```

En cas de violation, le port peut **bloquer** les trames inconnues (`protect`), les bloquer **et alerter** (`restrict`) ou se **désactiver** (`shutdown`).

> ⚠️ **Attention :** une adresse MAC se **falsifie** facilement. Port Security empêche le branchement accidentel d'un équipement, mais n'arrête pas un attaquant qui copie l'adresse MAC d'une imprimante.

### 🪪 802.1X

**802.1X** ajoute un **contrôle d'accès cryptographique** : l'équipement doit **prouver son identité** avant d'accéder au réseau. C'est le mécanisme recommandé par l'ANSSI.

![802.1X : le poste s'authentifie en EAP auprès du commutateur, qui relaie vers le serveur RADIUS](./img/8021x.svg)

Trois rôles interviennent :

- le **supplicant** : le poste qui demande l'accès ;
- l'**authenticator** : le commutateur, qui relaie les échanges sans connaître les secrets ;
- le **serveur d'authentification** : le serveur **RADIUS**, qui prend la décision.

Tous les ports sont **actifs mais bloqués** : seuls les échanges d'authentification **EAP** passent. Si l'authentification réussit, le port s'ouvre et le poste rejoint le **VLAN** associé ; sinon, il reste bloqué ou bascule dans un VLAN de quarantaine.

La méthode d'authentification à privilégier est **EAP-TLS** : chaque poste possède un **certificat** délivré par la [PKI](../crypto/pki) de l'entreprise, bien plus difficile à voler qu'un mot de passe.

```
Switch(config)# aaa new-model
Switch(config)# radius server RADIUS1
Switch(config-radius-server)# address ipv4 10.0.99.10 auth-port 1812 acct-port 1813
Switch(config-radius-server)# key UnSecretRadiusLong
Switch(config)# aaa authentication dot1x default group radius
Switch(config)# dot1x system-auth-control
Switch(config)# interface GigabitEthernet0/5
Switch(config-if)# switchport mode access
Switch(config-if)# authentication port-control auto
Switch(config-if)# dot1x pae authenticator
```

> 💡 Les équipements qui ne gèrent pas 802.1X (anciennes imprimantes, caméras) peuvent être authentifiés par leur adresse MAC auprès du serveur RADIUS (**MAB**, *MAC Authentication Bypass*). C'est moins robuste : on les place alors dans un VLAN dédié et filtré.

## <RdIcon name="shield-check" /> Les protections de la couche 2

### 📡 DHCP Snooping et IP Source Guard

Le protocole **DHCP** attribue automatiquement les adresses IP. Il n'authentifie pas les serveurs : n'importe quel poste peut se faire passer pour un **serveur DHCP** et distribuer une fausse passerelle ou un faux DNS, pour intercepter le trafic des victimes.

![DHCP snooping : seule l'offre du serveur légitime, reçue sur un port de confiance, est relayée ; la fausse offre de l'attaquant est bloquée](./img/dhcp-snooping.svg)

Le **DHCP Snooping** :

- définit des **ports de confiance** : seuls ces ports peuvent recevoir des réponses DHCP (les liens vers le serveur légitime et les autres commutateurs) ;
- construit une **table de liaison** qui associe adresse MAC, adresse IP, VLAN et port pour chaque bail attribué ;
- **limite le nombre de requêtes** DHCP par port, contre l'épuisement des adresses (*DHCP starvation*).

**IP Source Guard** s'appuie sur cette table : un poste qui utilise une adresse IP qui ne lui a pas été attribuée (*IP spoofing*) voit son trafic rejeté. L'activation conjointe des deux fonctions est recommandée.

```
Switch(config)# ip dhcp snooping
Switch(config)# ip dhcp snooping vlan 10,20
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# ip dhcp snooping trust
Switch(config)# interface range GigabitEthernet0/2 - 24
Switch(config-if-range)# ip dhcp snooping limit rate 15
Switch(config-if-range)# ip verify source
```

### 🕵️ L'inspection ARP

Le protocole **ARP** associe une adresse IP à une adresse MAC. Il n'a aucune authentification : un attaquant peut envoyer de fausses réponses ARP pour se faire passer pour la passerelle (*ARP spoofing*) et intercepter le trafic.

L'**inspection ARP dynamique** *(DAI)* compare chaque trame ARP (adresses MAC et IP source et destination) avec la **table du DHCP Snooping**, et rejette les trames incohérentes.

```
Switch(config)# ip arp inspection vlan 10,20
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# ip arp inspection trust
```

### 🌳 Spanning Tree

Une topologie **redondante** (plusieurs liens entre commutateurs) améliore la disponibilité, mais crée des **boucles** : une trame de diffusion tournerait indéfiniment et saturerait le réseau en quelques secondes.

![Tempête de diffusion : une trame de broadcast tourne sans fin entre deux commutateurs reliés par deux liens](./img/boucle-broadcast.svg)

Le protocole **Spanning Tree** *(STP)* casse ces boucles. Les commutateurs élisent un **commutateur racine** *(root bridge)* en échangeant des trames **BPDU**, puis calculent une topologie sans boucle en **bloquant** certains ports. Si un lien tombe, un port bloqué est réactivé.

![Spanning Tree : le commutateur racine est élu et le lien redondant entre SW2 et SW3 est bloqué](./img/stp.svg)

STP n'est pas authentifié. Un attaquant qui émet des BPDU peut :

- **écouter le trafic** : en annonçant une priorité plus forte, il devient racine et une partie du trafic passe par lui ;
- provoquer un **déni de service** : en envoyant des BPDU en continu, il force des recalculs permanents de la topologie.

Les parades :

- **BPDU Guard** : **désactive** un port d'accès qui reçoit une BPDU, puisqu'aucun commutateur ne doit s'y trouver ;
- **PortFast** (ou *edge port*) : active **immédiatement** un port d'accès, sans attendre la convergence STP (jusqu'à 30 secondes). Il est réservé aux ports reliés à des postes, **jamais** aux liens entre commutateurs ;
- **Root Guard** : empêche un port de devenir le chemin vers une nouvelle racine ;
- fixer **explicitement** le commutateur racine, en lui donnant la meilleure priorité.

```
Switch(config)# spanning-tree mode rapid-pvst
Switch(config)# spanning-tree portfast default
Switch(config)# spanning-tree portfast bpduguard default
```

### 🌩️ Storm Control

**Storm Control** protège le commutateur contre les **tempêtes** de trames broadcast, multicast ou unicast inconnues, qu'elles viennent d'une boucle, d'une carte réseau défaillante ou d'une attaque. Quand le trafic dépasse un **seuil** de bande passante, le commutateur **filtre** l'excédent ou **désactive** le port, et envoie une **alerte SNMP**.

```
Switch(config-if)# storm-control broadcast level 1.00
Switch(config-if)# storm-control multicast level 2.00
Switch(config-if)# storm-control action trap
```

Des protections complémentaires existent selon les modèles :

- **Small-Frame Arrival Rate** : limite le débit des trames de **moins de 67 octets**, que Storm Control ne prend pas en compte. Les trames de voix sur IP étant petites, ce réglage doit être **testé** pour ne pas perturber la VoIP ;
- **Protocol Storm Protection** : limite le nombre de paquets **ARP**, **DHCP** et **IGMP** traités par seconde, contre les dénis de service visant le processeur du commutateur ;
- **Port Blocking** : bloque l'envoi de trames multicast ou unicast vers des adresses MAC **inconnues** sur les ports qui n'en ont pas besoin. Il ne s'applique qu'aux trames de niveau 2.

## <RdIcon name="clock" /> La synchronisation horaire et l'horodatage

### ⏲️ NTP

Tous les équipements doivent être à l'heure : sans horloge commune, impossible de **corréler** les journaux de plusieurs équipements lors d'une investigation. Les commutateurs se synchronisent avec un serveur **NTP** interne, idéalement **authentifié**.

Les flux NTP doivent passer par le **réseau d'administration**, et non par les réseaux métier.

```
Switch(config)# ntp server 10.0.99.5
Switch(config)# ntp source Vlan99
```

### 🕰️ L'horodatage des événements

L'horodatage des journaux est souvent **désactivé par défaut**. Il doit être activé et inclure le **fuseau horaire**, indispensable dans les architectures réparties sur plusieurs pays.

```
Switch(config)# clock timezone CET 1 0
Switch(config)# service timestamps log datetime msec localtime show-timezone
```

## <RdIcon name="scroll-text" /> La journalisation

La journalisation permet de **détecter** les anomalies et d'**investiguer** les incidents. Sans journaux, une intrusion passe inaperçue et ne peut pas être reconstituée.

### 🎚️ Les niveaux de gravité

Les événements sont classés selon les **niveaux syslog** :

| **Niveau** | **Nom** | **Exemple** |
| --- | --- | --- |
| 0 | Emergency | Système inutilisable |
| 1 | Alert | Action immédiate requise |
| 2 | Critical | Défaillance matérielle |
| 3 | Error | Erreur sur une interface |
| 4 | Warning | Violation Port Security |
| 5 | Notification | Interface qui monte ou descend |
| 6 | Informational | Connexion d'un administrateur |
| 7 | Debugging | Messages de débogage |

Le niveau choisi filtre les événements **et tous ceux plus graves**. On peut régler un niveau différent pour chaque destination : le stockage local, l'envoi au serveur syslog et l'affichage en console.

### 📭 La centralisation

Les journaux sont envoyés vers un **serveur de collecte** (syslog, puis SIEM). La centralisation facilite l'analyse, permet de corréler les événements, et protège les journaux : un attaquant qui prend la main sur l'équipement ne peut pas effacer la copie distante. Les journaux transitent par le **réseau d'administration**.

```
Switch(config)# logging host 10.0.99.20
Switch(config)# logging trap informational
Switch(config)# logging source-interface Vlan99
```

### 🗂️ La journalisation des commandes de configuration

Les commandes de configuration doivent être **journalisées**, pour savoir **qui** a modifié **quoi** et **quand**.

```
Switch(config)# archive
Switch(config-archive)# log config
Switch(config-archive-log-cfg)# logging enable
Switch(config-archive-log-cfg)# notify syslog
```

### 🗃️ Le stockage local et le cache

- Le **stockage local** conserve une copie des journaux sur l'équipement, utile si le serveur de collecte est injoignable. Sa taille est ajustable selon la mémoire disponible.
- Le **cache** de journalisation garde en mémoire les événements qui n'ont pas pu être envoyés, et les **transmet** une fois la connexion rétablie, pour éviter toute perte.

```
Switch(config)# logging buffered 64000 informational
```

### 🎛️ La console et le terminal

L'affichage des événements **en temps réel** sur la console ou une session SSH permet un suivi immédiat. On **filtre** les événements mineurs pour ne pas noyer l'administrateur et préserver les performances du commutateur.

```
Switch(config)# logging console critical
Switch(config)# logging monitor warnings
```

## <RdIcon name="clipboard-check" /> À retenir

- Les ports inutilisés sont **désactivés** ; les ports actifs sont protégés par **802.1X** (EAP-TLS + RADIUS) de préférence à Port Security.
- **DHCP Snooping**, **IP Source Guard** et l'**inspection ARP** bloquent les faux serveurs DHCP et l'usurpation d'adresses.
- **BPDU Guard** et **PortFast** protègent Spanning Tree sur les ports d'accès ; **Storm Control** limite les tempêtes de trames.
- Tous les équipements sont synchronisés par **NTP** et horodatent leurs journaux **avec le fuseau horaire**.
- Les journaux sont **centralisés** via le réseau d'administration, et les commandes de configuration sont **tracées**.
