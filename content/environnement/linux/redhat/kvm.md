---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="server" /> KVM sur RHEL
<ais />

> 📖 ***Rappel*** 
>
> La pile **KVM / QEMU / libvirt**, la création d'une première VM et les commandes `virsh` de base sont présentées dans le cours [KVM](/environnement/linux/virtualisation/kvm), sous Ubuntu. Ce cours reprend le sujet **sur RHEL**, plus en profondeur. La suite (performances, migration, sécurité, Windows) est dans [KVM avancé](./kvm-avance).

## <RdIcon name="compass" /> Les concepts

### 🧱 La pile

```text
┌──────────────────────────────────────────────────────────────┐
│  Outils : virsh · virt-install · Cockpit · Ansible · API     │
├──────────────────────────────────────────────────────────────┤
│  libvirt : démons de gestion (virtqemud, virtnetworkd…)      │
├──────────────────────────────────────────────────────────────┤
│  QEMU : un processus qemu-kvm par VM, matériel virtuel       │
├──────────────────────────────────────────────────────────────┤
│  KVM : modules noyau kvm + kvm_intel / kvm_amd  (/dev/kvm)   │
├──────────────────────────────────────────────────────────────┤
│  Processeur avec VT-x (Intel) ou AMD-V (AMD)                 │
└──────────────────────────────────────────────────────────────┘
```

| Brique | Rôle |
| --- | --- |
| **VT-x / AMD-V** | Extensions du processeur qui exécutent le code des VM directement sur le CPU. **VT-d / AMD-Vi** (IOMMU) permettent en plus d'attribuer un périphérique PCI à une VM |
| **KVM** | Modules du noyau : le noyau Linux devient l'hyperviseur, chaque VM est un processus ordonnancé comme les autres |
| **QEMU** | Fournit le matériel virtuel (disques, cartes réseau, écran, USB). Sur RHEL, le binaire est `/usr/libexec/qemu-kvm`, limité aux fonctions prises en charge par Red Hat |
| **libvirt** | API et démons de gestion : définition des VM en **XML**, réseaux, stockage, droits |

### ⚡ virtio

Un périphérique **émulé** (carte e1000, disque IDE) imite un vrai matériel : compatible avec tous les systèmes, mais lent. Les périphériques **virtio** sont **paravirtualisés** : l'invité sait qu'il est virtualisé et dialogue efficacement avec l'hôte.

