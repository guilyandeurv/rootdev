---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="shield" /> Sécurité et maintenance
<ais />

## <RdIcon name="brick-wall" /> Le pare-feu de Proxmox VE

Un **pare-feu** contrôle les flux réseau selon des règles : il laisse passer les paquets conformes et bloque les autres (voir [Maitriser le réseau & les firewalls](/environnement/linux/admin/reseau)).

Le **pare-feu intégré** de Proxmox VE protège à la fois les **nœuds** du cluster et chaque **VM** ou **conteneur**. Il propose des outils pour simplifier l'écriture des règles : **macros**, **groupes de sécurité**, **ensembles d'IP** (*IP sets*) et **alias**.

- La configuration est **centralisée** dans le système de fichiers du cluster (`/etc/pve/firewall/`).
- Les règles sont appliquées **localement sur chaque nœud**, avec **iptables** : chaque VM est isolée, et le filtrage ne crée pas de goulet d'étranglement central.
- **IPv4 et IPv6** sont filtrés de façon transparente, sans règles distinctes.

### 🏗️ Les zones

| Zone | Trafic filtré |
| --- | --- |
| **Hôte** | Trafic entrant et sortant d'un **nœud** du cluster |
| **VM** | Trafic entrant et sortant d'une **VM** ou d'un **conteneur** |

### 🗂️ Les fichiers de configuration

Le pare-feu se configure dans l'interface (**Datacenter → Firewall**, **Nœud → Firewall**, **VM → Firewall**), ou en éditant les fichiers. Le service **`pve-firewall`** met à jour les règles automatiquement.

![Règles du pare-feu au niveau du datacenter](../img/pare-feu-regles.png)

| Fichier | Portée |
| --- | --- |
| `/etc/pve/firewall/cluster.fw` | Tout le cluster |
| `/etc/pve/nodes/<nœud>/host.fw` | Un nœud (complète ou remplace les règles du cluster) |
| `/etc/pve/firewall/<VMID>.fw` | Une VM ou un conteneur |

Ces fichiers contiennent des paires `clé: valeur`, regroupées en **sections** dont le nom est entre crochets. Les lignes vides et celles qui commencent par `#` sont ignorées.

Sections de `cluster.fw` :

| Section | Contenu |
| --- | --- |
| `[OPTIONS]` | Options du pare-feu |
| `[RULES]` | Règles appliquées à tous les nœuds |
| `[IPSET <nom>]` | Ensembles d'adresses IP |
| `[GROUP <nom>]` | Groupes de sécurité |
| `[ALIASES]` | Alias d'adresses |

### 🔛 Activer le pare-feu

Le pare-feu est **désactivé par défaut**. Il s'active au niveau du **cluster** :

```text
[OPTIONS]
# activer le pare-feu (réglage du cluster, désactivé par défaut)
enable: 1
```

> ⚠️ **Attention :** une fois le pare-feu activé, **tout le trafic vers les nœuds est bloqué**, sauf l'interface web (**8006**) et **SSH** (**22**) depuis le réseau local. On vérifie l'accès d'administration **avant** de l'activer sur un serveur distant.

Pour une VM ou un conteneur, le pare-feu doit être activé **à deux endroits** : dans les options du pare-feu de l'invité, **et** sur chaque carte réseau concernée (case **Firewall**, ou `firewall=1` dans `net0`).

## <RdIcon name="list-checks" /> Les règles

Une règle se compose d'une **direction** (`IN` ou `OUT`), d'une **action** (`ACCEPT`, `DROP` ou `REJECT`) et d'options. Une **macro** remplace un ensemble de règles prédéfinies pour un service (`SSH`, `HTTP`, `DNS`…). Une règle précédée de `|` est **désactivée**.

```text
[RULES]
DIRECTION ACTION [OPTIONS]
|DIRECTION ACTION [OPTIONS]        # règle désactivée
DIRECTION MACRO(ACTION) [OPTIONS]  # macro prédéfinie
```

- **`DROP`** jette le paquet sans répondre ;
- **`REJECT`** le refuse en renvoyant une erreur à l'émetteur.

