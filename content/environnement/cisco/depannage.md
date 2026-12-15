---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="stethoscope" /> Dépannage et maintenance
<ais />

> 📖 ***Rappel*** 
>
> La méthode de dépannage réseau (par couche du modèle OSI, du bas vers le haut) est présentée dans [Dépannage réseau](/reseaux/depannage/intro) et [Le modèle OSI](/reseaux/osi).

## <RdIcon name="layers-3" /> Diagnostiquer couche par couche

### 1️⃣ Couche physique

```text
SW1# show interfaces status
SW1# show interfaces GigabitEthernet1/0/5
GigabitEthernet1/0/5 is up, line protocol is up (connected)
  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX
     5 minute input rate 2000 bits/sec, 3 packets/sec
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 1 interface resets
SW1# show interfaces counters errors
SW1# show interfaces transceiver
SW1# test cable-diagnostics tdr interface GigabitEthernet1/0/5
SW1# show cable-diagnostics tdr interface GigabitEthernet1/0/5
```

| Symptôme | Cause probable |
| --- | --- |
| `notconnect` | Câble débranché ou défectueux, équipement éteint |
| `err-disabled` | Port coupé par une protection (BPDU Guard, Port Security) : `show interfaces status err-disabled` |
| Erreurs **CRC** en hausse | Câble, connecteur ou module optique défectueux |
| **Collisions** sur un lien full-duplex | **Désaccord de duplex** : un côté en automatique, l'autre forcé |
| Puissance optique faible (`transceiver`) | Fibre sale ou abîmée |

`clear counters Gi1/0/5` remet les compteurs à zéro, pour voir si les erreurs **augmentent encore**.

### 2️⃣ Couche liaison

```text
SW1# show vlan brief
SW1# show interfaces trunk
SW1# show mac address-table interface Gi1/0/5
SW1# show mac address-table address 0050.56ab.cdef
SW1# show spanning-tree vlan 10
SW1# show etherchannel summary
SW1# show cdp neighbors / show lldp neighbors
```

Questions à se poser : le port est-il dans le **bon VLAN** ? Le VLAN est-il **autorisé** sur tous les trunks du chemin ? L'adresse MAC du poste est-elle **apprise**, et sur quel port ? Un port est-il **bloqué** par le Spanning Tree ?

### 3️⃣ Couche réseau

```text
R1# show ip interface brief
R1# show ip route 10.20.5.12
R1# show ip arp
R1# show ip ospf neighbor
R1# ping 10.20.5.12
R1# ping 10.20.5.12 source GigabitEthernet0/0/1 repeat 100 size 1500
R1# traceroute 10.20.5.12
```

