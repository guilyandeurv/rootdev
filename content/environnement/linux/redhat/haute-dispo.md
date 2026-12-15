---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="heart-pulse" /> Haute disponibilité
<ais />

## <RdIcon name="compass" /> Principes

Un service **hautement disponible** continue de fonctionner quand un serveur tombe en panne. On élimine les **points uniques de défaillance** en doublant chaque élément, et un mécanisme **bascule** automatiquement le service sur un serveur sain.

| Approche | Outil sur RHEL | Principe |
| --- | --- | --- |
| **Cluster de basculement** | Pacemaker + Corosync | Le service tourne sur **un** nœud ; en cas de panne, il est redémarré sur un autre |
| **Adresse IP flottante** | keepalived (VRRP) | Une adresse virtuelle passe d'un serveur à l'autre |
| **Répartition de charge** | HAProxy | Plusieurs serveurs actifs reçoivent le trafic à tour de rôle |

> 📖 ***Bon à savoir*** 
>
> La même logique côté Windows est présentée dans [Cluster de basculement](/environnement/winserv/ha/basculement) et [Equilibrage de la charge réseau](/environnement/winserv/ha/equilibrage).

## <RdIcon name="network" /> Pacemaker et Corosync

Le module **High Availability** de RHEL (abonnement complémentaire, dépôt `highavailability`) fournit :

| Composant | Rôle |
| --- | --- |
| **Corosync** | Communication entre les nœuds : appartenance au cluster, **quorum** |
| **Pacemaker** | Gestionnaire de ressources : décide **où** chaque service tourne, le démarre, le surveille, le déplace |
| **pcs** | Outil de configuration en ligne de commande (et interface web `pcsd`, port 2224) |
| **fence-agents** | Agents de **fencing** (isolement des nœuds défaillants) |

### 🚀 Créer un cluster

Sur **tous** les nœuds :

```bash
subscription-manager repos --enable=rhel-9-for-x86_64-highavailability-rpms
dnf install pcs pacemaker fence-agents-all
firewall-cmd --permanent --add-service=high-availability && firewall-cmd --reload
passwd hacluster                     # même mot de passe sur tous les nœuds
systemctl enable --now pcsd
```

Sur **un** nœud :

```bash
pcs host auth node1.example.com node2.example.com node3.example.com -u hacluster
pcs cluster setup moncluster node1.example.com node2.example.com node3.example.com
pcs cluster start --all
pcs cluster enable --all             # démarrer le cluster au démarrage des nœuds
pcs status
```

### 🧩 Les ressources

Une **ressource** est un élément géré par le cluster : une adresse IP, un système de fichiers, un service. Elle est pilotée par un **agent** (script standard qui sait la démarrer, l'arrêter et la surveiller).

```bash
pcs resource agents ocf:heartbeat         # agents disponibles
pcs resource describe ocf:heartbeat:IPaddr2

# Un serveur web : adresse flottante + Apache, dans un groupe
pcs resource create web-ip ocf:heartbeat:IPaddr2 ip=192.168.10.100 cidr_netmask=24 --group web
pcs resource create web-srv ocf:heartbeat:apache \
  configfile=/etc/httpd/conf/httpd.conf statusurl="http://127.0.0.1/server-status" --group web
pcs status resources
```

Un **groupe** démarre ses ressources **dans l'ordre**, sur le **même nœud**, et les arrête dans l'ordre inverse.

Hors groupe, on exprime les relations par des **contraintes** :

| Contrainte | Exemple |
| --- | --- |
| **Emplacement** (*location*) | `pcs constraint location web prefers node1.example.com=50` |
| **Colocation** | `pcs constraint colocation add web-srv with web-ip INFINITY` |
| **Ordre** | `pcs constraint order web-ip then web-srv` |

```bash
pcs resource move web node2.example.com     # déplacer (crée une contrainte temporaire)
pcs resource clear web                      # retirer cette contrainte
pcs node standby node1.example.com          # vider un nœud pour maintenance
pcs node unstandby node1.example.com
pcs resource cleanup web                    # effacer les échecs après correction
```

### ⚖️ Le quorum

Si le réseau se coupe entre les nœuds, chaque partie pourrait se croire seule et démarrer le service : deux instances écriraient sur les mêmes données (**split-brain**). Le **quorum** l'empêche : seule la partie qui détient **la majorité des votes** continue.

| Nœuds | Majorité | Pannes tolérées |
| --- | --- | --- |
| 2 | 2 | 0 sans mécanisme spécial |
| 3 | 2 | 1 |
| 5 | 3 | 2 |

```bash
pcs quorum status
corosync-quorumtool
```

- On préfère un **nombre impair** de nœuds.
- Un cluster à **deux nœuds** utilise le mode `two_node` de Corosync (activé automatiquement par `pcs`), et s'appuie sur le fencing pour départager.
- Un **quorum device** (`corosync-qnetd`, sur une troisième machine légère) apporte un vote supplémentaire et départage les clusters pairs.

## <RdIcon name="zap-off" /> Le fencing (STONITH)

Quand un nœud ne répond plus, le cluster ne peut pas savoir s'il est **mort** ou seulement **injoignable** (et peut-être encore en train d'écrire sur le stockage partagé). Avant de redémarrer ses ressources ailleurs, il l'**isole** de force : c'est le **fencing**, aussi appelé **STONITH** (*Shoot The Other Node In The Head*).