![Ajout d'une règle de pare-feu](../img/pare-feu-ajout-regle.png)

| Option | Rôle |
| --- | --- |
| `-source` / `-dest` | Adresse source / destination : une IP, un ensemble (`+nom`), un alias, une plage (`10.0.0.1-10.0.0.10`) ou une liste séparée par des virgules (sans mélanger IPv4 et IPv6) |
| `-sport` / `-dport` | Port source / destination TCP ou UDP : nom de service, numéro, plage (`80:85`) ou liste |
| `-p` (*proto*) | Protocole : `tcp`, `udp`… ou numéro défini dans `/etc/protocols` |
| `-icmp-type` | Type ICMP, si le protocole est `icmp` ou `icmpv6` |
| `-i` (*iface*) | Interface : `net0`, `net1`… pour un invité, nom d'interface pour un hôte |
| `-log` | Niveau de journalisation de la règle |

📟 **Exemples** :

```text
[RULES]
IN SSH(ACCEPT) -i net0
IN SSH(ACCEPT) -i net0 # un commentaire
IN SSH(ACCEPT) -i net0 -source 192.168.2.192             # SSH depuis une seule IP
IN SSH(ACCEPT) -i net0 -source 10.0.0.1-10.0.0.10        # SSH depuis une plage d'IP
IN SSH(ACCEPT) -i net0 -source 10.0.0.1,10.0.0.2,10.0.0.3 # SSH depuis une liste d'IP
IN SSH(ACCEPT) -i net0 -source +mongroupeip              # SSH depuis l'ensemble d'IP mongroupeip
IN SSH(ACCEPT) -i net0 -source monaliasserveur           # SSH depuis l'alias monaliasserveur
|IN SSH(ACCEPT) -i net0                                  # règle désactivée

IN DROP     # refuser tous les paquets entrants
OUT ACCEPT  # accepter tous les paquets sortants
```

### 🪖 Les groupes de sécurité

Un **groupe de sécurité** est un ensemble de règles défini au niveau du cluster, réutilisable dans plusieurs VM. Par exemple, un groupe `webserver` qui ouvre HTTP et HTTPS :

```text
# /etc/pve/firewall/cluster.fw

[GROUP webserver]
IN  ACCEPT -p tcp -dport 80
IN  ACCEPT -p tcp -dport 443
```

On l'applique ensuite à une VM :

```text
# /etc/pve/firewall/<VMID>.fw

[RULES]
GROUP webserver
```

### 🔢 Les alias

Un **alias** associe un **nom** à une adresse IP ou à un réseau. On l'utilise ensuite dans les ensembles d'IP et dans les options `-source` / `-dest`.

L'alias **`local_network`** est défini automatiquement : il sert aux règles qui autorisent la communication du cluster (**Corosync**, **API**, **SSH**).

```text
# pve-firewall localnet
local hostname: example
local IP address: 192.168.2.100
network auto detect: 192.168.0.0/20
using detected local_network: 192.168.0.0/20
```

On peut le redéfinir, par exemple pour un hôte unique sur un réseau public :

```text
# /etc/pve/firewall/cluster.fw
[ALIASES]
local_network 1.2.3.4 # n'utiliser que cette adresse
```

### 🎾 Les ensembles d'IP (IP sets)

Un **IP set** regroupe des hôtes et des réseaux, que l'on désigne dans les règles par **`+nom`** :

```text
IN HTTP(ACCEPT) -source +management
```

**L'ensemble `management`** est réservé au pare-feu des **hôtes**. Il liste les machines autorisées à **administrer** Proxmox (interface web, VNC, SPICE, SSH). Le réseau du cluster (alias `cluster_network`) y est ajouté automatiquement pour la communication entre nœuds.

```text
# /etc/pve/firewall/cluster.fw

[IPSET management]
192.168.2.10
192.168.2.10/24
```

**Les ensembles `ipfilter-net*`** s'attachent aux cartes réseau des VM, et protègent contre l'**usurpation d'adresse IP** (*IP spoofing*) : le trafic sortant dont l'adresse source ne figure pas dans l'ensemble est rejeté. Pour les conteneurs, les adresses configurées y sont ajoutées automatiquement, ainsi que, pour tous les invités, l'adresse IPv6 *link-local* utilisée par la découverte de voisins.

```text
# /etc/pve/firewall/<VMID>.fw

[IPSET ipfilter-net0] # seules ces IP sont autorisées sur net0
192.168.2.10
```

> 📖 ***Bon à savoir*** 
>
> L'option **ipfilter** doit être activée dans les options du pare-feu de la VM pour que ces ensembles soient appliqués.

## <RdIcon name="settings-2" /> Services, commandes et règles par défaut

### ♨️ Services et commandes

Deux services tournent sur chaque nœud :

- **`pve-firewall`** : génère et applique les règles iptables ;
- **`pvefw-logger`** : collecte les journaux du pare-feu (démon NFLOG).

```bash
pve-firewall start
pve-firewall stop
pve-firewall status     # compile les règles et signale les erreurs de configuration
iptables-save           # afficher les règles iptables réellement appliquées
```

La sortie d'`iptables-save` figure aussi dans le **rapport système** (`pvereport`).

### 🧱 Le comportement par défaut

**Pour les nœuds** (trafic entrant et sortant du datacenter bloqué par défaut), le trafic suivant reste **toujours autorisé** :

- l'interface de bouclage et les connexions déjà établies ;
- le protocole **IGMP** ;
- depuis les hôtes de l'ensemble `management` : **8006** (interface web), **5900-5999** (VNC), **3128** (proxy SPICE) et **22** (SSH) ;
- dans le réseau du cluster : **UDP 5405-5412** (Corosync) et le multicast ;
- l'**ICMP** de types 3, 4 et 11 (destination injoignable, *source quench*, délai dépassé).

Le trafic suivant est **bloqué sans être journalisé**, pour ne pas noyer les journaux :

- les connexions TCP invalides ;
- le broadcast, le multicast et l'anycast qui ne concernent pas Corosync ;
- les ports Windows et anciens protocoles : TCP 43, TCP/UDP 135, 139, 445, UDP 137-139, UDP 1900 (SSDP) ;
- le trafic UDP depuis le port source 53, et depuis le port 137 vers les ports 1024-65535.

Le reste est bloqué selon la configuration, et journalisé si la journalisation est activée.

**Pour les VM et conteneurs** (entrant et sortant bloqués par défaut), restent autorisés le **DHCP**, la **découverte de voisins** IPv6 (NDP) et les **annonces de routeur**, ainsi que le trafic conforme au filtrage MAC/IP s'il est configuré.

### 📰 La journalisation

La journalisation du trafic filtré est **désactivée par défaut**. On l'active en choisissant un niveau de journal dans **Firewall → Options** (pour l'hôte comme pour les invités), et on consulte le résultat dans **Firewall → Log**.

