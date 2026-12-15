---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="server-cog" /> Services réseau
<ais />

> 📖 ***Rappel*** 
>
> Les notions (DHCP, relais, NAT, ACL, niveaux de journalisation, SNMPv3) sont expliquées dans [Cisco : services réseau](/environnement/cisco/services). Cette page en donne la mise en œuvre sur Junos.

## <RdIcon name="ethernet-port" /> DHCP

### 🏠 Serveur DHCP local

Sur Junos, un serveur DHCP se compose d'un **pool d'adresses** (sous `access`) et d'un **groupe** d'interfaces qui le servent :

```text
[edit]
admin@SW1# set access address-assignment pool UTILISATEURS family inet network 192.168.10.0/24
admin@SW1# set access address-assignment pool UTILISATEURS family inet range POSTES low 192.168.10.21 high 192.168.10.249
admin@SW1# set access address-assignment pool UTILISATEURS family inet dhcp-attributes router 192.168.10.254
admin@SW1# set access address-assignment pool UTILISATEURS family inet dhcp-attributes name-server 192.168.99.10
admin@SW1# set access address-assignment pool UTILISATEURS family inet dhcp-attributes domain-name rootdev.lan
admin@SW1# set access address-assignment pool UTILISATEURS family inet dhcp-attributes maximum-lease-time 86400
admin@SW1# set system services dhcp-local-server group UTILISATEURS interface irb.10
admin@SW1# commit
admin@SW1> show dhcp server binding
admin@SW1> show dhcp server statistics
```

Au lieu d'**exclure** des adresses comme chez Cisco, on définit la **plage** distribuée (`range … low … high`).

### 📨 Relais DHCP

```text
[edit]
admin@SW1# set forwarding-options dhcp-relay server-group SERVEURS-DHCP 192.168.99.10
admin@SW1# set forwarding-options dhcp-relay active-server-group SERVEURS-DHCP
admin@SW1# set forwarding-options dhcp-relay group VLANS interface irb.10
admin@SW1# set forwarding-options dhcp-relay group VLANS interface irb.20
admin@SW1# commit
admin@SW1> show dhcp relay binding
```

Équivalent de `ip helper-address 192.168.99.10` sur chaque SVI Cisco. Le relais de Junos ne relaie **que** DHCP.

## <RdIcon name="brick-wall" /> Le pare-feu SRX : zones et politiques

Un **SRX** est un **pare-feu à états** : par défaut, il **n'achemine rien** entre ses interfaces tant qu'une **politique** ne l'autorise pas. C'est une différence majeure avec un routeur Cisco, qui route tout par défaut.

### 🗺️ Les zones

Chaque interface appartient à une **zone de sécurité**. Une interface sans zone ne fait **rien passer**.

```text
[edit]
admin@R1# set security zones security-zone trust interfaces ge-0/0/1.0 host-inbound-traffic system-services ssh
admin@R1# set security zones security-zone trust interfaces ge-0/0/1.0 host-inbound-traffic system-services ping
admin@R1# set security zones security-zone trust interfaces ge-0/0/1.0 host-inbound-traffic protocols ospf
admin@R1# set security zones security-zone sites interfaces ge-0/0/2.0 host-inbound-traffic protocols ospf
admin@R1# set security zones security-zone untrust interfaces ge-0/0/0.0
```

**`host-inbound-traffic`** contrôle ce qui peut joindre le **SRX lui-même** (SSH, ping, OSPF, DHCP) depuis cette zone. Côté Internet (`untrust`), rien n'est autorisé.

### 📋 Les politiques

Une **politique** autorise (ou refuse) le trafic **d'une zone vers une autre**. Les réponses sont autorisées automatiquement, puisque le SRX suit les **sessions**.

```text
[edit]
admin@R1# set security address-book global address RESEAUX-INTERNES 192.168.0.0/16
admin@R1# set security policies from-zone trust to-zone untrust policy INTERNET match source-address RESEAUX-INTERNES
admin@R1# set security policies from-zone trust to-zone untrust policy INTERNET match destination-address any
admin@R1# set security policies from-zone trust to-zone untrust policy INTERNET match application [ junos-http junos-https junos-dns-udp ]
admin@R1# set security policies from-zone trust to-zone untrust policy INTERNET then permit
admin@R1# set security policies from-zone trust to-zone untrust policy INTERNET then log session-close
admin@R1# commit
admin@R1> show security policies
admin@R1> show security policies hit-count
admin@R1> show security flow session
```