| Méthode | Agent | Principe |
| --- | --- | --- |
| Carte de gestion | `fence_ipmilan`, `fence_idrac`, `fence_ilo` | Couper l'alimentation du serveur via IPMI, iDRAC, iLO |
| Multiprise pilotable | `fence_apc` | Couper la prise électrique |
| Hyperviseur | `fence_xvm`, `fence_vmware_rest` | Arrêter la VM du nœud (cluster de VM) |
| Stockage | `fence_scsi` | Retirer l'accès au disque partagé |
| Watchdog | **SBD** | Le nœud isolé se redémarre lui-même |

```bash
pcs stonith list
pcs stonith describe fence_ipmilan
pcs stonith create fence-node1 fence_ipmilan \
  ip=10.99.0.11 username=admin password=secret lanplus=1 \
  pcmk_host_list=node1.example.com
pcs stonith create fence-node2 fence_ipmilan \
  ip=10.99.0.12 username=admin password=secret lanplus=1 \
  pcmk_host_list=node2.example.com
pcs property set stonith-enabled=true
pcs stonith fence node2.example.com     # TESTER : le nœud doit redémarrer
```

> ⚠️ **Attention :** **Red Hat ne prend pas en charge** un cluster sans fencing. Sans lui, un nœud injoignable mais vivant peut corrompre les données partagées. Le fencing passe par un **réseau distinct** (réseau de gestion) et se **teste** avant la mise en production.

## <RdIcon name="split" /> keepalived et HAProxy

Pour un service **sans état** (proxy, répartiteur, serveur web), une solution plus légère que Pacemaker suffit souvent.

### 🎈 keepalived : une adresse IP flottante

**keepalived** met en œuvre **VRRP** : plusieurs serveurs se partagent une **adresse IP virtuelle (VIP)**. Le serveur de plus haute priorité la porte ; s'il tombe, un autre la reprend en quelques secondes.

```bash
dnf install keepalived
```

```text
# /etc/keepalived/keepalived.conf sur lb1 (sur lb2 : state BACKUP, priority 100)
vrrp_script chk_haproxy {
    script "/usr/bin/systemctl is-active --quiet haproxy"
    interval 2
    fall 2
}

vrrp_instance VI_WEB {
    state MASTER
    interface enp1s0
    virtual_router_id 51
    priority 150
    advert_int 1
    authentication {
        auth_type PASS
        auth_pass Ch4ng3M3
    }
    virtual_ipaddress {
        192.168.10.100/24
    }
    track_script {
        chk_haproxy
    }
}
```

```bash
firewall-cmd --permanent --add-rich-rule='rule protocol value="vrrp" accept' && firewall-cmd --reload
systemctl enable --now keepalived
ip -br addr show enp1s0       # la VIP apparaît sur le serveur actif
```

