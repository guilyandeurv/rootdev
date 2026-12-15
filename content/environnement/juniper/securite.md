---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="shield-check" /> Sécurisation
<ais />

> 📖 ***Rappel*** 
>
> Les principes du durcissement sont présentés dans [Sécurisation des commutateurs](/reseaux/durcissement/security-commu), et leur mise en œuvre Cisco dans [Cisco : sécurisation](/environnement/cisco/securite).

## <RdIcon name="key-round" /> L'administration en SSH

Les clés SSH de l'équipement sont générées **automatiquement** : pas d'équivalent à `crypto key generate rsa`.

```text
[edit]
admin@SW1# set system services ssh root-login deny
admin@SW1# set system services ssh protocol-version v2
admin@SW1# set system services ssh connection-limit 5
admin@SW1# set system services ssh rate-limit 5
admin@SW1# set system services ssh client-alive-interval 120
admin@SW1# set system login idle-timeout 10
admin@SW1# set system login retry-options tries-before-disconnect 3
admin@SW1# set system login retry-options backoff-threshold 2
admin@SW1# set system login retry-options lockout-period 5
admin@SW1# commit
```

| Junos | Cisco |
| --- | --- |
| `ssh root-login deny` | (pas de root sur IOS) |
| `ssh rate-limit 5` | `login block-for …` (partiellement) |
| `login idle-timeout 10` | `exec-timeout 10 0` |
| `retry-options tries-before-disconnect 3` + `lockout-period 5` | `login block-for 120 attempts 3 within 60` |
| `delete system services telnet` | `transport input ssh` |

`lockout-period 5` verrouille le compte **5 minutes** après trop d'échecs. `backoff-threshold` ajoute un délai croissant entre les tentatives.

### 🔐 La politique de mots de passe

```text
[edit]
admin@SW1# set system login password minimum-length 12
admin@SW1# set system login password minimum-character-changes 4
admin@SW1# set system login password format sha512
```

## <RdIcon name="users" /> Les classes de connexion

Une **classe** définit ce qu'un utilisateur a le droit de faire. Aux classes prédéfinies (`super-user`, `operator`, `read-only`) s'ajoutent des classes **sur mesure**, par **permissions** et par **expressions** sur les commandes :

```text
[edit]
admin@SW1# set system login class SUPPORT-N1 permissions [ view view-configuration clear ]
admin@SW1# set system login class SUPPORT-N1 allow-commands "(clear interfaces statistics)|(ping)|(traceroute)"
admin@SW1# set system login class SUPPORT-N1 deny-commands "(request system)|(file)"
admin@SW1# set system login class SUPPORT-N1 idle-timeout 15
admin@SW1# set system login user carole class SUPPORT-N1 authentication plain-text-password
```

Un technicien de premier niveau consulte l'état et la configuration, efface des compteurs et lance des tests, mais ne modifie rien.

| Permission | Autorise |
| --- | --- |
| `view` | Commandes `show` |
| `view-configuration` | Voir la configuration (sans les secrets) |
| `configure` | Entrer en mode configuration (à combiner avec les permissions des sections concernées) |
| `interface` / `interface-control` | Voir / modifier les interfaces |
| `security` / `security-control` | Voir / modifier la configuration de sécurité |
| `all` | Tout (classe `super-user`) |

> 💡 Comme chez Cisco, on garde un compte local **de secours**, utilisé seulement si l'annuaire central est injoignable.

## <RdIcon name="id-card" /> RADIUS et TACACS+

### ⚙️ RADIUS

```text
[edit]
admin@SW1# set system radius-server 192.168.99.30 secret "CleRadiusPartagee!26"
admin@SW1# set system radius-server 192.168.99.30 source-address 192.168.99.12
admin@SW1# set system authentication-order [ radius password ]
admin@SW1# set system login user remote class read-only
admin@SW1# set system login user admin-radius class super-user
admin@SW1# commit confirmed 5
```