- Les politiques d'un couple de zones sont lues **dans l'ordre**, avec un **refus implicite** à la fin.
- Les **applications** prédéfinies (`junos-https`, `junos-ssh`…) remplacent les numéros de port.
- `log session-close` journalise chaque connexion à sa fermeture (volume, durée).

La théorie des pare-feu est présentée dans [Les Firewall](/reseaux/firewall) et [Pare-feu](/reseaux/advanced/pare-feu).

## <RdIcon name="repeat" /> NAT sur SRX

### 🌍 NAT source (PAT)

```text
[edit]
admin@R1# set security nat source rule-set INTERNET from zone trust
admin@R1# set security nat source rule-set INTERNET to zone untrust
admin@R1# set security nat source rule-set INTERNET rule PAT match source-address 192.168.0.0/16
admin@R1# set security nat source rule-set INTERNET rule PAT then source-nat interface
admin@R1# commit
admin@R1> show security nat source summary
admin@R1> show security flow session source-prefix 192.168.10.21
```

`source-nat interface` : traduction vers l'adresse de l'interface de sortie, avec changement de port, comme `overload` chez Cisco.

### 🎯 NAT de destination : publier un serveur

```text
[edit]
admin@R1# set security nat destination pool SRV-WEB address 192.168.99.40/32 port 443
admin@R1# set security nat destination rule-set PUBLICATION from zone untrust
admin@R1# set security nat destination rule-set PUBLICATION rule HTTPS match destination-address 203.0.113.2/32
admin@R1# set security nat destination rule-set PUBLICATION rule HTTPS match destination-port 443
admin@R1# set security nat destination rule-set PUBLICATION rule HTTPS then destination-nat pool SRV-WEB
admin@R1# set security address-book global address SRV-WEB 192.168.99.40/32
admin@R1# set security policies from-zone untrust to-zone trust policy PUBLI-WEB match source-address any
admin@R1# set security policies from-zone untrust to-zone trust policy PUBLI-WEB match destination-address SRV-WEB
admin@R1# set security policies from-zone untrust to-zone trust policy PUBLI-WEB match application junos-https
admin@R1# set security policies from-zone untrust to-zone trust policy PUBLI-WEB then permit
```

> ⚠️ **Attention :** le NAT de destination est appliqué **avant** la politique : la politique doit donc autoriser l'adresse **interne** du serveur (`192.168.99.40`), pas l'adresse publique.

## <RdIcon name="list-filter" /> Les filtres de pare-feu (sans état)

Sur les commutateurs EX et les routeurs MX, l'équivalent des **ACL** de Cisco est le **filtre de pare-feu** (*firewall filter*), **sans état**. Il se compose de **termes** `from` (conditions) et `then` (actions), lus dans l'ordre, avec un **rejet implicite** à la fin.

Exemple identique à celui du cours Cisco : le VLAN des utilisateurs n'a pas accès au réseau de gestion, sauf pour DHCP et DNS.

```text
[edit]
admin@SW1# edit firewall family inet filter UTILISATEURS-IN
[edit firewall family inet filter UTILISATEURS-IN]
admin@SW1# set term DNS from destination-address 192.168.99.10/32
admin@SW1# set term DNS from protocol udp
admin@SW1# set term DNS from destination-port 53
admin@SW1# set term DNS then accept
admin@SW1# set term DHCP from protocol udp
admin@SW1# set term DHCP from destination-port [ 67 68 ]
admin@SW1# set term DHCP then accept
admin@SW1# set term GESTION from destination-address 192.168.99.0/24
admin@SW1# set term GESTION then count gestion-refuse
admin@SW1# set term GESTION then syslog
admin@SW1# set term GESTION then discard
admin@SW1# set term RESTE then accept
admin@SW1# top
admin@SW1# set interfaces irb unit 10 family inet filter input UTILISATEURS-IN
admin@SW1# commit confirmed 5
admin@SW1> show firewall filter UTILISATEURS-IN
```

