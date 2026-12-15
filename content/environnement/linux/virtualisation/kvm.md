---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="layers" /> KVM
<ais />

## <RdIcon name="compass" /> Qu'est-ce que KVM ?

**KVM** *(Kernel-based Virtual Machine)* est un module du noyau Linux qui transforme une machine Linux en **hyperviseur**. Intégré au noyau depuis 2007, il exploite les extensions de virtualisation matérielle du processeur (**Intel VT-x** ou **AMD-V**) pour exécuter des machines virtuelles avec des performances proches du natif.

> 📖 ***Rappel*** 
> 
> Les notions de base (hyperviseur, hôte, invité, formats de disques, modes réseau) sont présentées dans le cours [Virtualisation](/environnement/virtualisation). Cette page se concentre sur la mise en pratique avec KVM sous Ubuntu.
>
> Pour isoler des services Linux sans faire tourner un système complet, voir les conteneurs [LXC](./lxc). Pour gérer KVM et LXC depuis une interface web, en cluster, voir [Proxmox VE](./proxmox/intro).

### 🧱 La pile de virtualisation KVM

KVM ne travaille jamais seul. On parle en réalité d'une **pile** de trois briques :

- **KVM** : Le module noyau (`kvm`, `kvm_intel` ou `kvm_amd`). Il donne à chaque VM un accès direct au processeur et à la mémoire.
- **QEMU** : L'émulateur qui fournit le **matériel virtuel** de la VM (disques, cartes réseau, écran, USB…). Chaque VM en cours d'exécution est un processus `qemu-system-x86_64` sur l'hôte.
- **libvirt** : La couche de **gestion**. Elle offre une API et des outils uniformes (`virsh`, `virt-install`, `virt-manager`) pour piloter les VM sans manipuler QEMU directement.

### ⁉️ Type 1 ou type 2 ?

KVM est généralement classé comme hyperviseur de **type 1** : il fait partie du noyau, et c'est le noyau Linux lui-même qui joue le rôle d'hyperviseur. Contrairement à VirtualBox, aucune application ne s'intercale entre le matériel et les VM.

### 📌 Pourquoi utiliser KVM ?

- **Gratuit et open source** : Inclus dans toutes les distributions Linux.
- **Performant** : Accélération matérielle et pilotes **virtio** paravirtualisés.
- **Standard de l'industrie** : Base de [**Proxmox VE**](./proxmox/intro), **OpenStack**, **oVirt** et de nombreux clouds publics.
- **Scriptable** : Tout se fait en ligne de commande, et s'automatise facilement (Bash, Ansible).

### 📄 Glossaire libvirt

- **Domaine** : Le nom donné à une machine virtuelle par libvirt.
- **Pool de stockage** : Un emplacement qui contient les disques des VM (par défaut `/var/lib/libvirt/images/`).
- **Volume** : Un disque virtuel stocké dans un pool.
- **Réseau virtuel** : Un commutateur virtuel auquel les VM se connectent (par défaut `default`, en NAT).

## <RdIcon name="cpu" /> Vérifier les prérequis matériels

KVM a besoin d'un processeur qui prend en charge la virtualisation matérielle, **activée dans le BIOS/UEFI**.

📟 **Vérifier les extensions du processeur** :

```bash
grep -E -c '(vmx|svm)' /proc/cpuinfo
```

**Explication** : Compte les cœurs qui annoncent `vmx` (Intel) ou `svm` (AMD). Un résultat de `0` signifie que la virtualisation n'est pas prise en charge, ou qu'elle est désactivée dans le BIOS.

📟 **Tester avec `kvm-ok`** :

```bash
sudo apt install cpu-checker
kvm-ok
```

Le résultat attendu est :

```
INFO: /dev/kvm exists
KVM acceleration can be used
```

📟 **Vérifier que le module est chargé** :

```bash
lsmod | grep kvm
```

On doit voir `kvm` ainsi que `kvm_intel` ou `kvm_amd`.

