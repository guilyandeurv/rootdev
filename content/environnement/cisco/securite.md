---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="shield-check" /> Sécurisation
<ais />

> 📖 ***Rappel*** 
>
> Les principes du durcissement des équipements réseau (journalisation, comptes, cloisonnement, VLAN, PVLAN) sont présentés dans [Sécurisation des commutateurs](/reseaux/durcissement/security-commu). Cette page en donne la mise en œuvre sur Cisco IOS.

## <RdIcon name="key-round" /> L'administration en SSH

### 🔑 Activer SSH

```text
SW1(config)# hostname SW1
SW1(config)# ip domain-name rootdev.lan
SW1(config)# crypto key generate rsa general-keys modulus 3072
SW1(config)# ip ssh version 2
SW1(config)# ip ssh time-out 60
SW1(config)# ip ssh authentication-retries 3
SW1(config)# ip ssh source-interface Vlan99
SW1(config)# line vty 0 15
SW1(config-line)# transport input ssh
SW1(config-line)# login local
SW1(config-line)# exit
SW1# show ip ssh
SW1# show ssh
```

- Les clés RSA ont besoin d'un **nom d'hôte** et d'un **domaine** ; 2048 bits au minimum.
- **`ip ssh version 2`** : la version 1 est cassée.
- `ip ssh source-interface` : SSH ne répond que sur l'adresse de gestion.

### 🚧 Limiter l'origine des connexions

Seules les machines du **réseau d'administration** doivent pouvoir se connecter :

```text
SW1(config)# ip access-list standard ADMIN-SSH
SW1(config-std-nacl)# permit 192.168.99.0 0.0.0.255
SW1(config-std-nacl)# deny any log
SW1(config-std-nacl)# exit
SW1(config)# line vty 0 15
SW1(config-line)# access-class ADMIN-SSH in
```

### 🧱 Contre la force brute

```text
SW1(config)# login block-for 120 attempts 3 within 60
SW1(config)# login quiet-mode access-class ADMIN-SSH
SW1(config)# login on-failure log
SW1(config)# login on-success log
```

Après **3 échecs en 60 secondes**, toute connexion est refusée pendant **120 secondes**, sauf depuis les adresses de l'ACL `ADMIN-SSH`. Les connexions réussies et échouées sont journalisées.

## <RdIcon name="users" /> Comptes et niveaux de privilège

IOS définit **16 niveaux de privilège** : **1** (utilisateur, commandes `show` de base) et **15** (administrateur complet) sont les plus utilisés. On peut créer des niveaux intermédiaires, par exemple pour un opérateur qui consulte l'état sans rien modifier :

```text
SW1(config)# privilege exec level 5 show running-config
SW1(config)# privilege exec level 5 show logging
SW1(config)# username operateur privilege 5 algorithm-type scrypt secret MotDePasseOperateur!26
```

> 💡 Un compte local **de secours** reste nécessaire même avec un annuaire central : il sert si le serveur RADIUS ou TACACS+ est injoignable. On garde son mot de passe dans un coffre-fort, et on le change après chaque utilisation.

## <RdIcon name="id-card" /> AAA : l'authentification centralisée

Avec des dizaines d'équipements, gérer des comptes locaux sur chacun devient impossible (départ d'un administrateur, changement de mot de passe). **AAA** (*Authentication, Authorization, Accounting*) délègue ces fonctions à un **serveur central** :

| Protocole | Particularités |
| --- | --- |
| **RADIUS** | Standard, chiffre seulement le mot de passe, utilisé aussi pour le Wi-Fi et 802.1X (Microsoft NPS, FreeRADIUS, Cisco ISE) |
| **TACACS+** | D'origine Cisco, chiffre **tout** l'échange, autorise **commande par commande** et journalise chaque commande : le choix privilégié pour l'administration des équipements (Cisco ISE, tac_plus) |

### ⚙️ Avec RADIUS

```text
SW1(config)# aaa new-model
SW1(config)# radius server RADIUS-1
SW1(config-radius-server)# address ipv4 192.168.99.30 auth-port 1812 acct-port 1813
SW1(config-radius-server)# key CleRadiusPartagee!26
SW1(config-radius-server)# exit
SW1(config)# aaa group server radius ADMIN-RADIUS
SW1(config-sg-radius)# server name RADIUS-1
SW1(config-sg-radius)# ip radius source-interface Vlan99
SW1(config-sg-radius)# exit
SW1(config)# aaa authentication login default group ADMIN-RADIUS local
SW1(config)# aaa authorization exec default group ADMIN-RADIUS local if-authenticated
SW1(config)# aaa accounting exec default start-stop group ADMIN-RADIUS
SW1(config)# aaa authentication login CONSOLE local
SW1(config)# line console 0
SW1(config-line)# login authentication CONSOLE
```

- **`group ADMIN-RADIUS local`** : interroger RADIUS d'abord, puis les comptes **locaux** seulement si le serveur ne **répond pas** (pas si le mot de passe est faux).
- La **console** reste en authentification locale : l'accès de dernier recours.

> ⚠️ **Attention :** `aaa new-model` change immédiatement la méthode d'authentification de toutes les lignes. On garde une session ouverte, on vérifie qu'un compte local existe, et on teste une nouvelle connexion **avant** de fermer la première.

### ⚙️ Avec TACACS+

