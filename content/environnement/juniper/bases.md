---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="settings" /> Configuration de base
<ais />

> 📖 ***Rappel*** 
>
> Le fonctionnement de la CLI (modes, `set`, `commit`) est présenté dans [Juniper : prise en main](./intro). L'équivalent Cisco de cette page est [Configuration de base](/environnement/cisco/bases).

## <RdIcon name="key-round" /> Le mot de passe root et les comptes

La première chose à faire : définir le mot de passe de **root**, sans lequel aucun `commit` n'est accepté.

```text
root> configure
[edit]
root# set system root-authentication plain-text-password
New password:
Retype new password:
```

On crée ensuite un compte **nominatif** pour chaque administrateur, et on n'utilise plus root :

```text
[edit]
root# set system login user alice class super-user authentication plain-text-password
root# set system login user alice full-name "Alice Martin"
root# set system login user bob class read-only authentication ssh-ed25519 "ssh-ed25519 AAAAC3Nza... bob@poste"
```

- `plain-text-password` **demande** le mot de passe et l'enregistre **haché** : il n'apparaît jamais en clair dans la configuration.
- La **classe** définit les droits (voir [Sécurisation](./securite)) :

| Classe | Droits |
| --- | --- |
| `super-user` | Tout |
| `operator` | Consulter, redémarrer, effacer des compteurs ; pas de configuration |
| `read-only` | Consulter uniquement |
| `unauthorized` | Rien |

## <RdIcon name="tag" /> Identifier l'équipement

```text
[edit]
root# set system host-name SW1
root# set system domain-name rootdev.lan
root# set system name-server 192.168.99.10
root# set system login message "Accès réservé au personnel autorisé. Toute connexion est journalisée.\nSW1 - Baie B2, salle serveurs, site de Toulouse"
root# set snmp location "Toulouse - salle serveurs - baie B2"
root# set interfaces ge-0/0/46 description "ae0 vers SW2 ge-0/0/46"
```

| Junos | Cisco |
| --- | --- |
| `set system host-name` | `hostname` |
| `set system login message` | `banner motd` |
| `set system name-server` | `ip name-server` |
| `set snmp location` | `snmp-server location` |

Junos ne tente **pas** de résoudre en DNS une commande mal tapée : pas besoin d'équivalent à `no ip domain-lookup`.

## <RdIcon name="terminal" /> Les accès distants

```text
[edit]
root# set system services ssh root-login deny
root# set system services ssh protocol-version v2
root# set system services netconf ssh
root# delete system services telnet
root# delete system services web-management http
```

- **SSH** est activé ; **root** ne peut s'y connecter (on utilise les comptes nominatifs).
- **NETCONF** sur SSH permet l'automatisation (Ansible, scripts Python avec PyEZ) : facultatif.
- Telnet et l'interface web en HTTP sont supprimés s'ils étaient présents.

Le durcissement de SSH et l'accès limité au réseau d'administration sont détaillés dans [Sécurisation](./securite).

## <RdIcon name="cable" /> L'adresse de gestion

### 🧭 Port de gestion hors bande

La plupart des équipements Juniper ont un **port de gestion** dédié, séparé des ports de données (`me0` ou `vme` sur les EX, `fxp0` sur les SRX et MX) :

```text
[edit]
root# set interfaces me0 unit 0 family inet address 10.255.0.12/24
```

On le relie à un réseau d'administration **séparé**. Sa passerelle se déclare avec une route statique dédiée, ou dans une **instance de routage de gestion** (`mgmt_junos`) qui l'isole de la table de routage principale.

### 🏷️ Interface IRB dans le VLAN de gestion