Le niveau ne change pas la **quantité** de trafic journalisé : il ajoute un **LOGID** en préfixe de chaque ligne, pour faciliter le filtrage.

| Niveau | LOGID | Signification |
| --- | --- | --- |
| `nolog` | — | Pas de journalisation |
| `emerg` | 0 | Urgence |
| `alert` | 1 | Action immédiate requise |
| `crit` | 2 | Critique |
| `err` | 3 | Erreur |
| `warning` | 4 | Avertissement |
| `notice` | 5 | Normal mais significatif |
| `info` | 6 | Information |
| `debug` | 7 | Débogage |

Format d'une ligne de journal (pour le pare-feu de l'hôte, `VMID` vaut `0`) :

```text
VMID LOGID CHAIN TIMESTAMP POLICY: PACKET_DETAILS
```

Chaque règle peut aussi avoir **son propre** niveau de journal, avec l'option `-log` :

```text
IN REJECT -p icmp -log nolog   # pas de journal
IN REJECT -p icmp              # identique : pas de journal par défaut
IN REJECT -p icmp -log debug   # journalisée au niveau debug
```

### 🛳️ Les ports utilisés par Proxmox VE

| Service | Port |
| --- | --- |
| Interface web | **8006** (TCP, HTTPS) |
| Consoles VNC | **5900-5999** (TCP) |
| Proxy SPICE | **3128** (TCP) |
| SSH | **22** (TCP) |
| rpcbind | **111** (UDP) |
| sendmail | **25** (TCP, sortant) |
| Corosync (cluster) | **5405-5412** (UDP) |
| Migration à chaud | **60000-60050** (TCP) |

## <RdIcon name="refresh-cw" /> Les mises à jour

Les mises à jour sont indispensables :

- **Sécurité** : elles corrigent les vulnérabilités connues. Un système non mis à jour reste exposé à des attaques documentées.
- **Stabilité** : elles corrigent bugs et problèmes de performance.
- **Fonctionnalités** : elles apportent les nouveautés de Proxmox VE.
- **Compatibilité** : elles prennent en charge les nouveaux systèmes invités et améliorent les pilotes.
- **Performances** : elles optimisent l'utilisation des ressources.

Elles s'installent depuis l'interface (**Nœud → Updates**) ou en ligne de commande :

```bash
apt-get update
apt-get dist-upgrade
```

> ⚠️ **Attention :** sur Proxmox, on utilise **`dist-upgrade`** (ou `full-upgrade`), jamais un simple `apt-get upgrade`, qui peut laisser le système dans un état incohérent en refusant de nouvelles dépendances.

### 📦 Les dépôts

| Dépôt | Usage |
| --- | --- |
| **Enterprise** | Paquets les plus testés, réservé aux abonnés. Activé par défaut |
| **No-Subscription** | Gratuit, mis à jour plus tôt : pour les labos et les environnements sans abonnement |

