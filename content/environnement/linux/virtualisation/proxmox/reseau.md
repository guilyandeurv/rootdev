---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="network" /> Réseau et SDN
<ais />

## <RdIcon name="cable" /> Le réseau de base : les ponts Linux

À l'installation, Proxmox VE crée un **pont Linux** nommé **`vmbr0`**, qui englobe la carte réseau physique et porte l'adresse IP de l'hôte. Les VM et conteneurs qui s'y rattachent se retrouvent sur le **même réseau** que l'hôte, comme des machines physiques (l'équivalent du mode « pont » de VirtualBox).

La configuration se trouve dans `/etc/network/interfaces` (et dans l'interface web, **Nœud → System → Network**) :

```text
auto lo
iface lo inet loopback

iface enp1s0 inet manual

auto vmbr0
iface vmbr0 inet static
        address 192.168.1.10/24
        gateway 192.168.1.1
        bridge-ports enp1s0
        bridge-stp off
        bridge-fd 0
```

- **`enp1s0`** : la carte physique, sans adresse IP ;
- **`vmbr0`** : le pont, qui porte l'adresse de l'hôte et relie les invités au réseau ;
- **`bridge-ports`** : les cartes physiques membres du pont.

📟 **VLAN** : en ajoutant `bridge-vlan-aware yes` au pont, on peut ensuite attribuer un **tag VLAN** à chaque carte réseau virtuelle, directement dans la configuration de la VM :

```bash
qm set 100 --net0 virtio,bridge=vmbr0,tag=10
```

Proxmox utilise **ifupdown2**, qui applique les modifications **sans redémarrer** le nœud (bouton **Apply Configuration**, ou `ifreload -a`).

> ⚠️ **Attention :** une erreur dans la configuration de `vmbr0` coupe l'accès à l'interface web et au SSH. Sur un serveur distant, on garde toujours un accès console (IPMI, iDRAC, iLO) avant de modifier le réseau.

Pour des besoins plus avancés (réseaux isolés, réseaux multi-nœuds, multi-locataires), Proxmox VE propose le **SDN**.

## <RdIcon name="workflow" /> Le réseau défini par logiciel (SDN)

Le **SDN** *(Software-Defined Networking)* de Proxmox VE permet de créer des **zones** et des **réseaux virtuels** depuis l'interface, au niveau du **datacenter**. Il simplifie les configurations réseau avancées et la **multi-location** (*multitenancy*) : plusieurs clients ou équipes isolés sur la même infrastructure.

La configuration s'organise en trois niveaux :

```text
Zone          ← aire réseau isolée (simple, VLAN, VXLAN, EVPN…)
 └── VNet     ← réseau virtuel, vu comme un pont sur chaque nœud
      └── Subnet   ← plage d'adresses IP (CIDR), passerelle, DHCP
```

- Une **zone** est une aire réseau virtuellement isolée ;
- un **VNet** est un réseau virtuel dans une zone ;
- un **sous-réseau** (*subnet*) est une plage d'adresses IP dans un VNet.

Une fois la configuration appliquée, chaque VNet apparaît comme un **pont Linux sur chaque nœud** : on y rattache les VM et les conteneurs comme à `vmbr0`.

### 📥 Installation

Depuis **Proxmox VE 8.1**, les paquets SDN sont installés par défaut. Sur les versions antérieures, il faut :

1. installer le paquet `libpve-network-perl` sur chaque nœud :

    ```bash
    apt update
    apt install libpve-network-perl
    ```

2. vérifier qu'**ifupdown2** est présent (inclus depuis la version 7.0) ;
3. ajouter cette ligne à la fin de `/etc/network/interfaces`, sur tous les nœuds :

    ```text
    source /etc/network/interfaces.d/*
    ```

Deux composants **optionnels** complètent le SDN :

- **DHCP pour l'IPAM**, avec `dnsmasq` :

    ```bash
    apt update
    apt install dnsmasq
    # désactiver l'instance par défaut, le SDN lance les siennes
    systemctl disable --now dnsmasq
    ```

- **Routage avancé** (zones EVPN), avec **FRRouting** :

    ```bash
    apt update
    apt install frr-pythontools
    ```

### ☀️ Aperçu de la configuration

Le SDN se configure dans **Datacenter → SDN** :

![Le menu SDN dans l'interface de Proxmox VE](../img/sdn-menu.png)

| Section | Rôle |
| --- | --- |
| **SDN** | Vue d'ensemble et **application** des changements au cluster |
| **Zones** | Gestion des aires réseau isolées |
| **VNets** | Création des réseaux virtuels et de leurs sous-réseaux |
| **Options → Contrôleurs** | Routage pour les zones avancées (EVPN, BGP) |
| **Options → DHCP** | Attribution automatique d'adresses IP aux invités |
| **IPAM** | Gestion des adresses IP *(IP Address Management)* |
| **Options → DNS** | Enregistrement des noms et adresses IP des invités |

### 🧑‍💻 Fonctionnement interne

Le SDN s'appuie uniquement sur les **fonctionnalités réseau standard de Linux**, pour éviter les dépendances externes et les points de défaillance.

- La configuration est stockée dans **`/etc/pve/sdn`**, partagé avec tous les nœuds, puis traduite pour les outils sous-jacents (`ifupdown2`, `frr`).
- Les modifications sont d'abord **en attente**, puis **appliquées ensemble** depuis le panneau SDN : le déploiement est **atomique**.
- L'état appliqué est conservé dans les fichiers `.running-config` et `.version`.

## <RdIcon name="layout-grid" /> Les zones

Une **zone** est un réseau virtuellement isolé. On peut la limiter à certains nœuds et lui associer des permissions, pour restreindre son utilisation à certains utilisateurs.

| Type de zone | Technologie | Portée |
| --- | --- | --- |
| **Simple** | Pont isolé, avec routage et NAT optionnels | Local à **chaque nœud** |
| **VLAN** | Marquage VLAN 802.1Q classique | Entre nœuds, via le réseau physique |
| **QinQ** | VLAN empilés (802.1ad) | Entre nœuds |
| **VXLAN** | Réseau de couche 2 encapsulé dans de l'UDP | Entre nœuds, au-dessus de n'importe quel réseau IP |
| **EVPN** | VXLAN + BGP, pour du routage de couche 3 | Entre nœuds et entre clusters |

### ©️ Options communes

| Option | Rôle |
| --- | --- |
| **Nodes** | Nœuds sur lesquels la zone et ses VNets sont déployés |
| **IPAM** | Outil de gestion des adresses IP (par défaut `pve`) |
| **DNS** / **ReverseDNS** | Serveurs DNS à mettre à jour *(facultatif)* |
| **DNSZone** | Domaine DNS dans lequel enregistrer les noms d'hôte *(facultatif)* |

### 1️⃣ Zone simple

Le plugin le plus basique : il crée un pont **isolé**, relié à aucune carte physique. Le trafic des invités reste **local à chaque nœud**.

![Création d'une zone simple](../img/sdn-zone-simple.png)

### 2️⃣ Zone VLAN

Le plugin VLAN s'appuie sur un pont existant (Linux ou OVS) relié au réseau physique. Il isole les réseaux par **tag VLAN**, défini dans chaque VNet, ce qui permet aux invités de **communiquer entre nœuds**.

- **Bridge** : pont local préconfiguré sur chaque nœud (ex. `vmbr0`).

### 3️⃣ Zone QinQ

**QinQ** empile **deux tags VLAN** : la zone définit le tag extérieur (**VLAN de service**), chaque VNet définit le tag intérieur.

- **Bridge** : pont local *VLAN-aware* préconfiguré sur chaque nœud ;
- **Service VLAN** : tag VLAN extérieur de la zone ;
- **Service VLAN Protocol** : 802.1q (par défaut) ou 802.1ad ;
- **MTU** : le double tag ajoute **4 octets**. Avec une MTU physique de 1500, on réduit celle des invités à **1496**.

### 4️⃣ Zone VXLAN

**VXLAN** crée un **tunnel** (*overlay*) au-dessus d'un réseau IP existant (*underlay*) : les trames Ethernet des invités sont encapsulées dans des datagrammes **UDP** (port **4789**). Les nœuds peuvent ainsi partager un réseau de couche 2 même s'ils sont dans des réseaux IP différents.

> 📖 ***Overlay*** 
>
> Un réseau **overlay** est une couche réseau virtuelle construite au-dessus du réseau physique, grâce à l'encapsulation. Comme l'encapsulation VXLAN ajoute **50 octets**, on réduit la MTU des invités à **1450** sur un réseau physique à 1500.

### 5️⃣ Zone EVPN

La zone **EVPN** combine VXLAN et le protocole de routage **BGP** pour créer un réseau de **couche 3 routable**, y compris entre plusieurs clusters.

- Un VNet EVPN peut avoir une adresse IP et MAC **anycast** : la même adresse de passerelle existe sur chaque nœud, et l'invité l'utilise où qu'il se trouve.
- Le routage entre VNets de zones différentes passe par une interface **VRF**.

| Option | Rôle |
| --- | --- |
| **VRF VXLAN ID** | Identifiant VXLAN du routage entre VNets (différent de ceux des VNets) |
| **Controller** | Contrôleur EVPN de la zone |
| **VNet MAC Address** | Adresse MAC anycast des VNets (générée si absente) |
| **Exit Nodes** | Nœuds qui servent de passerelle entre le réseau EVPN et le réseau réel |

## <RdIcon name="waypoints" /> VNets et sous-réseaux

### 🔠 Les VNets

Un **VNet** est un réseau virtuel. Une fois créé et appliqué, il apparaît comme une **interface locale sur chaque nœud** de la zone : pour y connecter un invité, il suffit de choisir ce VNet comme pont de sa carte réseau.

![Création d'un VNet](../img/sdn-vnet.png)

| Option | Rôle |
| --- | --- |
| **Name** (ID) | Identifiant unique, **8 caractères au maximum** |
| **Alias** | Description *(facultatif)* |
| **Zone** | Zone à laquelle il appartient |
| **Tag** | Numéro de VLAN ou de VXLAN, unique |
| **VLAN Aware** | Permet de configurer des VLAN depuis l'invité |

### ⬇️ Les sous-réseaux

Un **sous-réseau** est une plage d'adresses IP notée en **CIDR**. Un VNet peut en contenir plusieurs. Ils servent à :

- limiter les adresses IP utilisables sur un VNet ;
- définir routes et passerelles dans les zones de couche 3 ;
- activer le **SNAT** dans les zones de couche 3 ;
- attribuer automatiquement des adresses via l'**IPAM** ;
- enregistrer les invités dans le **DNS**.

![Création d'un sous-réseau](../img/sdn-subnet.png)

| Option | Rôle |
| --- | --- |
| **Subnet** | Adresse CIDR (ex. `10.0.1.0/24`) |
| **Gateway** | Passerelle par défaut, portée par le VNet sur chaque nœud (zones de couche 3) |
| **SNAT** | NAT source : les invités sortent vers l'extérieur avec l'adresse du nœud *(facultatif)* |
| **DNS Zone Prefix** | Préfixe ajouté aux enregistrements DNS *(facultatif)* |

### 🅿️ Le DHCP automatique

Le plugin DHCP déploie automatiquement un serveur DHCP (**dnsmasq**) pour une zone. Quand on ajoute une carte réseau à une VM ou un conteneur, une adresse lui est réservée dans l'**IPAM** ; au démarrage, la correspondance MAC → IP est transmise au serveur DHCP. À la suppression de l'interface ou de l'invité, les entrées IPAM et DHCP sont supprimées.

**Mise en place :**

1. activer le DHCP de la zone : **Zones → Edit → Advanced → DHCP** ;
2. définir les plages DHCP du sous-réseau, dans l'onglet **DHCP Ranges** :

![Plages DHCP d'un sous-réseau](../img/sdn-dhcp.png)

Ou en ligne de commande :

```bash
pvesh set /cluster/sdn/vnets/<vnet>/subnets/<subnet> \
  -dhcp-range start-address=10.0.1.100,end-address=10.0.1.200 \
  -dhcp-range start-address=10.0.2.100,end-address=10.0.2.200
```

> ⚠️ **Attention :** le sous-réseau doit avoir une **passerelle**, sinon le DHCP automatique ne fonctionne pas. Le serveur n'attribue que des adresses comprises dans les plages définies, et `dnsmasq` doit être installé.

## <RdIcon name="flask-conical" /> Exemples de configuration

### 🏧 Zone simple : un réseau privé sur un nœud

**Objectif** : faire communiquer deux VM d'un **même nœud** sur un réseau isolé.

1. Créer une zone **simple** nommée `simple`.
2. Ajouter un VNet `vnet1` dans cette zone.
3. Créer un sous-réseau avec une passerelle (et le SNAT si les VM doivent sortir).
4. Appliquer la configuration, puis rattacher la carte réseau des VM au pont `vnet1`.

Configuration réseau des deux VM (Debian, `/etc/network/interfaces`) :

```text
# VM 1
allow-hotplug ens19
iface ens19 inet static
        address 10.0.1.14/24

# VM 2
allow-hotplug ens19
iface ens19 inet static
        address 10.0.1.15/24
```

> 💡 Les VM ne communiquent que si elles sont sur le **même nœud** : une zone simple ne sort pas de l'hôte.

### 🚰 NAT source : donner accès à Internet

Pour que les VM d'une zone simple puissent **sortir** du réseau isolé, on active le **SNAT** sur le sous-réseau :

- Subnet : `172.16.0.0/24`
- Gateway : `172.16.0.1`
- SNAT : coché

Le nœud prend l'adresse `172.16.0.1` sur ce réseau et sert de **passerelle NAT**. Les VM reçoivent une adresse statique dans la plage, avec `172.16.0.1` comme passerelle.

### 🔲 Zone VLAN : un réseau isolé entre plusieurs nœuds

**Objectif** : faire communiquer des VM situées sur des **nœuds différents**, sur un réseau isolé par VLAN.

1. Créer une zone VLAN `myvlanzone`, avec le pont `vmbr0`.
2. Créer un VNet `myvnet1` dans cette zone, avec le tag **10**.
3. Appliquer la configuration depuis le panneau **SDN**.
4. Créer une VM sur **nœud 1** et une VM sur **nœud 2**, toutes deux rattachées à `myvnet1`.

```text
# VM 1 (nœud 1)
auto eth0
iface eth0 inet static
        address 10.0.3.100/24

# VM 2 (nœud 2)
auto eth0
iface eth0 inet static
        address 10.0.3.101/24
```

Les deux VM communiquent à travers le réseau physique, dans le VLAN 10. Le switch physique doit laisser passer ce VLAN (port en mode *trunk*).

## <RdIcon name="clipboard-check" /> À retenir

- Par défaut, les invités se rattachent au pont Linux **`vmbr0`**, configuré dans `/etc/network/interfaces`. Un pont *VLAN-aware* permet de tagger chaque carte virtuelle.
- Le **SDN** organise le réseau en **zones** → **VNets** → **sous-réseaux**, configurés au niveau du datacenter, stockés dans `/etc/pve/sdn` et appliqués en une fois.
- Zones : **simple** (locale au nœud), **VLAN** et **QinQ** (entre nœuds par tags), **VXLAN** (tunnel UDP 4789), **EVPN** (VXLAN + BGP, couche 3).
- Les sous-réseaux définissent passerelle, **SNAT**, **DHCP** (dnsmasq) et intégration **IPAM** / DNS.