| Résultat d'un `ping` | Signification |
| --- | --- |
| `!` | Réponse reçue |
| `.` | Délai dépassé, pas de réponse |
| `U` | Destination injoignable (un routeur l'a signalé) |
| `.!!!!` | Le premier paquet perdu le temps de la **résolution ARP** : normal |

- Un `ping` **étendu** (avec `source`) vérifie que le **retour** est possible : le réseau distant connaît-il la route vers le réseau source ?
- Les ACL et le NAT expliquent souvent qu'un `ping` passe et pas une application : `show access-lists` (compteurs), `show ip nat translations`.

### 🐞 Les commandes `debug`

```text
R1# terminal monitor                  (afficher les messages dans la session SSH)
R1# debug ip ospf adj
R1# debug ip dhcp server packet
R1# undebug all
```

> ⚠️ **Attention :** `debug` peut produire un volume énorme de messages et **saturer le processeur**, jusqu'à rendre l'équipement injoignable. On cible précisément ce qu'on observe, on le fait de préférence hors production, et on termine **toujours** par `undebug all`.

### 📊 Santé de l'équipement

```text
SW1# show processes cpu sorted 5min
SW1# show processes cpu history
SW1# show memory statistics
SW1# show environment all             (alimentations, ventilateurs, températures)
SW1# show logging | include %
SW1# show tech-support | redirect flash:tech-sw1.txt
```

`show tech-support` rassemble toutes les informations utiles au **support Cisco** (TAC).

## <RdIcon name="hard-drive-download" /> Mettre à jour le système

Les mises à jour corrigent des **vulnérabilités** (bulletins de sécurité de Cisco, les *Security Advisories*) et des bugs. On choisit de préférence une version **recommandée** (*suggested release*, marquée d'une étoile sur le site de Cisco).

### 💾 IOS classique (mode bundle)

```text
SW1# show version
SW1# dir flash:
SW1# copy scp://admin@192.168.99.10/images/c2960x-universalk9-mz.152-7.E10.bin flash:
SW1# verify /md5 flash:c2960x-universalk9-mz.152-7.E10.bin
SW1# configure terminal
SW1(config)# boot system flash:c2960x-universalk9-mz.152-7.E10.bin
SW1(config)# end
SW1# copy running-config startup-config
SW1# reload
```

On compare l'empreinte **MD5** (ou SHA-512) avec celle publiée par Cisco **avant** de redémarrer.

### 📦 IOS XE (mode install)

Les Catalyst 9000 utilisent le mode **install** : le paquet est décompressé, activé, puis validé.

```text
SW1# install add file flash:cat9k_iosxe.17.12.05.SPA.bin activate commit
SW1# show install summary
SW1# install remove inactive              (libérer de la place)
```

Avec `activate` sans `commit`, la nouvelle version est **testée** : si on ne la valide pas (`install commit`) dans le délai prévu, l'équipement revient automatiquement à l'ancienne.

> ⚠️ **Attention :** une mise à jour se fait dans une **fenêtre de maintenance**, après avoir **sauvegardé** la configuration, vérifié l'espace libre et lu les notes de version (prérequis, chemin de mise à jour, compatibilité ROMMON).

## <RdIcon name="key" /> Récupérer un mot de passe perdu

Avec un accès **physique** à la console, on peut redémarrer l'équipement **sans charger sa configuration**, puis changer le mot de passe.

### 🔀 Routeur

1. Redémarrer, puis envoyer un signal **Break** dans les 60 premières secondes (`Ctrl+Pause` dans PuTTY) : on arrive au prompt **`rommon 1 >`**.
2. Ignorer la configuration enregistrée au prochain démarrage, puis redémarrer :

```text
rommon 1 > confreg 0x2142
rommon 2 > reset
```

3. Répondre `no` à l'assistant, puis :

```text
Router> enable
Router# copy startup-config running-config       (recharger l'ancienne configuration)
R1# configure terminal
R1(config)# enable secret NouveauMotDePasse!26
R1(config)# config-register 0x2102                (revenir au démarrage normal)
R1(config)# end
R1# copy running-config startup-config
R1# reload
```

> ⚠️ **Attention :** après `copy startup-config running-config`, les interfaces sont souvent en `shutdown` : on les réactive (`no shutdown`) avant d'enregistrer.

### 🔀 Commutateur Catalyst

Sur un Catalyst 2960 ou 3750 : débrancher l'alimentation, la rebrancher en maintenant le bouton **MODE** jusqu'à obtenir le prompt `switch:`, puis :

```text
switch: flash_init
switch: rename flash:config.text flash:config.old
switch: boot
Switch> enable
Switch# rename flash:config.old flash:config.text
Switch# copy flash:config.text system:running-config
```

On change ensuite le mot de passe, et on enregistre. Sur un Catalyst 9000, la variable `SWITCH_IGNORE_STARTUP_CFG=1` joue le même rôle depuis le prompt `switch:`.

> 💡 Cette procédure montre qu'un accès **physique** à un équipement donne son contrôle : les baies réseau sont **fermées à clé**. La commande `no service password-recovery` interdit la récupération (au prix d'une remise à zéro complète en cas d'oubli).

## <RdIcon name="clipboard-check" /> À retenir

- On dépanne **couche par couche** : état et erreurs des ports, puis VLAN, trunks, MAC et Spanning Tree, puis adresses, routes, ARP, ACL et NAT.
- `show interfaces` (CRC, duplex), `show interfaces trunk`, `show mac address-table`, `show ip route`, `ping` étendu avec `source`, `traceroute`.
- `debug` avec prudence, et toujours `undebug all`.
- Mise à jour : image vérifiée (MD5/SHA), `boot system` (IOS) ou **`install add … activate commit`** (IOS XE), en fenêtre de maintenance.
- Récupération de mot de passe : `confreg 0x2142` (routeur) ou bouton MODE (commutateur), puis retour à `0x2102`.