| Junos | Cisco |
| --- | --- |
| `term` nommé | Ligne numérotée |
| `then accept` / `discard` / `reject` | `permit` / `deny` (`reject` renvoie un message ICMP) |
| `then count …` | Compteurs de `show access-lists` |
| `then syslog` | Mot-clé `log` |
| `insert term X before term Y` | Numéro de séquence intermédiaire |
| `family inet filter input` | `ip access-group … in` |
| Préfixe en notation CIDR | Masque inversé (wildcard) |

Un terme sans `from` correspond à **tout** : `term RESTE then accept` évite le rejet implicite pour le reste du trafic.

## <RdIcon name="scroll-text" /> La journalisation

```text
[edit]
admin@SW1# set system syslog host 192.168.99.20 any info
admin@SW1# set system syslog host 192.168.99.20 source-address 192.168.99.12
admin@SW1# set system syslog file messages any notice
admin@SW1# set system syslog file messages authorization info
admin@SW1# set system syslog file interactive-commands interactive-commands any
admin@SW1# set system syslog time-format millisecond year
admin@SW1# commit
admin@SW1> show log messages | last 30
admin@SW1> show log interactive-commands
admin@SW1> monitor start messages               (afficher les nouveaux messages en continu ; monitor stop)
```

| Junos | Cisco |
| --- | --- |
| `syslog host … any info` | `logging host` + `logging trap informational` |
| `syslog file messages …` | `logging buffered` (mais dans un **fichier** sur disque, conservé au redémarrage) |
| `interactive-commands` | Journal de chaque commande tapée (avec AAA chez Cisco) |

Les niveaux sont les mêmes que chez Cisco, nommés `emergency`, `alert`, `critical`, `error`, `warning`, `notice`, `info`, `any`. Le fichier `interactive-commands` trace **chaque commande** de chaque administrateur : précieux pour la traçabilité.

## <RdIcon name="radio-tower" /> SNMP

```text
[edit]
admin@SW1# set snmp location "Toulouse - salle serveurs - baie B2"
admin@SW1# set snmp contact "reseau@rootdev.lan"
admin@SW1# set snmp v3 usm local-engine user zabbix authentication-sha256 authentication-password "MotDePasseAuth!26"
admin@SW1# set snmp v3 usm local-engine user zabbix privacy-aes128 privacy-password "MotDePassePriv!26"
admin@SW1# set snmp v3 vacm security-to-group security-model usm security-name zabbix group SUPERVISION
admin@SW1# set snmp v3 vacm access group SUPERVISION default-context-prefix security-model usm security-level privacy read-view TOUT
admin@SW1# set snmp view TOUT oid .1 include
admin@SW1# commit
admin@SW1> show snmp v3
```

- **USM** définit l'utilisateur et ses clés ; **VACM** définit ce qu'il peut lire. Plus verbeux que chez Cisco, mais le principe est le même : SNMPv3 avec authentification **et** chiffrement (`privacy`).
- Selon la version de Junos, l'authentification s'écrit `authentication-sha` (SHA-1) sur les plus anciennes.
- On limite l'accès au serveur de supervision avec le filtre qui protège l'équipement (voir [Sécurisation](./securite)).

## <RdIcon name="share-2" /> LLDP

Juniper n'utilise que **LLDP**, le protocole standard (pas de CDP) :

```text
[edit]
admin@SW1# set protocols lldp interface all
admin@SW1# set protocols lldp interface ge-0/0/0 disable
admin@SW1# set protocols lldp-med interface all
admin@SW1> show lldp neighbors
admin@SW1> show lldp neighbors interface ge-0/0/46
```

**LLDP-MED** transmet aux **téléphones IP** leur VLAN voix. On désactive LLDP sur les ports vers l'extérieur.

## <RdIcon name="clipboard-check" /> À retenir

- DHCP : pool sous `access address-assignment` + `dhcp-local-server group`, ou **relais** (`forwarding-options dhcp-relay`).
- **SRX** = pare-feu à états : **zones**, `host-inbound-traffic`, **politiques** de zone à zone, refus implicite ; rien ne passe sans politique.
- NAT sur SRX : `source-nat interface` (PAT) ; NAT de destination **avant** la politique (autoriser l'adresse interne).
- **Firewall filters** = ACL sans état : termes `from` / `then`, rejet implicite, `count` et `syslog`.
- Journaux dans des **fichiers** et vers un serveur ; `interactive-commands` trace chaque commande.
- SNMPv3 (USM + VACM) ; **LLDP** et LLDP-MED, pas de CDP.