> 📖 ***Bon à savoir*** 
>
> Pour faire tourner KVM **dans une VM** (par exemple dans VirtualBox ou VMware pour s'entraîner), il faut activer la **virtualisation imbriquée** *(nested virtualization)* dans les paramètres processeur de la VM hôte.

## <RdIcon name="download" /> Installation sous Ubuntu

📟 **Installer les paquets** :

```bash
sudo apt update
sudo apt install qemu-system-x86 libvirt-daemon-system libvirt-clients virtinst
```

- **`qemu-system-x86`** : QEMU avec le support KVM.
- **`libvirt-daemon-system`** : Le démon `libvirtd` et sa configuration système.
- **`libvirt-clients`** : Les outils en ligne de commande, dont `virsh`.
- **`virtinst`** : Les outils `virt-install` et `virt-clone`.

📟 **Autoriser l'utilisateur à gérer les VM** :

```bash
sudo usermod -aG libvirt,kvm $USER
```

**Explication** : Ajoute l'utilisateur courant aux groupes `libvirt` et `kvm`. Il faut **se déconnecter puis se reconnecter** pour que l'appartenance aux groupes soit prise en compte.

📟 **Vérifier le service** :

```bash
sudo systemctl enable --now libvirtd
systemctl status libvirtd
```

📟 **Valider l'installation** :

```bash
virt-host-validate qemu
virsh -c qemu:///system list --all
```

`virt-host-validate` contrôle chaque prérequis (`PASS`, `WARN` ou `FAIL`). `virsh list` doit renvoyer un tableau vide, sans erreur.

> 📖 ***Bon à savoir : `qemu:///system` ou `qemu:///session` ?*** 
>
> Lancé sans `sudo`, `virsh` se connecte par défaut à `qemu:///session`, un espace **propre à l'utilisateur** qui ne voit pas les VM du système. Pour toujours travailler sur les VM système, on ajoute cette ligne à `~/.bashrc` :
>
> ```bash
> export LIBVIRT_DEFAULT_URI=qemu:///system
> ```

### 📂 Emplacements importants

| Chemin | Contenu |
| --- | --- |
| `/etc/libvirt/qemu/` | Définitions XML des VM |
| `/etc/libvirt/qemu/networks/` | Définitions XML des réseaux virtuels |
| `/var/lib/libvirt/images/` | Pool de stockage par défaut (disques, ISO) |
| `/var/log/libvirt/qemu/` | Journaux de chaque VM |

> ⚠️ **Attention : on ne modifie jamais les fichiers XML à la main.** On passe par `virsh edit <vm>`, qui valide la syntaxe et recharge la configuration.

## <RdIcon name="boxes" /> Créer une machine virtuelle

On crée une VM Ubuntu Server à partir d'une image ISO avec `virt-install`.

📟 **Placer l'ISO dans le pool par défaut** :

```bash
sudo mv ubuntu-24.04-live-server-amd64.iso /var/lib/libvirt/images/
```

📟 **Trouver l'identifiant du système invité** :

```bash
sudo apt install libosinfo-bin
osinfo-query os | grep -i ubuntu
```

**Explication** : `--os-variant` indique à libvirt le système invité pour appliquer les bons réglages par défaut (pilotes virtio, horloge, etc.).

📟 **Lancer la création** :

```bash
sudo virt-install \
  --name srv-web \
  --memory 2048 \
  --vcpus 2 \
  --disk size=20,format=qcow2 \
  --cdrom /var/lib/libvirt/images/ubuntu-24.04-live-server-amd64.iso \
  --os-variant ubuntu24.04 \
  --network network=default \
  --graphics vnc,listen=127.0.0.1
```

| Option | Rôle |
| --- | --- |
| `--name` | Nom du domaine |
| `--memory` | Mémoire vive en Mio |
| `--vcpus` | Nombre de processeurs virtuels |
| `--disk size=20,format=qcow2` | Crée un disque QCOW2 de 20 Go dans le pool par défaut |
| `--cdrom` | Image d'installation |
| `--os-variant` | Système invité (optimisations) |
| `--network` | Réseau virtuel de rattachement |
| `--graphics` | Console graphique, ici en VNC accessible uniquement en local |

On suit ensuite l'installation depuis la console graphique, avec `virt-viewer srv-web` ou avec **virt-manager**.

> 📖 ***Bon à savoir*** 
>
> Sur un serveur distant, on peut se connecter à la console VNC à travers un tunnel SSH : `ssh -L 5900:127.0.0.1:5900 user@hyperviseur`, puis ouvrir `localhost:5900` dans un client VNC. Le port exact s'obtient avec `virsh vncdisplay srv-web`.

## <RdIcon name="square-terminal" /> Gérer les VM avec `virsh`

`virsh` est l'outil central de libvirt. Chaque commande prend le **nom** de la VM en argument.

### 📌 Cycle de vie

| Commande | Action |
| --- | --- |
| `virsh list --all` | Lister toutes les VM, allumées ou non |
| `virsh start srv-web` | Démarrer la VM |
| `virsh shutdown srv-web` | Arrêt propre (signal ACPI envoyé à l'invité) |
| `virsh reboot srv-web` | Redémarrer proprement |
| `virsh destroy srv-web` | Arrêt **brutal**, comme couper l'alimentation |
| `virsh suspend srv-web` | Mettre en pause (la VM reste en mémoire) |
| `virsh resume srv-web` | Reprendre après une pause |
| `virsh autostart srv-web` | Démarrer la VM avec l'hôte |
| `virsh autostart --disable srv-web` | Désactiver le démarrage automatique |

> ⚠️ **Attention :** malgré son nom, `virsh destroy` ne supprime pas la VM : il la **coupe** sans arrêt propre. On l'utilise seulement si `shutdown` ne répond pas, car il y a un risque de corruption des données.

### 📌 Informations et configuration

📟 **Afficher les caractéristiques d'une VM** :

```bash
virsh dominfo srv-web
```

📟 **Obtenir l'adresse IP d'une VM** :

```bash
virsh domifaddr srv-web
```

📟 **Modifier la configuration** (mémoire, processeurs, disques…) :

```bash
virsh edit srv-web
```

📟 **Exporter la définition XML** (utile pour une sauvegarde ou une copie) :

```bash
virsh dumpxml srv-web > srv-web.xml
virsh define srv-web.xml
```

**Explication** : `dumpxml` écrit la configuration dans un fichier. `define` recrée la VM à partir de ce fichier.

📟 **Ajuster les ressources** :

```bash
virsh setvcpus srv-web 4 --config --maximum
virsh setvcpus srv-web 4 --config
virsh setmaxmem srv-web 4G --config
virsh setmem srv-web 4G --config
```

**Explication** : L'option `--config` enregistre la modification dans la définition de la VM. Elle s'applique au **prochain démarrage**.

### 📌 Accéder à la console

```bash
virsh console srv-web
```

Pour quitter la console, on utilise `Ctrl` + `]`.

> 📖 ***Bon à savoir*** 
>
> `virsh console` passe par le **port série** de la VM. Sur une VM Linux déjà installée, on active ce port une fois avec `sudo systemctl enable --now serial-getty@ttyS0.service`.

### 📌 Supprimer une VM

```bash
virsh shutdown srv-web
virsh undefine srv-web --remove-all-storage
```

**Explication** : `undefine` supprime la définition de la VM. `--remove-all-storage` supprime aussi ses disques. Sans cette option, les fichiers `.qcow2` restent dans le pool.

## <RdIcon name="hard-drive" /> Gérer le stockage

### 📌 Les pools et volumes

📟 **Lister les pools et leur contenu** :

```bash
virsh pool-list --all
virsh vol-list default
```

📟 **Créer un pool sur un répertoire dédié** (par exemple un second disque monté sur `/data/vms`) :

```bash
virsh pool-define-as vms dir --target /data/vms
virsh pool-build vms
virsh pool-start vms
virsh pool-autostart vms
```

### 📌 Manipuler les disques avec `qemu-img`

`qemu-img` est l'outil de QEMU pour créer, inspecter et convertir des images disque.

📟 **Créer un disque QCOW2 de 10 Go** :

```bash
sudo qemu-img create -f qcow2 /var/lib/libvirt/images/data.qcow2 10G
```

Le format QCOW2 est **dynamique** : le fichier ne grossit qu'au fur et à mesure qu'on écrit dedans.

📟 **Inspecter un disque** :

```bash
sudo qemu-img info /var/lib/libvirt/images/data.qcow2
```

On y lit la **taille virtuelle** (vue par la VM) et la **taille réelle** occupée sur l'hôte.

📟 **Agrandir un disque** (VM éteinte) :

```bash
sudo qemu-img resize /var/lib/libvirt/images/data.qcow2 +5G
```

> ⚠️ **Attention :** l'agrandissement ne concerne que le disque. Il faut ensuite étendre la partition et le système de fichiers **dans** la VM.

📟 **Convertir une image VMware ou VirtualBox** :

```bash
qemu-img convert -f vmdk -O qcow2 ancienne-vm.vmdk nouvelle-vm.qcow2
qemu-img convert -f vdi -O qcow2 ancienne-vm.vdi nouvelle-vm.qcow2
```

**Explication** : `-f` indique le format source, `-O` le format de sortie. C'est la méthode classique pour migrer une VM vers KVM.

### 📌 Ajouter un disque à une VM

```bash
virsh attach-disk srv-web /var/lib/libvirt/images/data.qcow2 vdb \
  --driver qemu --subdriver qcow2 --persistent
```

**Explication** : Attache le disque comme `/dev/vdb` dans la VM. `--persistent` conserve l'ajout après le redémarrage.

## <RdIcon name="network" /> Le réseau des VM

### 📌 Le réseau par défaut (NAT)

À l'installation, libvirt crée un réseau nommé `default` :

- Un pont virtuel `virbr0` sur l'hôte, avec l'adresse `192.168.122.1`.
- Un serveur **DHCP** (dnsmasq) qui distribue des adresses en `192.168.122.0/24`.
- Une traduction d'adresses **NAT** pour l'accès à Internet.

C'est l'équivalent du mode **NAT** de VirtualBox : les VM accèdent à Internet, mais ne sont pas joignables depuis le réseau local.

📟 **Gérer les réseaux virtuels** :

```bash
virsh net-list --all
virsh net-start default
virsh net-autostart default
```

📟 **Voir les baux DHCP distribués aux VM** :

```bash
virsh net-dhcp-leases default
```

### 📌 Mettre une VM sur le réseau local (pont)

Pour qu'une VM obtienne une adresse sur le **même réseau que l'hôte** (comme un appareil physique), on crée un **pont** `br0` qui englobe la carte physique. Sous Ubuntu, on le configure avec **Netplan** (voir [Maitriser le réseau & les firewalls](/environnement/linux/admin/reseau)).

📟 **Exemple de fichier `/etc/netplan/01-bridge.yaml`** :

```yaml
network:
  version: 2
  ethernets:
    enp1s0:
      dhcp4: false
  bridges:
    br0:
      interfaces: [enp1s0]
      addresses:
        - 192.168.1.50/24
      routes:
        - to: default
          via: 192.168.1.1
      nameservers:
        addresses: [1.1.1.1, 9.9.9.9]
```

**Explication** : La carte physique `enp1s0` n'a plus d'adresse : c'est le pont `br0` qui porte l'adresse IP de l'hôte et relie les VM au réseau local.

📟 **Appliquer la configuration** :

```bash
sudo netplan try
```

> ⚠️ **Attention : sur un serveur distant, une erreur de configuration du pont coupe la connexion SSH.** `netplan try` annule automatiquement les changements au bout de 120 secondes s'ils ne sont pas confirmés.

📟 **Créer une VM rattachée au pont** :

```bash
sudo virt-install ... --network bridge=br0
```

### 📌 Correspondance avec les modes VirtualBox

| Mode VirtualBox | Équivalent KVM / libvirt |
| --- | --- |
| **NAT / NAT Network** | Réseau `default` (mode `nat`) |
| **Bridged Adapter** | Pont Linux `br0` (`--network bridge=br0`) |
| **Internal Network** | Réseau libvirt **isolé**, sans balise `<forward>` |
| **Host-Only Adapter** | Réseau libvirt isolé, avec une adresse sur l'hôte |

## <RdIcon name="history" /> Snapshots et clonage

### 📌 Les snapshots

Un **snapshot** fige l'état d'une VM à un instant donné. On peut y revenir en cas de problème, par exemple après une mise à jour ratée.

📟 **Créer un snapshot** :

```bash
virsh snapshot-create-as srv-web avant-maj --description "Avant mise à jour du noyau"
```

📟 **Lister, restaurer et supprimer** :

```bash
virsh snapshot-list srv-web
virsh snapshot-revert srv-web avant-maj
virsh snapshot-delete srv-web avant-maj
```

> 📖 ***Bon à savoir*** 
>
> Ces snapshots sont **internes** : ils sont stockés dans le fichier QCOW2 lui-même, et ne fonctionnent donc pas avec un disque au format RAW.

> ⚠️ **Attention : un snapshot n'est pas une sauvegarde.** Il est stocké sur le même disque que la VM : si ce disque est perdu, le snapshot l'est aussi.

### 📌 Cloner une VM

```bash
virsh shutdown srv-web
sudo virt-clone --original srv-web --name srv-web-2 --auto-clone
```

**Explication** : `virt-clone` copie les disques, attribue une nouvelle adresse MAC et crée la nouvelle définition. La VM source doit être **éteinte**.

> 📖 ***Bon à savoir*** 
>
> Un clone garde le même nom d'hôte et le même `machine-id` que la VM d'origine. Sur un clone Linux, on les régénère avec `virt-sysprep` (paquet `guestfs-tools`) ou à la main.

## <RdIcon name="monitor-cog" /> Interfaces graphiques

Pour ceux qui préfèrent une interface graphique, deux outils reposent sur libvirt et voient donc les mêmes VM que `virsh` :

- **virt-manager** : Application de bureau complète (création, console, snapshots, réseaux). Elle peut aussi gérer un hyperviseur distant via SSH.

    ```bash
    sudo apt install virt-manager
    ```

- **Cockpit** : Interface **web** d'administration de serveurs, avec un module dédié aux machines virtuelles. Elle est accessible sur `https://<ip-serveur>:9090`.

    ```bash
    sudo apt install cockpit cockpit-machines
    ```

## <RdIcon name="thumbs-up" /> Bonnes pratiques

- **Utiliser les pilotes virtio** : Pour les disques (`vda`) et les cartes réseau, ils offrent de bien meilleures performances que les périphériques émulés. Sur les invités Windows, il faut installer les pilotes **virtio-win**.
- **Installer l'agent invité** : Le paquet `qemu-guest-agent` dans la VM permet à l'hôte d'obtenir l'adresse IP de la VM, de l'arrêter proprement et de figer son système de fichiers avant une sauvegarde.
- **Ne pas exposer les consoles** : On limite l'écoute VNC/SPICE à `127.0.0.1` et on y accède à travers un tunnel SSH.
- **Ne pas surallouer la mémoire** : On peut attribuer plus de vCPU qu'il n'y a de cœurs, mais il vaut mieux éviter de dépasser la RAM physique de l'hôte.
- **Sauvegarder les définitions et les disques** : Pour chaque VM, on conserve `virsh dumpxml` et une copie des disques, prise VM éteinte ou figée avec l'agent invité.
- **Laisser AppArmor actif** : Sous Ubuntu, libvirt isole chaque processus QEMU avec un profil AppArmor dédié *(sVirt)*. Une VM compromise a ainsi beaucoup plus de mal à atteindre l'hôte.
- **Automatiser** : Les commandes `virsh` et `virt-install` se prêtent bien aux scripts Bash, et Ansible dispose de modules dédiés (`community.libvirt.virt`).

> ✅ **À retenir :** KVM (le noyau), QEMU (le matériel virtuel) et libvirt (la gestion) forment ensemble l'hyperviseur standard sous Linux. On crée les VM avec `virt-install`, on les pilote avec `virsh`, on gère les disques avec `qemu-img`, et on choisit entre le réseau NAT `default` et un pont `br0` selon que les VM doivent être joignables ou non depuis le réseau local.