- **`authentication-order [ radius password ]`** : interroger RADIUS d'abord ; les comptes locaux (`password`) servent si le serveur ne **répond pas**, **ou** si l'utilisateur est refusé par RADIUS (comportement différent de Cisco : on retire `password` de la liste pour l'éviter).
- Les utilisateurs RADIUS n'existent pas localement : ils prennent la classe de l'utilisateur **modèle** (*template*) désigné par le serveur (attribut **Juniper-Local-User-Name**), ou à défaut de l'utilisateur **`remote`**.

### ⚙️ TACACS+

```text
[edit]
admin@SW1# set system tacplus-server 192.168.99.30 secret "CleTacacsPartagee!26"
admin@SW1# set system tacplus-server 192.168.99.30 source-address 192.168.99.12
admin@SW1# set system authentication-order [ tacplus password ]
admin@SW1# set system accounting events [ login change-log interactive-commands ]
admin@SW1# set system accounting destination tacplus
```

`accounting` envoie au serveur les **connexions**, les **modifications de configuration** et **chaque commande** tapée.

> ⚠️ **Attention :** on teste une **nouvelle** connexion avec un compte de l'annuaire **avant** de confirmer le `commit` : sans quoi, une erreur de clé partagée bloque tous les accès sauf la console. `commit confirmed` protège justement de ce cas.

## <RdIcon name="shield" /> Protéger le moteur de routage

Sur Junos, l'équipement se divise en deux plans :

- le **moteur de routage** (*Routing Engine*, RE) : le « cerveau » qui exécute Junos, SSH, SNMP, OSPF ;
- le **moteur d'acheminement** (*Packet Forwarding Engine*, PFE) : les puces qui commutent et routent les paquets.

Tout le trafic **destiné à l'équipement lui-même** (SSH, SNMP, NTP, OSPF…) passe par l'interface **`lo0`**, quel que soit le port d'arrivée. Un **filtre sur `lo0`** protège donc d'un seul coup tous les services de l'équipement : c'est la pratique de référence chez Juniper.

```text
[edit]
admin@SW1# set policy-options prefix-list ADMIN 192.168.99.0/24
admin@SW1# set policy-options prefix-list SUPERVISION 192.168.99.20/32
admin@SW1# set policy-options prefix-list NTP 192.168.99.10/32

admin@SW1# edit firewall family inet filter PROTEGE-RE
admin@SW1# set term SSH from source-prefix-list ADMIN
admin@SW1# set term SSH from protocol tcp
admin@SW1# set term SSH from destination-port ssh
admin@SW1# set term SSH then accept
admin@SW1# set term SNMP from source-prefix-list SUPERVISION
admin@SW1# set term SNMP from protocol udp
admin@SW1# set term SNMP from destination-port snmp
admin@SW1# set term SNMP then accept
admin@SW1# set term NTP from source-prefix-list NTP
admin@SW1# set term NTP from protocol udp
admin@SW1# set term NTP from source-port ntp
admin@SW1# set term NTP then accept
admin@SW1# set term OSPF from protocol ospf
admin@SW1# set term OSPF then accept
admin@SW1# set term ICMP from protocol icmp
admin@SW1# set term ICMP then policer LIMITE-1M
admin@SW1# set term ICMP then accept
admin@SW1# set term TCP-ETABLI from protocol tcp
admin@SW1# set term TCP-ETABLI from tcp-established
admin@SW1# set term TCP-ETABLI then accept
admin@SW1# set term DNS-RETOUR from protocol udp
admin@SW1# set term DNS-RETOUR from source-port 53
admin@SW1# set term DNS-RETOUR then accept
admin@SW1# set term REFUS then count re-refuse
admin@SW1# set term REFUS then syslog
admin@SW1# set term REFUS then discard
admin@SW1# top
admin@SW1# set firewall policer LIMITE-1M if-exceeding bandwidth-limit 1m burst-size-limit 15k
admin@SW1# set firewall policer LIMITE-1M then discard
admin@SW1# set interfaces lo0 unit 0 family inet filter input PROTEGE-RE
admin@SW1# commit confirmed 5
```

> ⚠️ **Attention :** ce filtre doit autoriser **tout** ce dont l'équipement a besoin (OSPF, BGP, DHCP, RADIUS, VRRP, réponses DNS…), sinon ces services s'arrêtent. On l'applique **toujours** avec `commit confirmed`, et on surveille le compteur `re-refuse` (`show firewall filter PROTEGE-RE`) pour repérer ce qui manque.

C'est l'équivalent, en plus complet, des `access-class` sur les lignes vty et des ACL de gestion de Cisco (ou de la fonction *Control Plane Policing*).

## <RdIcon name="power-off" /> Désactiver le superflu

```text
[edit]
admin@SW1# delete system services telnet
admin@SW1# delete system services ftp
admin@SW1# delete system services web-management http
admin@SW1# set system no-redirects
admin@SW1# set system no-ping-record-route
admin@SW1# set system no-ping-time-stamp
admin@SW1# set system internet-options no-source-quench
admin@SW1# set protocols lldp interface ge-0/0/0 disable
admin@SW1# set interfaces ge-0/0/40 disable
admin@SW1# set interfaces ge-0/0/40 description "Inutilisé"
```

Si l'interface web (**J-Web**) est utilisée, on ne garde que **HTTPS** (`web-management https system-generated-certificate`), limité au réseau d'administration.

## <RdIcon name="lock" /> Protéger la couche 2

Sur les EX (ELS), la sécurité de l'accès se règle **par VLAN**, sous `forwarding-options` :

```text
[edit]
admin@SW2# set vlans UTILISATEURS forwarding-options dhcp-security
admin@SW2# set vlans UTILISATEURS forwarding-options dhcp-security arp-inspection
admin@SW2# set vlans UTILISATEURS forwarding-options dhcp-security ip-source-guard
admin@SW2# set vlans UTILISATEURS forwarding-options dhcp-security group UPLINK overrides trusted
admin@SW2# set vlans UTILISATEURS forwarding-options dhcp-security group UPLINK interface ae0.0
admin@SW2# commit
admin@SW2> show dhcp-security binding
admin@SW2> show dhcp-security arp inspection statistics
```

| Junos | Cisco |
| --- | --- |
| `dhcp-security` | `ip dhcp snooping vlan 10` |
| `group … overrides trusted` | `ip dhcp snooping trust` |
| `arp-inspection` | `ip arp inspection vlan 10` |
| `ip-source-guard` | `ip verify source` |

Sur les EX, les ports **trunk** sont **de confiance** par défaut et les ports d'accès non fiables ; la ligne `overrides trusted` est donc surtout utile pour un port d'accès vers un serveur DHCP.

### 🎫 802.1X

```text
[edit]
admin@SW2# set access radius-server 192.168.99.30 secret "CleRadiusPartagee!26"
admin@SW2# set access profile NAC authentication-order radius
admin@SW2# set access profile NAC radius authentication-server 192.168.99.30
admin@SW2# set protocols dot1x authenticator authentication-profile-name NAC
admin@SW2# set protocols dot1x authenticator interface ge-0/0/5 supplicant multiple
admin@SW2# set protocols dot1x authenticator interface ge-0/0/5 mac-radius
admin@SW2> show dot1x interface
```

`mac-radius` authentifie par l'adresse MAC les équipements sans 802.1X (équivalent du MAB de Cisco).

## <RdIcon name="clipboard-check" /> À retenir

- SSH sans root, `rate-limit`, `idle-timeout`, `retry-options` contre la force brute ; mots de passe longs (`login password`).
- **Classes** sur mesure (`permissions`, `allow-commands`, `deny-commands`) pour déléguer finement.
- RADIUS / TACACS+ avec `authentication-order` et un utilisateur **modèle** (`remote`) ; `accounting` pour tracer chaque commande ; compte local de secours.
- Un **filtre sur `lo0`** protège tous les services de l'équipement : à écrire avec soin, et à appliquer avec `commit confirmed`.
- Désactiver Telnet, FTP, HTTP ; ports inutilisés `disable`.
- Couche 2 : `dhcp-security` (snooping), `arp-inspection`, `ip-source-guard`, 802.1X.
