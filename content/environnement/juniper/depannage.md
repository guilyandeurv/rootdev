---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="stethoscope" /> Dépannage et maintenance
<ais />

> 📖 ***Rappel*** 
>
> La méthode (par couche, du bas vers le haut) est la même que pour Cisco : voir [Cisco : dépannage et maintenance](/environnement/cisco/depannage) et [Dépannage réseau](/reseaux/depannage/intro).

## <RdIcon name="layers-3" /> Diagnostiquer couche par couche

### 1️⃣ Couche physique

```text
admin@SW1> show interfaces terse
admin@SW1> show interfaces ge-0/0/5 extensive | match "error|CRC|Link-level|Speed|Duplex"
admin@SW1> show interfaces diagnostics optics xe-0/2/0
admin@SW1> clear interfaces statistics ge-0/0/5
admin@SW1> monitor interface ge-0/0/5
admin@SW1> request diagnostics tdr start interface ge-0/0/5
admin@SW1> show diagnostics tdr interface ge-0/0/5
```

- **`monitor interface`** affiche en direct le débit et les compteurs d'erreurs d'un port (touches `n`/`p` pour changer de port, `q` pour quitter).
- `show interfaces … extensive` donne les erreurs **CRC**, les erreurs d'**entrée** et de **sortie**, la vitesse et le duplex négociés.

### 2️⃣ Couche liaison

```text
admin@SW1> show vlans
admin@SW1> show ethernet-switching interface ge-0/0/45
admin@SW1> show ethernet-switching table interface ge-0/0/5
admin@SW1> show ethernet-switching table 00:50:56:ab:cd:ef
admin@SW1> show spanning-tree interface
admin@SW1> show lacp interfaces
admin@SW1> show lldp neighbors
```

### 3️⃣ Couche réseau

```text
admin@R1> show interfaces terse | match inet
admin@R1> show route 10.20.5.12
admin@R1> show route forwarding-table destination 10.20.5.12
admin@R1> show arp no-resolve
admin@R1> show ospf neighbor
admin@R1> ping 10.20.5.12 count 5
admin@R1> ping 10.20.5.12 source 192.168.1.1 rapid count 100 size 1472 do-not-fragment
admin@R1> traceroute 10.20.5.12 no-resolve
```

Sur un **SRX**, une connexion qui échoue est souvent bloquée par une **politique** ou mal traduite par le **NAT** :

```text
admin@R1> show security flow session destination-prefix 10.20.5.12
admin@R1> show security policies hit-count
admin@R1> show security match-policies from-zone trust to-zone untrust source-ip 192.168.10.21 destination-ip 8.8.8.8 source-port 50000 destination-port 443 protocol tcp
```

`show security match-policies` indique **quelle politique** s'appliquerait à un flux donné, sans avoir à générer de trafic : un outil précieux.

### 🔬 Observer le trafic

```text
admin@SW1> monitor traffic interface ge-0/0/1 no-resolve matching "host 192.168.1.1"
admin@SW1> monitor traffic interface irb.10 no-resolve write-file /var/tmp/capture.pcap
```