À défaut de réseau hors bande, on donne une adresse au commutateur dans le **VLAN de gestion**, sur une interface **IRB** (l'équivalent de `interface vlan 99` chez Cisco) :

```text
[edit]
root# set vlans GESTION vlan-id 99
root# set vlans GESTION l3-interface irb.99
root# set interfaces irb unit 99 family inet address 192.168.99.12/24
root# set routing-options static route 0.0.0.0/0 next-hop 192.168.99.254
```

| Junos | Cisco |
| --- | --- |
| `set interfaces irb unit 99 family inet address …` | `interface vlan 99` + `ip address …` |
| `set vlans GESTION l3-interface irb.99` | Implicite (le numéro de la SVI est le VLAN) |
| `set routing-options static route 0.0.0.0/0 next-hop …` | `ip default-gateway` ou `ip route 0.0.0.0 0.0.0.0 …` |

> 📖 ***Bon à savoir*** 
>
> Cette syntaxe est celle des commutateurs EX récents (logiciel dit **ELS**, *Enhanced Layer 2 Software* : EX2300, EX3400, EX4300, EX4400…). Les anciens EX (EX2200, EX3300) utilisaient `interface vlan` et `family ethernet-switching port-mode`. On vérifie le modèle avant de copier un exemple trouvé en ligne.

## <RdIcon name="clock" /> L'heure

```text
[edit]
root# set system time-zone Europe/Paris
root# set system ntp server 192.168.99.10
root# set system ntp source-address 192.168.99.12
root# commit
root# run show ntp associations
root# run show system uptime
```

Junos gère seul le passage à l'heure d'été, à partir du nom du fuseau (`Europe/Paris`). Pour régler l'horloge à la main : `set date 202612151658.30` (mode opérationnel, format `AAAAMMJJhhmm.ss`).

## <RdIcon name="save" /> Valider, annuler et sauvegarder

### ✅ Valider

```text
[edit]
root# show | compare
[edit system]
-  host-name Switch;
+  host-name SW1;
+  time-zone Europe/Paris;

[edit]
root# commit check
configuration check succeeds

[edit]
root# commit confirmed 5 comment "Configuration initiale SW1"
commit confirmed will be automatically rolled back in 5 minutes unless confirmed
commit complete

[edit]
root# commit
```

Le second `commit` **confirme** : sans lui, Junos serait revenu à la configuration précédente au bout de 5 minutes.

> 💡 Contrairement à Cisco, il n'y a **pas** de configuration « de démarrage » à enregistrer séparément : chaque `commit` écrit la configuration active **sur disque**. Un redémarrage la conserve.

### ⏪ Revenir en arrière

```text
admin@SW1> show system commit
0   2026-12-15 17:02:11 CET by alice via cli commit confirmed, rollback in 5mins
    Configuration initiale SW1
1   2026-12-15 16:40:03 CET by root via cli
2   2026-12-15 16:31:55 CET by root via other

admin@SW1> show system rollback 1 compare 0       (différences entre les versions 1 et 0)

[edit]
admin@SW1# rollback 1
load complete
admin@SW1# show | compare
admin@SW1# commit
```

`rollback N` **charge** l'ancienne version dans la candidate ; il faut ensuite la **valider** avec `commit`.

### 🛟 La configuration de secours

La **configuration de secours** (*rescue*) est une configuration connue et fonctionnelle, enregistrée à part. En cas de gros problème, on la recharge en une commande, ou avec le bouton de l'équipement sur certains modèles.

```text
admin@SW1> request system configuration rescue save
[edit]
admin@SW1# rollback rescue
admin@SW1# commit
```

Sans configuration de secours, les commutateurs EX affichent une **alarme** (`show system alarms`).

### 📤 Sauvegarder sur un serveur

```text
admin@SW1> file copy /config/juniper.conf.gz scp://sauvegarde@192.168.99.10/configs/sw1.conf.gz
[edit]
admin@SW1# save scp://sauvegarde@192.168.99.10/configs/sw1-2026-12-15.conf
```

Pour envoyer **automatiquement** la configuration à chaque `commit` :

```text
[edit]
admin@SW1# set system archival configuration transfer-on-commit
admin@SW1# set system archival configuration archive-sites "scp://sauvegarde@192.168.99.10/configs" password "MotDePasse"
```

### 📥 Charger une configuration

| Commande | Effet |
| --- | --- |
| `load merge terminal` | **Fusionner** un extrait collé dans le terminal (terminer par `Ctrl+D`) |
| `load set terminal` | Coller une liste de commandes `set` |
| `load override fichier` | **Remplacer** toute la configuration par celle du fichier |
| `load replace fichier` | Remplacer seulement les sections marquées `replace:` |

```text
[edit]
admin@SW1# load set terminal
[Type ^D at a new line to end input]
set vlans UTILISATEURS vlan-id 10
set vlans VOIX vlan-id 20
^D
load complete
admin@SW1# show | compare
admin@SW1# commit
```

### 🗑️ Repartir de zéro

```text
[edit]
root# load factory-default
root# set system root-authentication plain-text-password
root# commit
```

`request system zeroize` efface **tout** (configuration, journaux, fichiers) et redémarre en configuration d'usine : à utiliser avant de mettre un équipement au rebut ou de le renvoyer.

## <RdIcon name="eye" /> Consulter l'état

| Junos | Cisco | Affiche |
| --- | --- | --- |
| `show version` | `show version` | Modèle, version de Junos |
| `show configuration` | `show running-config` | Configuration active |
| `show interfaces terse` | `show ip interface brief` | Interfaces, état, adresses |
| `show interfaces ge-0/0/1 extensive` | `show interfaces Gi1/0/1` | Détail et compteurs d'erreurs |
| `show vlans` | `show vlan brief` | VLAN et ports |
| `show ethernet-switching table` | `show mac address-table` | Table MAC |
| `show arp` | `show ip arp` | Table ARP |
| `show route` | `show ip route` | Table de routage |
| `show lldp neighbors` | `show lldp neighbors` | Voisins directs |
| `show log messages` | `show logging` | Journal système |
| `show chassis hardware` | `show inventory` | Matériel, numéros de série |
| `show system alarms` | — | Alarmes en cours (alimentation, configuration de secours…) |

## <RdIcon name="clipboard-check" /> À retenir

- D'abord le mot de passe **root** (`root-authentication`), puis des comptes nominatifs avec une **classe** ; SSH sans root.
- Nom, domaine, bannière (`login message`), descriptions des interfaces.
- Gestion par le port **hors bande** (`me0`, `fxp0`) ou une interface **`irb`** dans le VLAN de gestion (syntaxe ELS sur les EX récents).
- Fuseau `Europe/Paris` et **NTP**.
- `show | compare`, **`commit confirmed`**, `rollback N` puis `commit`, configuration **rescue** ; chaque `commit` est enregistré sur disque.
- Sauvegarde automatique à chaque `commit` avec `system archival`.
