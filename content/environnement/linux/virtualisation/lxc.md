---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="container" /> LXC
<ais />

## <RdIcon name="compass" /> Qu'est-ce que LXC ?

**LXC** *(LinuX Containers)* est une technologie de **conteneurisation** intégrée à Linux. Un conteneur LXC exécute un **système Linux complet** (init, services, utilisateurs, réseau) isolé du reste de la machine, mais **sans émuler de matériel** : il utilise directement le noyau et les ressources du système hôte.

> 📖 ***Rappel*** 
> 
> Les notions de base de la virtualisation sont présentées dans le cours [Virtualisation](/environnement/virtualisation), et la virtualisation complète sous Linux dans le cours [KVM](./kvm).

### 🆚 Machine virtuelle ou conteneur ?

![Comparaison entre l'architecture d'une machine virtuelle et celle d'un conteneur](./img/vm-vs-conteneur.png)

- Une **machine virtuelle** embarque son **propre système d'exploitation**, au-dessus d'un hyperviseur qui émule le matériel.
- Un **conteneur** ne contient que les applications et leurs bibliothèques : tous les conteneurs **partagent le noyau** de l'hôte.

| | **KVM (machine virtuelle)** | **LXC (conteneur)** |
| --- | --- | --- |
| **Noyau** | Chaque VM a le sien | Partagé avec l'hôte |
| **Systèmes invités** | Linux, Windows, BSD… | **Linux uniquement** |
| **Démarrage** | Plusieurs secondes à minutes | Quasi instantané |
| **Empreinte** | Lourde (OS complet, RAM réservée) | Légère (quelques Mo) |
| **Performances** | Proches du natif | Natives |
| **Isolation** | Forte (matérielle) | Plus faible (noyau commun) |
| **Prérequis** | Processeur avec VT-x / AMD-V | Aucun |
| **Cas d'usage** | OS différents, isolation forte, systèmes sensibles | Services Linux légers, densité, environnements de test |

> ✅ **À retenir :** une faille du noyau touche **tous** les conteneurs de l'hôte. Pour héberger un système non fiable ou exposé, on préfère une VM.

### 📦 LXC et Docker

LXC et Docker reposent sur les mêmes mécanismes du noyau, mais n'ont pas le même objectif :

- **LXC** fournit des **conteneurs système** : on y installe une distribution, on s'y connecte, on y gère des services comme sur un petit serveur. Ils sont faits pour durer.
- **Docker** fournit des **conteneurs applicatifs** : une image empaquette **une seule application** et ses dépendances, et le conteneur est jetable et recréé à chaque mise à jour.

::: info 🔍 `lxc-*`, `lxc` et Incus
Les outils `lxc-create`, `lxc-start`… sont les outils **historiques** de LXC, utilisés dans ce cours. La commande `lxc` (sans tiret) appartient à **LXD**, et son successeur communautaire **Incus** : ce sont des gestionnaires plus complets construits au-dessus de LXC. **Proxmox VE** utilise LXC avec son propre outil, `pct`.
:::

## <RdIcon name="layers" /> Comment LXC isole les conteneurs

Un conteneur n'est pas une machine : ce sont des **processus de l'hôte**, que le noyau isole grâce à trois mécanismes complémentaires.

```text
┌───────────────┐ ┌───────────────┐ ┌───────────────┐
│  Conteneur 1  │ │  Conteneur 2  │ │  Conteneur 3  │
└───────┬───────┘ └───────┬───────┘ └───────┬───────┘
┌───────┴─────────────────┴─────────────────┴───────┐
│        Outils de gestion (lxc-*, pct, Incus)      │
└───────┬─────────────────┬─────────────────┬───────┘
┌───────┴─────────────────┴─────────────────┴───────┐
│  Noyau Linux                                      │
│  ┌────────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Namespaces │  │ cgroups  │  │ AppArmor /    │  │
│  │ (ce qu'on  │  │ (ce qu'on│  │ SELinux       │  │
│  │  voit)     │  │ consomme)│  │ (ce qu'on a   │  │
│  └────────────┘  └──────────┘  │  le droit de  │  │
│                                │  faire)       │  │
│                                └───────────────┘  │
└───────────────────────────┬───────────────────────┘
                     Matériel physique
```

### 🪟 Les namespaces : ce qu'un conteneur voit

Un **namespace** est un mécanisme du noyau qui donne à un groupe de processus une **vue cloisonnée** d'une ressource. Plusieurs conteneurs peuvent ainsi exister sur le même hôte en se croyant chacun seul, et utiliser les mêmes ressources en simultané sans conflit.

| Namespace | Ce qu'il isole |
| --- | --- |
| **Mount** (`mnt`) | Les points de montage : chaque conteneur a sa propre arborescence de fichiers |
| **UTS** (`uts`) | Le nom d'hôte et le nom de domaine |
| **PID** (`pid`) | La numérotation des processus : chaque conteneur a son propre PID 1 |
| **Network** (`net`) | Les interfaces, adresses IP, tables de routage et règles de pare-feu |
| **IPC** (`ipc`) | Les communications entre processus (mémoire partagée, files de messages) |
| **User** (`user`) | Les identifiants utilisateurs et groupes (UID / GID) |
| **Cgroup** (`cgroup`) | La vue de la hiérarchie des cgroups |

📌 **Exemple : le namespace PID**

Les namespaces sont **imbriqués**. Un processus du conteneur possède **deux numéros** : un dans le namespace parent (l'hôte), un dans le namespace enfant (le conteneur).

```text
Namespace PID de l'hôte
PID 1 (systemd)
 ├── PID 2
 │    └── PID 4
 └── PID 3
      ├── PID 5
      └── PID 6
           └── ┌─ Namespace PID du conteneur ─────┐
               │ PID 8 sur l'hôte  =  PID 1 ici   │
               │  ├── PID 9  sur l'hôte = PID 2   │
               │  └── PID 10 sur l'hôte = PID 3   │
               └──────────────────────────────────┘
```

Depuis l'hôte, on voit **tous** les processus, conteneurs compris. Depuis le conteneur, on ne voit que les siens, et le premier porte le numéro 1.

> ⚠️ ***Attention : le namespace User***
>
> Un même UID ou PID peut exister dans deux namespaces et désigner des utilisateurs ou processus **différents**. Ainsi, un utilisateur peut être **root dans le conteneur** et **simple utilisateur sans privilège sur l'hôte**. C'est le principe des **conteneurs non privilégiés** (voir plus bas).

Chaque conteneur combine ses namespaces avec une interface réseau virtuelle (`veth`), reliée à un **pont réseau** de l'hôte, et une **image de base** montée comme système de fichiers racine :

```text
        ┌──── Conteneur A ────┐     ┌──── Conteneur B ────┐
        │ PID 1, 2, 3         │     │ PID 1, 2, 3         │
        │ veth0 │ cgroups │ / │     │ / │ cgroups │ veth1 │
        └───┬───────────────┬─┘     └─┬───────────────┬───┘
            │          image de     image de          │
            │           base A       base B           │
            └──────────► pont réseau (lxcbr0) ◄───────┘
```

### ⚖️ Les cgroups : ce qu'un conteneur consomme

Les **cgroups** *(Control Groups)* sont une fonctionnalité du noyau qui permet de **limiter et mesurer** les ressources utilisées par un groupe de processus : CPU, mémoire, entrées/sorties disque, nombre de processus…

Ils garantissent que chaque conteneur reçoit une quantité **contrôlée** de ressources et qu'**aucun ne monopolise** la machine au détriment des autres.

### 🛡️ AppArmor / SELinux : ce qu'un conteneur a le droit de faire

Les modules de sécurité du noyau ajoutent une troisième barrière : même un processus root dans le conteneur se voit **interdire** certaines actions (monter des systèmes de fichiers, écrire dans certaines zones de `/proc` ou `/sys`…).

- **AppArmor** est utilisé par défaut sous **Ubuntu** et **Debian**.
- **SELinux** est utilisé sous **Red Hat**, **Rocky** et **Fedora**.

### 🔐 Conteneurs privilégiés et non privilégiés

| | **Privilégié** | **Non privilégié** |
| --- | --- | --- |
| **root du conteneur** | = root de l'hôte (UID 0) | = un UID sans droit sur l'hôte (ex. 100000) |
| **Si le conteneur est compromis** | L'attaquant peut tenter de s'évader **en tant que root** | Il ne dispose que d'un compte sans privilège sur l'hôte |
| **Usage** | Cas particuliers (accès matériel, NFS…) | **Recommandé par défaut** |

Un conteneur non privilégié repose sur le **namespace User** : les UID 0 à 65535 du conteneur sont décalés vers une plage réservée de l'hôte (par exemple 100000 à 165535).

## <RdIcon name="download" /> Installation sous Ubuntu

📟 **Installer LXC** :

```bash
sudo apt update
sudo apt install lxc
```

📟 **Vérifier que le noyau dispose des fonctionnalités nécessaires** :

```bash
lxc-checkconfig
```

Chaque ligne (namespaces, cgroups…) doit indiquer `enabled`.

📟 **Vérifier le réseau des conteneurs** :

```bash
ip addr show lxcbr0
```

Sous Ubuntu, le service `lxc-net` crée un pont **`lxcbr0`** (`10.0.3.1`) avec un serveur DHCP et du NAT : c'est l'équivalent du réseau `default` de libvirt.

### 📂 Emplacements importants

| Chemin | Contenu |
| --- | --- |
| `/var/lib/lxc/<nom>/config` | Configuration d'un conteneur |
| `/var/lib/lxc/<nom>/rootfs/` | Système de fichiers racine du conteneur |
| `/etc/lxc/default.conf` | Configuration appliquée aux nouveaux conteneurs |
| `/etc/default/lxc-net` | Réglages du pont `lxcbr0` |
| `/var/cache/lxc/` | Images téléchargées |

### 🔐 Créer des conteneurs non privilégiés par défaut

Les conteneurs créés avec `sudo` sont **privilégiés**, sauf si l'on configure un décalage d'identifiants.

1. Réserver une plage d'UID et de GID pour root, dans `/etc/subuid` et `/etc/subgid` :

    ```text
    root:100000:65536
    ```

2. L'appliquer aux nouveaux conteneurs, dans `/etc/lxc/default.conf` :

    ```text
    lxc.idmap = u 0 100000 65536
    lxc.idmap = g 0 100000 65536
    ```

Les fichiers du conteneur appartiennent alors à l'UID `100000` sur l'hôte, et le root du conteneur n'a aucun droit en dehors de lui.

## <RdIcon name="boxes" /> Créer un conteneur

LXC crée les conteneurs à partir de **modèles** *(templates)*. Le modèle `download` récupère une image prête à l'emploi sur le dépôt officiel `images.linuxcontainers.org`.

📟 **Lister les images disponibles** :

```bash
sudo lxc-create -n tmp -t download -- --list
```

📟 **Créer un conteneur Ubuntu 24.04** :

```bash
sudo lxc-create -n web -t download -- -d ubuntu -r noble -a amd64
```

| Option | Rôle |
| --- | --- |
| `-n web` | Nom du conteneur |
| `-t download` | Modèle à utiliser |
| `--` | Sépare les options de `lxc-create` de celles du modèle |
| `-d` / `-r` / `-a` | Distribution, version *(release)* et architecture |

> 📖 ***Bon à savoir*** 
>
> Les images `download` n'ont **pas de mot de passe root** ni de serveur SSH. On entre dans le conteneur avec `lxc-attach`, puis on crée les comptes et on installe les paquets nécessaires.

## <RdIcon name="square-terminal" /> Gérer les conteneurs

### 📌 Cycle de vie

| Commande | Action |
| --- | --- |
| `sudo lxc-ls -f` | Lister les conteneurs avec leur état et leur IP |
| `sudo lxc-start -n web` | Démarrer le conteneur (en arrière-plan) |
| `sudo lxc-attach -n web` | Ouvrir un shell root **dans** le conteneur |
| `sudo lxc-attach -n web -- apt update` | Exécuter une seule commande dans le conteneur |
| `sudo lxc-info -n web` | État, PID, IP, consommation |
| `sudo lxc-stop -n web` | Arrêt propre |
| `sudo lxc-stop -n web -k` | Arrêt **brutal** (*kill*) |
| `sudo lxc-freeze -n web` / `lxc-unfreeze` | Mettre en pause / reprendre |
| `sudo lxc-destroy -n web` | **Supprimer** le conteneur et ses données |

📟 **Démarrer le conteneur avec l'hôte** : ajouter dans `/var/lib/lxc/web/config`

```text
lxc.start.auto = 1
```

### 🔬 Observer l'isolation en pratique

📟 **Depuis le conteneur**, les processus commencent à 1 :

```bash
sudo lxc-attach -n web -- ps -ef
```

📟 **Depuis l'hôte**, les mêmes processus apparaissent avec d'autres numéros :

```bash
sudo lxc-info -n web -p     # PID du processus init du conteneur, vu de l'hôte
ps -ef --forest | less       # les processus du conteneur sont visibles sur l'hôte
```

📟 **Lister les namespaces** de l'hôte :

```bash
sudo lsns
```

**Explication** : On retrouve, pour le processus init du conteneur, un namespace de chaque type (`mnt`, `uts`, `pid`, `net`…) différent de ceux de l'hôte.

## <RdIcon name="gauge" /> Limiter les ressources

Les limites s'appliquent par les **cgroups** (version 2 sur les systèmes récents).

📟 **Limites permanentes**, dans `/var/lib/lxc/web/config` :

```text
# 512 Mo de RAM au maximum
lxc.cgroup2.memory.max = 512M
# 50 % d'un cœur : 50 000 µs de CPU par période de 100 000 µs
lxc.cgroup2.cpu.max = 50000 100000
# Au plus 200 processus
lxc.cgroup2.pids.max = 200
```

Elles s'appliquent au prochain démarrage du conteneur.

📟 **Modifier ou lire une limite à chaud** :

```bash
sudo lxc-cgroup -n web memory.max 1G
sudo lxc-cgroup -n web memory.current
```

## <RdIcon name="network" /> Le réseau des conteneurs

La section réseau de la configuration décrit l'interface virtuelle du conteneur :

```text
lxc.net.0.type = veth
lxc.net.0.link = lxcbr0
lxc.net.0.flags = up
lxc.net.0.hwaddr = 00:16:3e:xx:xx:xx
```

- **`type = veth`** : une paire d'interfaces virtuelles, une côté conteneur (`eth0`), une côté hôte.
- **`link`** : le pont de l'hôte auquel elle est rattachée.

| Besoin | Configuration |
| --- | --- |
| Accès à Internet, conteneur non joignable depuis le LAN | `lxc.net.0.link = lxcbr0` (NAT, par défaut) |
| Conteneur joignable sur le réseau local, comme une machine physique | `lxc.net.0.link = br0`, un pont créé avec Netplan (voir [KVM](./kvm)) |

📟 **Exposer un service** d'un conteneur NAT, par exemple un serveur web sur `10.0.3.50` :

```bash
sudo iptables -t nat -A PREROUTING -i enp1s0 -p tcp --dport 8080 \
  -j DNAT --to-destination 10.0.3.50:80
```

## <RdIcon name="history" /> Snapshots et clonage

📟 **Créer un snapshot** (conteneur arrêté) :

```bash
sudo lxc-stop -n web
sudo lxc-snapshot -n web
```

📟 **Lister, restaurer, supprimer** :

```bash
sudo lxc-snapshot -n web -L
sudo lxc-snapshot -n web -r snap0
sudo lxc-snapshot -n web -d snap0
```

📟 **Cloner un conteneur** :

```bash
sudo lxc-copy -n web -N web2
```

**Explication** : `lxc-copy` copie le système de fichiers et attribue au clone un nouveau nom d'hôte et une nouvelle adresse MAC.

> ⚠️ **Attention : comme pour les VM, un snapshot n'est pas une sauvegarde.** Il est stocké sur le même disque que le conteneur.

## <RdIcon name="server" /> LXC dans Proxmox VE

[Proxmox VE](./proxmox/intro) intègre LXC à côté de KVM. Les conteneurs y sont appelés **CT** et se gèrent depuis l'interface web ou avec l'outil **`pct`** *(Proxmox Container Toolkit)*. Comme les VM, ils sont identifiés par un **numéro** (ex. `200`).

📟 **Télécharger un modèle de conteneur** avec `pveam` :

```bash
pveam update
pveam available --section system        # modèles disponibles
pveam download local debian-12-standard_12.7-1_amd64.tar.zst
pveam list local                         # modèles téléchargés
```

Le nom exact du modèle change avec les versions : on le recopie depuis `pveam available`.

📟 **Créer un conteneur non privilégié** :

```bash
pct create 200 local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst \
  --hostname web \
  --cores 1 --memory 512 --swap 512 \
  --rootfs local-lvm:8 \
  --net0 name=eth0,bridge=vmbr0,ip=dhcp \
  --unprivileged 1 \
  --password
```

📟 **Gérer le conteneur** :

| Commande | Action |
| --- | --- |
| `pct list` | Lister les conteneurs |
| `pct start 200` / `pct shutdown 200` | Démarrer / arrêter proprement |
| `pct enter 200` | Ouvrir un shell dans le conteneur |
| `pct exec 200 -- apt update` | Exécuter une commande |
| `pct config 200` | Afficher la configuration |
| `pct set 200 --memory 1024` | Modifier une ressource |
| `pct snapshot 200 avant-maj` / `pct rollback 200 avant-maj` | Snapshot / retour arrière |
| `pct destroy 200` | Supprimer le conteneur |

La configuration de chaque conteneur est stockée dans `/etc/pve/lxc/<CTID>.conf`. Les sauvegardes et restaurations (`vzdump`, `pct restore`) sont traitées dans [Sauvegarde et restauration](./proxmox/sauvegarde).

> 📖 ***Bon à savoir*** 
>
> Dans l'interface web de Proxmox, la case **Unprivileged container** est cochée par défaut à la création d'un CT. On ne la décoche que pour un besoin précis.

## <RdIcon name="thumbs-up" /> Bonnes pratiques

- **Préférer les conteneurs non privilégiés** : un conteneur compromis n'obtient alors aucun droit sur l'hôte.
- **Réserver LXC aux services Linux** : pour un autre système d'exploitation, un noyau spécifique ou une isolation forte, utiliser une VM.
- **Limiter les ressources** de chaque conteneur (mémoire, CPU, nombre de processus) pour qu'aucun ne pénalise les autres.
- **Laisser AppArmor / SELinux actif** : c'est l'une des trois barrières d'isolation.
- **Maintenir le noyau de l'hôte à jour** : il est partagé par tous les conteneurs, une faille le concernant les expose tous.
- **Sauvegarder** les conteneurs : sous Proxmox avec `vzdump`, ailleurs en archivant `/var/lib/lxc/<nom>/` conteneur arrêté.

## <RdIcon name="clipboard-check" /> À retenir

- **LXC** exécute des **conteneurs système** qui partagent le noyau de l'hôte : légers et rapides, mais limités à Linux et moins isolés qu'une VM.
- L'isolation repose sur trois mécanismes du noyau :
    - les **namespaces** (mount, UTS, PID, network, IPC, user, cgroup) cloisonnent ce que le conteneur **voit** ;
    - les **cgroups** limitent ce qu'il **consomme** ;
    - **AppArmor / SELinux** restreignent ce qu'il a le **droit de faire**.
- Un conteneur **non privilégié** associe son root à un UID sans droit sur l'hôte.
- **Commandes clés** : `lxc-create`, `lxc-ls -f`, `lxc-start`, `lxc-attach`, `lxc-stop`, `lxc-destroy`, `lxc-snapshot`, `lxc-copy`, `lxc-cgroup` ; sous Proxmox, `pveam` et `pct`.