Le **`track_script`** fait basculer la VIP si HAProxy s'arrête, même si le serveur reste allumé.

### 🔀 HAProxy : répartir la charge

**HAProxy** reçoit les connexions et les **répartit** entre plusieurs serveurs, en vérifiant leur santé.

```bash
dnf install haproxy
```

```text
# /etc/haproxy/haproxy.cfg (extrait)
frontend web
    bind *:80
    default_backend serveurs_web

backend serveurs_web
    balance roundrobin
    option httpchk GET /sante
    server web1 192.168.10.11:80 check
    server web2 192.168.10.12:80 check
    server web3 192.168.10.13:80 check backup

listen stats
    bind *:8404
    stats enable
    stats uri /stats
```

```bash
haproxy -c -f /etc/haproxy/haproxy.cfg       # vérifier
setsebool -P haproxy_connect_any on          # SELinux : joindre des ports non standard
systemctl enable --now haproxy
```

| Algorithme | Principe |
| --- | --- |
| `roundrobin` | À tour de rôle |
| `leastconn` | Au serveur qui a le moins de connexions |
| `source` | Selon l'adresse du client (le même client va au même serveur) |

**keepalived + HAProxy** : deux répartiteurs, une VIP, plusieurs serveurs web. Plus aucun point unique de défaillance.

```text
                 Clients
                    │
           VIP 192.168.10.100 (keepalived)
            ┌───────┴───────┐
        lb1 (HAProxy)   lb2 (HAProxy, secours)
            └───────┬───────┘
        ┌───────────┼───────────┐
      web1        web2        web3
```

## <RdIcon name="folder-sync" /> NFS en haute disponibilité

Un serveur NFS unique est un point de défaillance pour tous ses clients, y compris pour les **VM** dont les disques y sont stockés. Avec Pacemaker, on construit un NFS **actif/passif** :

1. Un **stockage partagé** (LUN iSCSI ou Fibre Channel) visible des deux nœuds, avec un groupe de volumes LVM.
2. Un **groupe de ressources** Pacemaker, dans l'ordre :

| Ressource | Agent | Rôle |
| --- | --- | --- |
| Volume LVM | `ocf:heartbeat:LVM-activate` | Activer le groupe de volumes sur **un seul** nœud |
| Système de fichiers | `ocf:heartbeat:Filesystem` | Monter le volume |
| Serveur NFS | `ocf:heartbeat:nfsserver` | Démarrer NFS, avec son état stocké sur le volume partagé |
| Export | `ocf:heartbeat:exportfs` | Publier le partage |
| Adresse IP | `ocf:heartbeat:IPaddr2` | L'adresse utilisée par les clients |

En cas de panne, tout le groupe redémarre sur l'autre nœud ; les clients NFS (montés en `hard`) attendent quelques secondes et reprennent. Le **fencing** est indispensable : deux nœuds qui montent le même XFS en même temps le détruisent.

> 💡 Pour un stockage partagé **actif/actif** (plusieurs nœuds qui écrivent en même temps), RHEL propose **GFS2**, un système de fichiers de cluster, avec le module **Resilient Storage**. Ceph est une autre option, distribuée.

## <RdIcon name="clipboard-check" /> À retenir

- **Pacemaker** décide où tournent les ressources, **Corosync** gère la communication et le **quorum** ; on configure avec **`pcs`**.
- Ressources, **groupes** et **contraintes** (emplacement, colocation, ordre) ; `pcs node standby` pour la maintenance.
- Le **quorum** évite le split-brain : nombre impair de nœuds, ou un **quorum device**.
- Le **fencing** (STONITH) est **obligatoire** et se **teste** (`pcs stonith fence`).
- **keepalived** (VRRP) fait flotter une VIP ; **HAProxy** répartit la charge ; ensemble, ils suppriment les points uniques de défaillance.
- NFS hautement disponible : LVM-activate → Filesystem → nfsserver → exportfs → IPaddr2, avec fencing.