| Périphérique virtio | Rôle |
| --- | --- |
| `virtio-blk` / `virtio-scsi` | Disques (`/dev/vda` / `/dev/sda` dans l'invité) |
| `virtio-net` | Carte réseau |
| `virtio-balloon` | Ballon mémoire (rendre de la RAM à l'hôte) |
| `virtio-rng` | Source d'aléa pour l'invité |
| `virtio-serial` | Canal de communication (agent invité) |

Linux intègre les pilotes virtio ; Windows a besoin du paquet **virtio-win** (voir [KVM avancé](./kvm-avance)).

### ✅ Vérifier l'hôte

```bash
grep -E -c '(vmx|svm)' /proc/cpuinfo     # > 0 : extensions présentes
lsmod | grep kvm
virt-host-validate qemu
```

```text
  QEMU: Checking for hardware virtualization                 : PASS
  QEMU: Checking if device /dev/kvm exists                   : PASS
  QEMU: Checking if device /dev/kvm is accessible            : PASS
  QEMU: Checking if device /dev/vhost-net exists             : PASS
  QEMU: Checking for cgroup 'cpu' controller support         : PASS
  QEMU: Checking for device assignment IOMMU support         : WARN (IOMMU appears to be disabled in kernel. Add intel_iommu=on to kernel cmdline arguments)
  QEMU: Checking for secure guest support                    : WARN (Unknown if this platform has Secure Guest support)
```

Un **FAIL** bloque (virtualisation désactivée dans le BIOS) ; un **WARN** signale une fonction optionnelle. L'IOMMU n'est utile que pour l'attribution de périphériques (passthrough, SR-IOV) :

```bash
grubby --update-kernel=ALL --args="intel_iommu=on iommu=pt"   # AMD : amd_iommu=on
```

## <RdIcon name="download" /> L'installation

### 📦 Les paquets

```bash
dnf install qemu-kvm libvirt virt-install virt-viewer guestfs-tools
# ou le groupe complet :
dnf group install "Virtualization Host"
tuned-adm profile virtual-host
```

| Paquet | Contenu |
| --- | --- |
| `qemu-kvm` | L'hyperviseur |
| `libvirt` | Les démons et `virsh` |
| `virt-install` | Création de VM en ligne de commande |
| `virt-viewer` | Console graphique (SPICE, VNC) |
| `guestfs-tools` | `virt-customize`, `virt-sysprep`, `virt-sparsify`… : modifier une image disque sans la démarrer |

### 🧩 Les démons modulaires

Historiquement, un seul démon **`libvirtd`** gérait tout. Depuis **RHEL 9**, libvirt utilise des **démons modulaires**, un par fonction :

| Démon | Rôle |
| --- | --- |
| `virtqemud` | Les VM QEMU/KVM |
| `virtnetworkd` | Réseaux virtuels |
| `virtstoragued` | Pools et volumes |
| `virtnodedevd` | Périphériques de l'hôte (PCI, USB) |
| `virtsecretd` | Secrets (mots de passe de disques chiffrés, Ceph) |
| `virtnwfilterd` | Filtres réseau |
| `virtinterfaced` | Interfaces de l'hôte |
| `virtproxyd` | Point d'entrée pour les connexions **distantes** (compatibilité `libvirtd`) |

Ils démarrent **à la demande**, par leurs sockets :

```bash
for drv in qemu network nodedev nwfilter secret storage interface; do
  systemctl enable virt${drv}d.service
  systemctl enable virt${drv}d{,-ro,-admin}.socket
done
systemctl start virtqemud.socket virtnetworkd.socket virtstoragued.socket
virsh uri                        # qemu:///system
```

Avantages : une panne d'un démon n'affecte pas les autres, et chacun a une politique SELinux plus étroite. Pour le dépannage, on consulte le journal du bon démon (`journalctl -u virtqemud`).

### 🔌 Connexions locales et distantes

| URI | Signification |
| --- | --- |
| `qemu:///system` | VM **système** de l'hôte local (gérées en root) : le cas courant sur un serveur |
| `qemu:///session` | VM de l'**utilisateur** courant, sans privilèges (réseau limité) |
| `qemu+ssh://root@kvm02/system` | VM d'un **autre hôte**, via SSH |

```bash
virsh -c qemu+ssh://root@kvm02/system list --all
```

Un utilisateur non root peut gérer les VM système s'il est membre du groupe **`libvirt`** (règle polkit).

### 🖥️ Cockpit

**Cockpit** est l'interface web d'administration de RHEL. Le module **cockpit-machines** gère les VM : création, console, disques, réseaux, snapshots, migration.

```bash
dnf install cockpit cockpit-machines
systemctl enable --now cockpit.socket
firewall-cmd --permanent --add-service=cockpit && firewall-cmd --reload
```

On s'y connecte sur **`https://hôte:9090`** avec un compte système.

> 📖 ***Bon à savoir*** 
>
> **virt-manager** est **déprécié** depuis RHEL 9 : Red Hat recommande Cockpit pour l'interface graphique, et `virsh` / `virt-install` en ligne de commande.

## <RdIcon name="monitor-play" /> Créer des VM

### 🏷️ `--os-variant`

L'option `--os-variant` (ou `--osinfo`) indique le système invité. `virt-install` en déduit les **bons réglages** : virtio ou non, type de machine, horloge, mémoire et disque recommandés.

```bash
osinfo-query os | grep -i rhel     # identifiants disponibles (paquet libosinfo)
virt-install --osinfo list | grep win
```

> ⚠️ **Attention :** sans `--os-variant`, `virt-install` peut choisir du matériel **émulé** lent, ou refuser de continuer. Si le système exact n'est pas connu, on prend la version la plus proche (`rhel9.4`, `win2k22`…).

### 💿 Depuis une ISO

```bash
virt-install \
  --name web01 \
  --memory 4096 --vcpus 2 \
  --disk size=30,format=qcow2,bus=virtio \
  --cdrom /var/lib/libvirt/images/rhel-9.6-x86_64-dvd.iso \
  --os-variant rhel9.4 \
  --network bridge=br0,model=virtio \
  --boot uefi \
  --graphics vnc
```

`--boot uefi` crée une VM UEFI (firmware **OVMF**, paquet `edk2-ovmf`), avec Secure Boot si l'invité le prend en charge.

### 📜 Avec Kickstart

**Kickstart** répond à toutes les questions de l'installeur de RHEL : la VM s'installe **sans intervention**. Le format du fichier est détaillé dans [Automatisation sur RHEL](./automatisation).

```bash
virt-install \
  --name db01 \
  --memory 8192 --vcpus 4 \
  --disk size=50,bus=virtio \
  --location /var/lib/libvirt/images/rhel-9.6-x86_64-dvd.iso \
  --os-variant rhel9.4 \
  --network network=default \
  --initrd-inject /root/ks-db.cfg \
  --extra-args "inst.ks=file:/ks-db.cfg console=ttyS0,115200n8" \
  --graphics none
```

- **`--location`** (et non `--cdrom`) : nécessaire pour passer des paramètres au noyau de l'installeur.
- **`--initrd-inject`** : place le fichier Kickstart dans l'initramfs ; on peut aussi le servir en HTTP (`inst.ks=http://…`).
- **`console=ttyS0`** et `--graphics none` : suivre l'installation dans le terminal.

### ☁️ Depuis une image et cloud-init

Red Hat fournit une **image KVM prête à l'emploi** (*KVM Guest Image*, `rhel-9.x-x86_64-kvm.qcow2`, sur le portail client). Elle contient **cloud-init**, qui configure la VM au premier démarrage : utilisateurs, clés SSH, paquets, réseau.

```bash
# Disque de la VM, adossé à l'image de base (voir backing files plus bas)
qemu-img create -f qcow2 -F qcow2 \
  -b /var/lib/libvirt/images/rhel-9-kvm-base.qcow2 \
  /var/lib/libvirt/images/app01.qcow2 30G

virt-install \
  --name app01 \
  --memory 2048 --vcpus 2 \
  --import --disk /var/lib/libvirt/images/app01.qcow2,bus=virtio \
  --os-variant rhel9.4 \
  --network network=default \
  --cloud-init user-data=/root/app01-user-data.yaml \
  --graphics none --noautoconsole
```

```yaml
#cloud-config
hostname: app01
users:
  - name: admin
    groups: wheel
    sudo: "ALL=(ALL) NOPASSWD:ALL"
    ssh_authorized_keys:
      - ssh-ed25519 AAAAC3Nza... admin@poste
packages:
  - httpd
runcmd:
  - systemctl enable --now httpd
```

La VM est prête **en quelques secondes**, sans installation. Pour une configuration simple, `--cloud-init root-ssh-key=/root/.ssh/id_ed25519.pub` suffit.

## <RdIcon name="terminal" /> Piloter les VM avec `virsh`

### 🔄 Le cycle de vie

| Commande | Effet |
| --- | --- |
| `virsh list --all` | Toutes les VM, allumées ou non |
| `virsh start web01` | Démarrer |
| `virsh shutdown web01` | Arrêt **propre** (ACPI ou agent invité) |
| `virsh reboot web01` | Redémarrer |
| `virsh destroy web01` | **Couper l'alimentation** (ne supprime rien) |
| `virsh suspend` / `resume` | Mettre en pause / reprendre (en RAM) |
| `virsh managedsave web01` | Enregistrer l'état sur disque et arrêter ; reprise au prochain `start` |
| `virsh autostart web01` | Démarrer avec l'hôte (`--disable` pour retirer) |
| `virsh undefine web01 --remove-all-storage --nvram` | **Supprimer** la VM, ses disques et ses variables UEFI |

### 🔎 S'informer

```bash
virsh dominfo web01           # état, CPU, mémoire, démarrage auto
virsh domifaddr web01         # adresses IP (bail DHCP ou agent invité)
virsh domblklist web01        # disques
virsh domiflist web01         # cartes réseau
virsh vcpuinfo web01
```

### 🧾 La définition XML

Chaque VM est décrite par un fichier **XML**, stocké dans `/etc/libvirt/qemu/`. On ne le modifie **jamais** directement : on passe par `virsh`.

```bash
virsh dumpxml web01 > web01.xml   # exporter
virsh edit web01                  # modifier (vérifié à l'enregistrement, appliqué au prochain démarrage)
virsh define web01.xml            # créer ou mettre à jour une VM depuis un fichier
```

```xml
<domain type='kvm'>
  <name>web01</name>
  <memory unit='GiB'>4</memory>
  <vcpu placement='static'>2</vcpu>
  <os firmware='efi'>
    <type arch='x86_64' machine='q35'>hvm</type>
  </os>
  <cpu mode='host-model'/>
  <devices>
    <disk type='file' device='disk'>
      <driver name='qemu' type='qcow2' discard='unmap'/>
      <source file='/var/lib/libvirt/images/web01.qcow2'/>
      <target dev='vda' bus='virtio'/>
    </disk>
    <interface type='bridge'>
      <source bridge='br0'/>
      <model type='virtio'/>
    </interface>
    <channel type='unix'>
      <target type='virtio' name='org.qemu.guest_agent.0'/>
    </channel>
  </devices>
</domain>
```

Beaucoup de modifications se font aussi **à chaud** :

```bash
virsh setvcpus web01 4 --live --config      # dans la limite du maximum défini
virsh setmem web01 6G --live --config       # dans la limite de maxMemory
virsh attach-disk web01 /var/lib/libvirt/images/web01-data.qcow2 vdb \
  --driver qemu --subdriver qcow2 --targetbus virtio --persistent
virsh detach-disk web01 vdb --persistent
```

`--live` agit sur la VM en marche, `--config` sur sa définition (prochain démarrage), `--persistent` sur les deux.

### 🖥️ La console

```bash
virsh console web01        # console série ; quitter avec Ctrl+]
virt-viewer web01          # console graphique
```

La console série suppose que l'invité l'utilise : c'est le cas des images KVM de RHEL, sinon on ajoute `console=ttyS0` aux paramètres du noyau de l'invité.

### 🤝 L'agent invité

Le **QEMU Guest Agent** tourne **dans** la VM et permet à l'hôte de l'interroger et de la piloter proprement : arrêt, adresses IP, **gel des systèmes de fichiers** avant un snapshot.

```bash
# Dans l'invité
dnf install qemu-guest-agent && systemctl enable --now qemu-guest-agent
# Sur l'hôte
virsh domifaddr web01 --source agent
virsh domfsinfo web01
virsh guestinfo web01
```

## <RdIcon name="hard-drive" /> Le stockage des VM

### 🗄️ Pools et volumes

Un **pool** est un emplacement de stockage géré par libvirt ; il contient des **volumes** (les disques des VM).

| Type de pool | Source |
| --- | --- |
| `dir` | Un répertoire (défaut : `/var/lib/libvirt/images`) |
| `logical` | Un **groupe de volumes LVM** : chaque disque est un volume logique |
| `netfs` | Un partage **NFS**, monté par libvirt |
| `iscsi` / `iscsi-direct` | Une cible iSCSI |
| `disk` | Un disque entier, découpé en partitions |
| `rbd` | Un pool **Ceph** |

```bash
# Répertoire
virsh pool-define-as vms dir --target /data/vms
virsh pool-build vms && virsh pool-start vms && virsh pool-autostart vms

# Groupe de volumes LVM existant
virsh pool-define-as vg_vms logical --source-name vg_vms --target /dev/vg_vms
virsh pool-start vg_vms && virsh pool-autostart vg_vms

# Partage NFS
virsh pool-define-as nfs_vms netfs \
  --source-host nfs.example.com --source-path /exports/vms \
  --target /var/lib/libvirt/images/nfs_vms
virsh pool-build nfs_vms && virsh pool-start nfs_vms && virsh pool-autostart nfs_vms

virsh pool-list --all --details
```

```bash
virsh vol-create-as vms web01-data.qcow2 20G --format qcow2
virsh vol-list vms --details
virsh vol-info web01-data.qcow2 --pool vms
virsh vol-delete web01-data.qcow2 --pool vms
virsh pool-refresh vms          # après avoir copié des fichiers à la main
```

> ⚠️ **Attention :** un pool dans un répertoire **non standard** doit porter le contexte SELinux des images de VM, sinon les VM ne démarrent pas : `semanage fcontext -a -t virt_image_t "/data/vms(/.*)?"` puis `restorecon -Rv /data/vms`.

### 🔧 `qemu-img`

```bash
qemu-img create -f qcow2 disque.qcow2 20G
qemu-img create -f qcow2 -o preallocation=metadata disque.qcow2 20G   # meilleures performances d'écriture
qemu-img info disque.qcow2         # taille virtuelle, taille réelle, snapshots, chaîne
qemu-img check disque.qcow2        # vérifier la cohérence
qemu-img convert -p -f vmdk -O qcow2 vm-vmware.vmdk vm.qcow2
qemu-img convert -O qcow2 -c vieux.qcow2 compact.qcow2   # compacter et compresser
```

| Format | Atouts | Limites |
| --- | --- | --- |
| **qcow2** | Allocation à la demande, snapshots, backing files, compression | Légère surcharge |
| **raw** | Performances maximales, simplicité | Pas de snapshot interne ; toute la taille est réservée (sauf fichier creux) |

### 🧬 Les backing files

Un disque **qcow2** peut s'appuyer sur une **image de base** en lecture seule : il ne stocke que les **différences**. Dix VM peuvent partager la même image de base, et chacune n'occupe que ce qu'elle a modifié.

```text
rhel9-base.qcow2  (lecture seule, 2 Go)
   ├── web01.qcow2   (différences de web01)
   ├── web02.qcow2   (différences de web02)
   └── app01.qcow2   (différences de app01)
```

```bash
qemu-img create -f qcow2 -F qcow2 -b rhel9-base.qcow2 web01.qcow2
qemu-img info --backing-chain web01.qcow2

qemu-img convert -O qcow2 web01.qcow2 web01-autonome.qcow2   # aplatir : copie indépendante de la base
qemu-img rebase -F qcow2 -b nouvelle-base.qcow2 web01.qcow2  # changer de base
qemu-img commit web01.qcow2                                   # reporter les différences DANS la base
```

> ⚠️ **Attention :** l'image de base ne doit **jamais** être modifiée tant que des disques s'appuient dessus : tous seraient corrompus. On la passe en lecture seule (`chmod 444`).

### 📐 Agrandir un disque

```bash
virsh blockresize web01 vda 50G                  # à chaud, sur la VM en marche
qemu-img resize web01.qcow2 +20G                 # VM arrêtée
```

Puis **dans l'invité** : agrandir la partition, le volume LVM et le système de fichiers (`growpart`, `pvresize`, `lvextend -r` : voir [Stockage sur RHEL](./stockage)).

> ⚠️ **Attention :** on ne **réduit** jamais un disque virtuel sans avoir d'abord réduit les partitions de l'invité, et les VM RHEL utilisent XFS, qui ne se réduit pas.

## <RdIcon name="network" /> Le réseau des VM

### 🏠 Le NAT par défaut : `virbr0`

Le réseau virtuel **`default`** crée le pont **`virbr0`** (`192.168.122.1/24`) avec un serveur DHCP et DNS (**dnsmasq**). Les VM sortent vers l'extérieur par **NAT**, mais ne sont **pas joignables** depuis le réseau local.

```bash
virsh net-list --all
virsh net-dumpxml default
virsh net-dhcp-leases default
virsh net-edit default          # changer la plage, ajouter des réservations
```

Un réseau **isolé** (sans sortie) pour un labo :

```xml
<network>
  <name>labo</name>
  <bridge name='virbr10'/>
  <ip address='10.10.10.1' netmask='255.255.255.0'>
    <dhcp>
      <range start='10.10.10.100' end='10.10.10.200'/>
    </dhcp>
  </ip>
</network>
```

```bash
virsh net-define labo.xml && virsh net-start labo && virsh net-autostart labo
```

Sans balise `<forward>`, le réseau est isolé ; `<forward mode='nat'/>` le rend NATé, `<forward mode='route'/>` routé.

### 🌉 Le pont

Pour que les VM soient sur le **réseau local**, on crée un pont avec NetworkManager (voir [Réseau sur RHEL](./reseau)), puis :

```bash
virt-install ... --network bridge=br0,model=virtio
virsh attach-interface web01 bridge br0 --model virtio --persistent
```

### 🔀 macvtap

**macvtap** connecte une VM **directement** à une carte physique, sans pont à configurer sur l'hôte :

```bash
virt-install ... --network type=direct,source=enp1s0,source_mode=bridge,model=virtio
```

> ⚠️ **Attention :** avec macvtap, l'**hôte** et ses VM **ne peuvent pas communiquer** entre eux par cette interface (limite du pilote). Pratique pour un poste de test, moins pour un serveur : on lui préfère un pont.

### 🏷️ Les VLAN

La méthode la plus courante sur RHEL : **un pont par VLAN** sur l'hôte (`bond0.20` → `br-vlan20`), et chaque VM branchée sur le pont de son VLAN. L'invité ne voit pas d'étiquette ; c'est l'hôte qui gère le VLAN.

```bash
virt-install ... --network bridge=br-vlan20,model=virtio
```

Avec **Open vSwitch** ou SR-IOV, libvirt peut aussi poser l'étiquette lui-même (`<vlan><tag id='20'/></vlan>` dans l'interface).

### 🚀 SR-IOV (concept)

**SR-IOV** (*Single Root I/O Virtualization*) découpe une carte réseau physique compatible en plusieurs **fonctions virtuelles** (VF), chacune attribuée **directement** à une VM. Le trafic ne passe plus par l'hôte : latence minimale et débit proche du natif.

```bash
echo 4 > /sys/class/net/enp3s0f0/device/sriov_numvfs     # créer 4 VF
ip link show enp3s0f0
```

```xml
<network>
  <name>sriov-net</name>
  <forward mode='hostdev' managed='yes'>
    <pf dev='enp3s0f0'/>
  </forward>
</network>
```

Contreparties : IOMMU obligatoire, matériel compatible, et la **migration à chaud** d'une VM qui utilise une VF n'est pas possible telle quelle.

| Mode | VM joignables du LAN | Hôte ↔ VM | Performances | Configuration |
| --- | --- | --- | --- | --- |
| NAT (`virbr0`) | Non | Oui | Bonnes | Aucune |
| Pont | **Oui** | Oui | Bonnes | Pont sur l'hôte |
| macvtap | Oui | **Non** | Bonnes | Aucune |
| SR-IOV | Oui | Via le réseau | **Excellentes** | Matériel, IOMMU |

## <RdIcon name="clipboard-check" /> À retenir

- **VT-x / AMD-V** + **KVM** (noyau) + **QEMU** (matériel virtuel) + **libvirt** (gestion) ; `virt-host-validate` vérifie l'hôte.
- RHEL 9 utilise des **démons modulaires** (`virtqemud`, `virtnetworkd`, `virtstoragued`…) activés par sockets ; **Cockpit** remplace virt-manager.
- `virt-install` avec `--os-variant` : depuis une **ISO**, avec **Kickstart** (`--location`, `--initrd-inject`), ou depuis une **image qcow2** avec **cloud-init**.
- `virsh` : cycle de vie, `dumpxml` / `edit` / `define`, `autostart`, `console` ; l'**agent invité** pour un pilotage propre.
- Pools `dir`, `logical` (LVM), `netfs` (NFS) ; `qemu-img` ; **backing files** pour partager une image de base.
- Réseau : **NAT** par défaut, **pont** pour le LAN, macvtap sans pont, **un pont par VLAN**, **SR-IOV** pour la performance.