Sans abonnement, on désactive le dépôt Enterprise et on active **No-Subscription**, dans **Nœud → Updates → Repositories**. Les mises à niveau **majeures** (passage à une nouvelle version de Proxmox VE) suivent une procédure dédiée, annoncée sur le forum officiel.

Les mises à jour du **firmware** (BIOS, contrôleurs, cartes réseau) sont tout aussi importantes pour la fiabilité et la sécurité du serveur.

## <RdIcon name="thumbs-up" /> Bonnes pratiques de sécurité

- **Mises à jour régulières** : Proxmox VE, mais aussi les VM et conteneurs.
- **Pare-feu** : l'activer et filtrer au niveau du cluster, des nœuds et des invités.
- **Authentification forte** : activer la **2FA** pour l'interface web, utiliser des **jetons API** aux droits limités pour l'automatisation (voir [Utilisateurs et permissions](./utilisateurs)).
- **Réseau d'administration isolé** : séparer le trafic de gestion (interface web, Corosync, SSH) du trafic des invités, avec des **VLAN** ou des réseaux dédiés.
- **Accès limité** : n'exposer l'interface web qu'au réseau d'administration, ou via un **VPN** ; restreindre l'ensemble `management`.
- **Stockage chiffré** : chiffrer les données sensibles (**LUKS**, chiffrement natif ZFS) et les sauvegardes (chiffrement côté client de PBS).
- **Supervision** : détecter les activités suspectes (SNMP, scripts, outils de supervision).
- **Sauvegardes** : définir une stratégie et **tester régulièrement** le plan de reprise (voir [Sauvegarde et restauration](./sauvegarde)).
- **Conteneurs isolés** : utiliser des conteneurs LXC **non privilégiés** autant que possible (voir [LXC](../lxc)).

## <RdIcon name="activity" /> Supervision et dépannage

![Tableau de bord du datacenter : santé du cluster, invités et ressources](../img/tableau-de-bord.png)

La **supervision** maintient l'environnement en bonne santé et permet d'agir **avant** qu'un problème devienne critique.

### 🔭 Pourquoi superviser ?

- **Prévenir les pannes** : détecter les anomalies en amont et réduire les interruptions.
- **Optimiser les ressources** : ajuster la configuration pour une meilleure efficacité.
- **Détecter les anomalies** : repérer les comportements suspects et les menaces.
- **Planifier la capacité** : anticiper les besoins à partir des tendances.

### 🛠️ Comment superviser ?

- **Outils intégrés** : tableau de bord, graphiques par nœud et par invité, journal des tâches, consoles, journaux système (**Nœud → System → Syslog**).
- **Solutions externes** : **Zabbix**, **Nagios**, **Prometheus**, pour une supervision approfondie et des alertes.
- **Export de métriques** : via **SNMP**, l'**API REST**, ou un **serveur de métriques** (InfluxDB, Graphite) déclaré dans **Datacenter → Metric Server**.

### 🩺 Le rôle de la supervision dans le dépannage

- **Identification rapide** : les alertes en temps réel réduisent le temps de réaction.
- **Analyse des tendances** : l'historique aide à trouver la **cause** d'un problème, pas seulement ses symptômes.
- **Validation des correctifs** : les métriques confirment que l'action corrective a fonctionné.

Pour la méthode générale de diagnostic, voir le cours [Troubleshooting](/environnement/linux/admin/troubleshoot).

## <RdIcon name="clipboard-check" /> À retenir

- Le **pare-feu** de Proxmox VE se configure au niveau **cluster** (`cluster.fw`), **nœud** (`host.fw`) et **invité** (`<VMID>.fw`). Il est désactivé par défaut et, une fois activé, ne laisse passer vers les nœuds que l'interface web (8006) et SSH (22) depuis le réseau local.
- Une règle = **direction** (`IN`/`OUT`) + **action** (`ACCEPT`/`DROP`/`REJECT`) + options ; macros, **groupes de sécurité**, **alias** et **IP sets** (`+nom`) simplifient l'écriture.
- Ports clés : **8006** (web), **22** (SSH), **5900-5999** (VNC), **3128** (SPICE), **5405-5412/UDP** (Corosync), **60000-60050** (migration).
- Mises à jour avec **`apt-get dist-upgrade`**, en choisissant le bon dépôt (Enterprise ou No-Subscription).
- Bonnes pratiques : 2FA, réseau d'administration isolé, chiffrement, sauvegardes testées, conteneurs non privilégiés, supervision.