```text
SW1(config)# tacacs server TACACS-1
SW1(config-server-tacacs)# address ipv4 192.168.99.30
SW1(config-server-tacacs)# key CleTacacsPartagee!26
SW1(config-server-tacacs)# exit
SW1(config)# aaa group server tacacs+ ADMIN-TACACS
SW1(config-sg-tacacs+)# server name TACACS-1
SW1(config-sg-tacacs+)# exit
SW1(config)# aaa authentication login default group ADMIN-TACACS local
SW1(config)# aaa authorization exec default group ADMIN-TACACS local
SW1(config)# aaa authorization commands 15 default group ADMIN-TACACS local
SW1(config)# aaa accounting commands 15 default start-stop group ADMIN-TACACS
SW1# test aaa group ADMIN-TACACS admin MotDePasse legacy
```

`aaa accounting commands 15` envoie **chaque commande** tapée au serveur : on sait qui a fait quoi, et quand.

## <RdIcon name="power-off" /> Désactiver le superflu

Chaque service actif est une surface d'attaque. Selon la version d'IOS, certains sont déjà désactivés par défaut :

```text
SW1(config)# no ip http server
SW1(config)# no ip http secure-server        (si l'interface web n'est pas utilisée)
SW1(config)# no service pad
SW1(config)# no ip source-route
SW1(config)# no ip bootp server
SW1(config)# service tcp-keepalives-in
SW1(config)# service tcp-keepalives-out
SW1(config)# no vstack                       (Smart Install, faille connue sur les commutateurs)
SW1(config)# interface range GigabitEthernet1/0/1 - 24
SW1(config-if-range)# no cdp enable
SW1(config-if-range)# no lldp transmit
SW1(config-if-range)# exit
SW1(config)# interface vlan 10
SW1(config-if)# no ip proxy-arp
SW1(config-if)# no ip redirects
SW1(config-if)# no ip unreachables
```

| Commande | Pourquoi |
| --- | --- |
| `no ip http server` | L'interface web HTTP transmet les mots de passe en clair |
| `no vstack` | **Smart Install** a permis de prendre le contrôle de nombreux commutateurs exposés |
| `no ip source-route` | Interdire à l'émetteur de choisir le chemin de ses paquets |
| `no ip proxy-arp` | L'équipement ne répond plus aux requêtes ARP à la place d'autres hôtes |
| `service tcp-keepalives-in` | Fermer les sessions d'administration orphelines |
| `no cdp enable` sur les ports d'accès | Ne pas renseigner un attaquant sur le modèle et la version |

Les ports **inutilisés** sont désactivés et placés dans un VLAN poubelle :

```text
SW2(config)# interface range GigabitEthernet1/0/40 - 44
SW2(config-if-range)# description Inutilisé
SW2(config-if-range)# switchport mode access
SW2(config-if-range)# switchport access vlan 998
SW2(config-if-range)# shutdown
```

## <RdIcon name="shield" /> Protéger la couche 2

### 📬 DHCP Snooping

Un serveur DHCP **pirate** (malveillant ou une box branchée par erreur) distribue de fausses passerelles. **DHCP Snooping** n'accepte les réponses DHCP que sur les ports **de confiance** (vers le vrai serveur ou la passerelle), et construit une table des baux (MAC, IP, port).

```text
SW2(config)# ip dhcp snooping
SW2(config)# ip dhcp snooping vlan 10,20
SW2(config)# no ip dhcp snooping information option
SW2(config)# interface Port-channel1
SW2(config-if)# ip dhcp snooping trust
SW2(config-if)# exit
SW2(config)# interface range GigabitEthernet1/0/1 - 24
SW2(config-if-range)# ip dhcp snooping limit rate 15
SW2# show ip dhcp snooping binding
```

### 🕵️ Dynamic ARP Inspection

**DAI** s'appuie sur la table de DHCP Snooping pour rejeter les réponses **ARP falsifiées** (*ARP spoofing*, attaque de l'homme du milieu).

```text
SW2(config)# ip arp inspection vlan 10,20
SW2(config)# interface Port-channel1
SW2(config-if)# ip arp inspection trust
SW2# show ip arp inspection statistics
```

**IP Source Guard** (`ip verify source` sur les ports d'accès) bloque de même l'usurpation d'**adresse IP**.

### 🎫 802.1X

**802.1X** n'ouvre un port qu'après **authentification** du poste (certificat ou identifiants), auprès d'un serveur RADIUS. Le serveur peut aussi choisir le VLAN du poste. C'est la base du **contrôle d'accès au réseau** (NAC).

```text
SW2(config)# aaa authentication dot1x default group ADMIN-RADIUS
SW2(config)# dot1x system-auth-control
SW2(config)# interface GigabitEthernet1/0/5
SW2(config-if)# authentication port-control auto
SW2(config-if)# dot1x pae authenticator
SW2(config-if)# authentication host-mode multi-domain
SW2# show authentication sessions
```

`multi-domain` autorise un téléphone IP et un PC sur le même port, chacun authentifié. Les équipements sans 802.1X (imprimantes) sont gérés par **MAB** (authentification par adresse MAC).

## <RdIcon name="clipboard-check" /> À retenir

- **SSH v2** uniquement (`transport input ssh`), clés RSA 2048 bits ou plus, accès limité par `access-class`, `login block-for` contre la force brute.
- Comptes avec **niveaux de privilège** ; un compte local **de secours**.
- **AAA** : `aaa new-model`, serveurs **RADIUS** ou **TACACS+** (autorisation et journalisation de chaque commande), repli `local` ; console en local.
- Désactiver HTTP, Smart Install (`no vstack`), source routing, proxy ARP, CDP vers l'extérieur ; ports inutilisés coupés.
- Couche 2 : **DHCP Snooping**, **DAI**, IP Source Guard, **802.1X**.