`monitor traffic` est un **tcpdump** intégré. Il ne voit que le trafic qui passe par le **moteur de routage** (destiné à l'équipement ou émis par lui : OSPF, ARP, SSH), **pas** le trafic simplement commuté ou routé par le matériel. Pour celui-là, on utilise un **analyzer** (voir [Commutation](./commutation)).

### 🐞 Les traceoptions

L'équivalent des commandes `debug` de Cisco s'appelle **traceoptions** : la trace s'écrit dans un **fichier**, et se configure comme le reste.

```text
[edit]
admin@R1# set protocols ospf traceoptions file trace-ospf size 1m files 3
admin@R1# set protocols ospf traceoptions flag hello
admin@R1# set protocols ospf traceoptions flag error
admin@R1# commit
admin@R1> show log trace-ospf | last 50
admin@R1> monitor start trace-ospf
[edit]
admin@R1# delete protocols ospf traceoptions
admin@R1# commit
```

Les traces sont **limitées en taille** (`size`, `files`) et ne s'affichent pas à l'écran : elles sont moins risquées qu'un `debug` Cisco, mais on les **retire** une fois le problème trouvé.

### 📊 Santé de l'équipement

```text
admin@SW1> show system alarms
admin@SW1> show chassis alarms
admin@SW1> show chassis environment                 (températures, ventilateurs, alimentations)
admin@SW1> show chassis routing-engine              (CPU, mémoire, durée de fonctionnement)
admin@SW1> show system processes extensive | no-more
admin@SW1> show system storage
admin@SW1> show system core-dumps
admin@SW1> request support information | save /var/tmp/rsi-sw1.txt
```

Le fichier **RSI** (*Request Support Information*) est ce que demande le support Juniper (**JTAC**), avec les journaux (`/var/log`). C'est l'équivalent du `show tech-support` de Cisco.

## <RdIcon name="hard-drive-download" /> Mettre à jour Junos

Juniper publie des **versions recommandées** (*Junos Software Versions - Suggested Releases*) et des **bulletins de sécurité** (*Security Advisories*). On choisit une version recommandée pour son modèle.

```text
admin@SW1> show version
admin@SW1> show system storage
admin@SW1> request system storage cleanup
admin@SW1> file copy scp://admin@192.168.99.10/images/junos-arm-32-23.4R2-S4.tgz /var/tmp/
admin@SW1> file checksum sha-256 /var/tmp/junos-arm-32-23.4R2-S4.tgz
admin@SW1> request system software add /var/tmp/junos-arm-32-23.4R2-S4.tgz reboot
```

| Étape | Rôle |
| --- | --- |
| `request system storage cleanup` | Libérer de la place (anciens journaux, images) |
| `file checksum sha-256` | Comparer l'empreinte avec celle publiée par Juniper |
| `request system software add … reboot` | Installer et redémarrer (`validate` vérifie d'abord la compatibilité avec la configuration) |
| `request system snapshot` | Après validation : copier le système sur la **partition de secours** |

> 📖 ***Bon à savoir*** 
>
> Le nom de l'image dépend du modèle (`junos-arm-32` pour l'EX2300, `jinstall-host-ex-4300` pour l'EX4300…) : on prend celle de la page de téléchargement **du modèle exact**. En cas d'échec au démarrage, les équipements Junos peuvent redémarrer sur leur **partition alternative** (`request system reboot slice alternate`).

Sur un **Virtual Chassis** ou une paire de SRX en **cluster**, la mise à jour suit une procédure propre (mise à jour sans interruption : NSSU ou ISSU).

## <RdIcon name="key" /> Récupérer le mot de passe root

Avec un accès **console**, on démarre en **mode mono-utilisateur** pour redéfinir le mot de passe de root. La procédure varie selon le modèle et la version ; voici celle des équipements Junos OS classiques (base FreeBSD) :

1. Redémarrer l'équipement depuis la console.
2. Quand le chargeur affiche `Hit [Enter] to boot immediately, or space bar for command prompt.`, appuyer sur **Espace**.
3. Démarrer en mode mono-utilisateur :

```text
loader> boot -s
```

4. À la question `Enter full pathname of shell or 'recovery' for root password recovery or RETURN for /bin/sh:`, taper **`recovery`**. Junos démarre et ouvre la CLI :

```text
root> configure
root# set system root-authentication plain-text-password
New password:
Retype new password:
root# commit
root# exit
root> exit
Reboot the system? [y/n] y
```

Sur les modèles plus récents, un **menu de démarrage** propose directement une option *Recovery mode*. On se reporte à la documentation du modèle (*Recover the Root Password*).

> 💡 Comme pour Cisco, l'accès **physique** donne le contrôle : les baies sont fermées à clé. L'option `set system ports console insecure` empêche la récupération par la console (au prix d'une remise à zéro complète en cas d'oubli).

## <RdIcon name="arrow-left-right" /> Aide-mémoire Cisco et Juniper

| Besoin | Cisco IOS | Juniper Junos |
| --- | --- | --- |
| Passer en configuration | `configure terminal` | `configure` |
| Commande de consultation depuis la configuration | `do show …` | `run show …` |
| Annuler un élément | `no …` | `delete …` |
| Appliquer | Immédiat | `commit` |
| Modification à distance sécurisée | `reload in 10` | `commit confirmed 5` |
| Enregistrer | `copy running-config startup-config` | (automatique au `commit`) |
| Revenir en arrière | `configure replace` | `rollback 1` + `commit` |
| Configuration en cours | `show running-config` | `show configuration` |
| Interfaces | `show ip interface brief` | `show interfaces terse` |
| Table MAC | `show mac address-table` | `show ethernet-switching table` |
| Table de routage | `show ip route` | `show route` |
| Voisins | `show cdp neighbors` | `show lldp neighbors` |
| Journal | `show logging` | `show log messages` |
| Débogage | `debug …` / `undebug all` | `traceoptions` / `delete traceoptions` |
| Pour le support | `show tech-support` | `request support information` |
| SVI | `interface vlan 10` | `interface irb unit 10` |
| EtherChannel | `Port-channel1`, `channel-group 1 mode active` | `ae0`, `ether-options 802.3ad ae0` + `lacp active` |
| PortFast / BPDU Guard | `spanning-tree portfast` / `bpduguard` | `rstp interface … edge` / `bpdu-block-on-edge` |
| ACL | `ip access-list extended` | `firewall family inet filter` |
| Passerelle redondante | HSRP (`standby`) | VRRP (`vrrp-group`) |
| Distance administrative statique / OSPF | 1 / 110 | Préférence 5 / 10 |

## <RdIcon name="clipboard-check" /> À retenir

- Diagnostic par couche : `show interfaces … extensive`, `monitor interface`, `show ethernet-switching table`, `show route`, `ping … source`, `traceroute`.
- Sur SRX : `show security flow session` et **`show security match-policies`**.
- `monitor traffic` ne voit que le trafic du moteur de routage ; **traceoptions** remplacent `debug`.
- `request support information` pour le support ; `show system alarms` pour la santé.
- Mise à jour : image du **modèle exact**, empreinte vérifiée, `request system software add … reboot`, puis `request system snapshot`.
- Récupération du mot de passe root par la console : `boot -s` puis `recovery` (selon le modèle).
