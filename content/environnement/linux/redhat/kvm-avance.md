---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="server-cog" /> KVM avancé
<ais />

> 📖 ***Rappel*** 
>
> Ce cours fait suite à [KVM sur RHEL](./kvm) : installation, création de VM, `virsh`, stockage et réseau.

## <RdIcon name="gauge" /> Les ressources et les performances

### 🧠 Le modèle de CPU

Le **modèle de CPU** présenté à la VM détermine les instructions qu'elle peut utiliser, et sa capacité à **migrer** vers un autre hôte.

| Mode | Principe | Performances | Migration |
| --- | --- | --- | --- |
| `host-passthrough` | La VM voit **exactement** le processeur de l'hôte | Maximales | Seulement vers un hôte **identique** |
| `host-model` | Modèle le plus proche du processeur de l'hôte (**défaut**) | Très bonnes | Vers des hôtes au moins aussi récents |
| `custom` | Un modèle nommé (`Skylake-Server`, `EPYC-Milan`…) | Bonnes | Vers **tout hôte** qui le prend en charge |

```bash
virt-install ... --cpu host-passthrough
virsh domcapabilities | less              # modèles utilisables sur cet hôte
virsh hypervisor-cpu-baseline cpus.xml    # modèle commun à plusieurs hôtes (pour un cluster)
```

> 💡 Dans un cluster dont les hôtes ont des processeurs de générations différentes, on choisit un modèle `custom` **commun** à tous, pour pouvoir migrer les VM dans tous les sens.

### 📌 L'épinglage des CPU (*CPU pinning*)

Par défaut, l'ordonnanceur de l'hôte place les vCPU d'une VM sur n'importe quel cœur. Pour une VM sensible à la latence (base de données, temps réel), on **attache** chaque vCPU à un cœur physique précis :

```bash
lscpu -e                                   # cœurs, sockets, nœuds NUMA
virsh vcpupin web01 0 4 --config           # vCPU 0 → cœur 4
virsh vcpupin web01 1 5 --config
virsh emulatorpin web01 0-1 --config       # threads de QEMU sur les cœurs 0-1
virsh vcpupin web01                        # afficher l'épinglage
```

```xml
<vcpu placement='static'>2</vcpu>
<cputune>
  <vcpupin vcpu='0' cpuset='4'/>
  <vcpupin vcpu='1' cpuset='5'/>
  <emulatorpin cpuset='0-1'/>
</cputune>
```

On réserve en général quelques cœurs à l'hôte (et aux threads de QEMU), et on évite de donner à deux VM épinglées les mêmes cœurs.

### 🗺️ NUMA

Sur un serveur à plusieurs processeurs, chaque processeur a **sa** mémoire : c'est l'architecture **NUMA** (*Non-Uniform Memory Access*). Accéder à la mémoire de l'**autre** processeur est plus lent.

```text
┌──────── Nœud 0 ────────┐     ┌──────── Nœud 1 ────────┐
│ CPU 0-15   RAM 128 Go  │◄───►│ CPU 16-31  RAM 128 Go  │
└────────────────────────┘     └────────────────────────┘
          accès local : rapide        accès distant : plus lent
```

```bash
numactl --hardware
virsh numatune web01 --mode strict --nodeset 0 --config   # mémoire sur le nœud 0
```

Règle : une VM tient **dans un seul nœud** (ses vCPU **et** sa mémoire) chaque fois que c'est possible. Pour une grande VM qui déborde, on lui présente une topologie NUMA virtuelle calquée sur l'hôte. Le démon **numad** peut aussi placer les VM automatiquement (`<vcpu placement='auto'>`).

### 📄 Les hugepages

La mémoire est gérée en **pages** de 4 Kio. Une VM de 64 Go représente des millions de pages, et la table de traduction du processeur (TLB) déborde. Les **hugepages** (2 Mio ou 1 Gio) réduisent ce coût.

```bash
# Pages de 2 Mio : 8192 pages = 16 Go réservés
echo "vm.nr_hugepages = 8192" > /etc/sysctl.d/90-hugepages.conf
sysctl --system
grep Huge /proc/meminfo

# Pages de 1 Gio : à réserver au démarrage
grubby --update-kernel=ALL --args="default_hugepagesz=1G hugepagesz=1G hugepages=16"
```

```xml
<memoryBacking>
  <hugepages/>
</memoryBacking>
```

> ⚠️ **Attention :** la mémoire réservée en hugepages n'est **plus disponible** pour le reste de l'hôte, même si aucune VM ne l'utilise. On la dimensionne au plus juste. Les **Transparent Huge Pages** (THP), actives par défaut, apportent une partie du gain sans réservation.

### 🎈 Le ballooning

Le pilote **virtio-balloon** permet à l'hôte de **reprendre** de la mémoire à une VM en marche (le « ballon » gonfle dans l'invité), ou de lui en rendre, entre le minimum et le maximum défini.

```bash
virsh dommemstat web01                  # mémoire vue par l'invité (ballon, utilisée, disponible)
virsh setmem web01 3G --live            # réduire à chaud
virsh setmaxmem web01 8G --config       # plafond (VM arrêtée)
```

Le ballooning aide en cas de pression mémoire ponctuelle, mais ne remplace pas un **dimensionnement** correct.

> 💡 **Surallocation** : on peut attribuer plus de **vCPU** qu'il n'y a de cœurs (rapport de 4 à 8 pour des charges légères). Pour la **mémoire**, la surallocation est risquée : si l'hôte manque de RAM, il swappe ou l'**OOM killer** tue une VM.

## <RdIcon name="camera" /> Snapshots, clones et sauvegarde

### 📸 Les snapshots

| Type | Principe |
| --- | --- |
| **Interne** | Stocké **dans** le fichier qcow2 de la VM |
| **Externe** | Le disque d'origine est figé ; un **nouveau fichier** (*overlay*) reçoit les écritures |

> 📖 ***Bon à savoir*** 
>
> Red Hat recommande les snapshots **externes** : les snapshots internes sont **dépréciés** sur RHEL 9. La création et le retour à un snapshot externe sont pris en charge par `virsh` et Cockpit depuis RHEL 9.4.

```bash
virsh snapshot-create-as web01 avant-maj \
  --description "Avant mise à jour applicative" \
  --disk-only --atomic --quiesce           # externe, disques seulement, systèmes de fichiers gelés par l'agent
virsh snapshot-list web01
virsh snapshot-info web01 avant-maj
virsh snapshot-revert web01 avant-maj      # revenir à cet état (VM arrêtée)
virsh snapshot-delete web01 avant-maj      # supprimer et fusionner l'overlay
```

> ⚠️ **Attention :** un snapshot **n'est pas une sauvegarde** : il est sur le même stockage que la VM, et une longue chaîne d'overlays dégrade les performances. On le garde le temps d'une intervention.

### 🐑 Cloner

```bash
virsh shutdown web01
virt-clone --original web01 --name web02 --auto-clone
virt-sysprep -d web02 --hostname web02
```

- **`virt-clone`** copie la définition et les disques, avec de nouvelles adresses MAC et un nouvel UUID.
- **`virt-sysprep`** (`guestfs-tools`) **nettoie** l'invité : identifiant de machine, clés SSH de l'hôte, journaux, historique, règles réseau persistantes. Sans cela, les deux VM ont la même identité.

Pour déployer souvent, on prépare un **modèle** : une VM installée puis « sysprepée », dont le disque sert d'**image de base** (backing file) aux nouvelles VM.

### 💾 Sauvegarder

**À froid** (VM arrêtée), le plus simple : copier le disque et la définition.

```bash
virsh shutdown web01
cp --sparse=always /var/lib/libvirt/images/web01.qcow2 /backup/
virsh dumpxml web01 > /backup/web01.xml
virsh start web01
```

**À chaud**, avec un snapshot externe temporaire : la VM écrit dans l'overlay pendant qu'on copie le disque figé, puis on **fusionne** l'overlay.

```bash
virsh snapshot-create-as web01 sauvegarde --disk-only --atomic --quiesce --no-metadata
cp --sparse=always /var/lib/libvirt/images/web01.qcow2 /backup/       # disque figé, cohérent
virsh blockcommit web01 vda --active --pivot --verbose                # fusionner l'overlay
rm /var/lib/libvirt/images/web01.sauvegarde                          # overlay devenu inutile
virsh dumpxml web01 > /backup/web01.xml
```

Restaurer : copier le disque à sa place, puis `virsh define /backup/web01.xml`.

libvirt propose aussi une API de **sauvegarde incrémentale** (`virsh backup-begin`, avec suivi des blocs modifiés), utilisée par les logiciels de sauvegarde du marché. La stratégie générale (fréquence, 3-2-1, tests) est dans [Sauvegarde et restauration](/environnement/linux/admin/sauvegarde).

## <RdIcon name="move-right" /> La migration à chaud

La **migration à chaud** déplace une VM **en marche** d'un hôte à l'autre, sans interruption perceptible : la mémoire est copiée pendant que la VM tourne, puis la VM est figée une fraction de seconde le temps de copier les dernières pages modifiées.

### ✅ Les prérequis

- **Stockage partagé** : les disques sont accessibles **au même chemin** sur les deux hôtes (NFS, iSCSI, Ceph : voir [Stockage sur RHEL](./stockage)). Sinon, il faut copier aussi les disques (`--copy-storage-all`), ce qui est beaucoup plus long.
- **Processeurs compatibles** : même famille, ou un modèle de CPU commun (voir plus haut). Pas de `host-passthrough` entre processeurs différents.
- **Mêmes réseaux** : les ponts ou réseaux libvirt utilisés par la VM existent sous le **même nom** sur la destination.
- **Versions** de RHEL et libvirt compatibles (destination au moins aussi récente).
- **Résolution de noms** et **heure** synchronisée (chrony) entre les hôtes.
- **Pare-feu** : SSH (22) et la plage de migration **TCP 49152-49215**.
- Pas de périphérique attribué (passthrough PCI, VF SR-IOV) ni de disque local.

### 🚚 Migrer

```bash
virsh migrate --live --persistent --undefinesource --verbose \
  web01 qemu+ssh://kvm02.example.com/system
```

| Option | Effet |
| --- | --- |
| `--live` | Sans arrêter la VM |
| `--persistent` | Définir la VM sur la destination (sinon elle y est seulement « de passage ») |
| `--undefinesource` | Retirer la définition de la source |
| `--copy-storage-all` | Copier aussi les disques (sans stockage partagé) |
| `--auto-converge` | Ralentir la VM si elle modifie sa mémoire plus vite que la copie |
| `--postcopy` | Basculer tôt, puis récupérer la mémoire à la demande |

```bash
virsh domjobinfo web01                  # progression, pendant la migration
virsh migrate-setmaxdowntime web01 500  # interruption maximale tolérée (ms)
```

Cockpit propose aussi la migration (menu de la VM → *Migrer*).

### 🪆 La virtualisation imbriquée

La **virtualisation imbriquée** (*nested*) fait tourner un hyperviseur **dans** une VM : utile pour un labo (tester Proxmox, OpenShift ou KVM dans une VM) ou pour des fonctions Windows qui s'appuient sur Hyper-V (WSL2, sécurité basée sur la virtualisation).

```bash
cat /sys/module/kvm_intel/parameters/nested     # Y ou 1 : activée (kvm_amd sur AMD)
echo "options kvm_intel nested=1" > /etc/modprobe.d/kvm.conf   # sinon, l'activer
modprobe -r kvm_intel && modprobe kvm_intel     # VM arrêtées
virt-install ... --cpu host-passthrough        # la VM doit voir vmx/svm
```

> ⚠️ **Attention :** Red Hat ne prend en charge la virtualisation imbriquée que dans des cas **limités** ; elle est à réserver aux labos. Une VM qui en héberge d'autres **ne se migre pas** à chaud.

## <RdIcon name="shield" /> La sécurité : sVirt et isolation

### 🏷️ sVirt

Chaque VM est un processus `qemu-kvm`. Si une faille permettait de s'échapper de la VM, l'attaquant se retrouverait avec les droits de ce processus. **sVirt** applique **SELinux** aux VM pour limiter ce risque :

- chaque processus QEMU tourne avec le type **`svirt_t`** ;
- ses disques ont le type **`svirt_image_t`** ;
- chaque VM reçoit une **catégorie MCS** unique et aléatoire (`s0:c123,c456`), appliquée à son processus **et** à ses disques.

```bash
ps -eZ | grep qemu-kvm
# system_u:system_r:svirt_t:s0:c123,c456  2345 ?  qemu-kvm -name guest=web01 ...
# system_u:system_r:svirt_t:s0:c78,c901   2401 ?  qemu-kvm -name guest=web02 ...
ls -Z /var/lib/libvirt/images/
# system_u:object_r:svirt_image_t:s0:c123,c456 web01.qcow2
# system_u:object_r:svirt_image_t:s0:c78,c901  web02.qcow2
```

Résultat : même compromis, le processus de **web01** ne peut pas lire le disque de **web02**, car les catégories diffèrent. libvirt pose ces étiquettes au démarrage de la VM et les retire à l'arrêt.

> 💡 Les images au repos ont le type `virt_image_t`. Pour un pool hors de `/var/lib/libvirt/images`, on déclare ce type avec `semanage fcontext` (voir [KVM sur RHEL](./kvm)). Pour des images sur NFS, le booléen **`virt_use_nfs`** doit être actif.

### 🧱 Les autres protections

| Mécanisme | Effet |
| --- | --- |
| Utilisateur **`qemu`** | Les processus QEMU ne tournent pas en root |
| **cgroups** | Limite CPU, mémoire, E/S, et accès aux seuls périphériques de la VM |
| **seccomp** | Filtre les appels système que QEMU peut faire |
| **Secure Boot** + **vTPM** | Chaîne de démarrage vérifiée dans l'invité |
| **AMD SEV** / **Intel TDX** | *Confidential computing* : mémoire de la VM chiffrée, illisible même par l'hôte |

Côté exploitation : ne pas exposer la console VNC/SPICE sur le réseau sans protection, limiter le groupe `libvirt`, mettre à jour `qemu-kvm` et le noyau (correctifs des failles d'évasion de VM).

## <RdIcon name="activity" /> La supervision

```bash
virt-top                                    # comme top, mais par VM (paquet virt-top)
virsh domstats --list-running               # toutes les statistiques des VM en marche
virsh domstats web01 --cpu-total --balloon --block --interface
virsh cpu-stats web01 --total
virsh domblkstat web01 vda --human
virsh domifstat web01 vnet0
virsh dommemstat web01
journalctl -u virtqemud
less /var/log/libvirt/qemu/web01.log        # journal QEMU de la VM
```

- **Cockpit** affiche l'usage CPU, mémoire, disque et réseau de chaque VM.
- **PCP** (*Performance Co-Pilot*, `dnf install pcp-zeroconf`) enregistre l'historique des métriques de l'hôte, exploitable dans **Grafana**.
- Les outils de supervision du marché (Zabbix, Prometheus avec un exportateur libvirt) interrogent l'API libvirt.

À surveiller : **steal time** dans les invités (`%st` dans `top` : l'hôte est surchargé), mémoire de l'hôte et swap, latence des disques, remplissage des pools fins.

## <RdIcon name="app-window" /> Les invités Windows

### 📀 virtio-win

Windows ne contient pas les pilotes virtio. Red Hat les fournit dans le paquet **virtio-win** :

```bash
dnf install virtio-win
ls /usr/share/virtio-win/          # virtio-win.iso : pilotes et outils pour Windows
```

### 🪟 Créer une VM Windows 11 / Server 2022

```bash
dnf install swtpm swtpm-tools      # TPM logiciel
virt-install \
  --name win11 \
  --memory 8192 --vcpus 4 \
  --os-variant win11 \
  --cdrom /var/lib/libvirt/images/Win11_fr.iso \
  --disk size=80,bus=virtio \
  --disk /usr/share/virtio-win/virtio-win.iso,device=cdrom \
  --network bridge=br0,model=virtio \
  --boot uefi \
  --tpm emulator,model=tpm-crb,version=2.0 \
  --graphics spice
```

| Élément | Pourquoi |
| --- | --- |
| `--boot uefi` | Windows 11 exige **UEFI** et **Secure Boot** |
| `--tpm emulator` | Windows 11 exige un **TPM 2.0** (fourni par `swtpm`) |
| `--os-variant win11` | Active les **optimisations Hyper-V** (*enlightenments*) qui accélèrent Windows sous KVM |
| Second lecteur virtio-win | Pilotes nécessaires pendant l'installation |

Pendant l'installation, Windows ne voit **aucun disque** : on clique sur **Charger un pilote** et on choisit le dossier `viostor` (ou `vioscsi`) de l'ISO virtio-win, pour la bonne version de Windows.

Après l'installation, on lance **`virtio-win-guest-tools.exe`** depuis le lecteur virtio-win : il installe tous les pilotes (réseau **NetKVM**, ballon, affichage…) et l'**agent invité** QEMU.

## <RdIcon name="globe" /> L'écosystème

| Solution | Description |
| --- | --- |
| **KVM + libvirt + Cockpit** | Hyperviseur intégré à RHEL, pour quelques hôtes |
| **OpenShift Virtualization** | VM **dans Kubernetes** (projet KubeVirt) : VM et conteneurs gérés ensemble. La voie de Red Hat pour la virtualisation à grande échelle |
| **Red Hat Virtualization (RHV)** | Ancienne plateforme de gestion de clusters KVM. **En fin de vie** : fin de la maintenance en août 2024. On ne lance plus de nouveau projet dessus |
| **oVirt** | Projet communautaire à l'origine de RHV, maintenu par la communauté |
| **Proxmox VE** | Plateforme KVM + LXC basée sur Debian, avec interface web et cluster : voir [Proxmox VE](/environnement/linux/virtualisation/proxmox/intro) |
| **OpenStack** | Cloud privé (IaaS) multi-locataires, s'appuie sur KVM |

Pour **migrer depuis VMware** : **`virt-v2v`** convertit une VM VMware (ou Hyper-V) en VM KVM, pilotes virtio compris ; le **Migration Toolkit for Virtualization** (MTV) fait de même vers OpenShift Virtualization, en masse.

```bash
virt-v2v -i ova vm-vmware.ova -o libvirt -os vms
```

## <RdIcon name="clipboard-check" /> À retenir

- **CPU** : `host-passthrough` pour la performance, un modèle **commun** pour migrer ; **pinning** et **NUMA** pour les VM sensibles ; **hugepages** pour les grosses VM.
- Le **ballooning** reprend de la mémoire à chaud, mais la surallocation mémoire reste risquée.
- Snapshots **externes** (`--disk-only`), **pas** une sauvegarde ; `virt-clone` + **`virt-sysprep`** ; sauvegarde à chaud par snapshot externe + `blockcommit`.
- Migration à chaud : **stockage partagé**, CPU compatibles, mêmes réseaux, ports 49152-49215 ; `virsh migrate --live --persistent --undefinesource`.
- **sVirt** isole chaque VM avec SELinux (`svirt_t` + catégorie MCS unique).
- Supervision : `virt-top`, `virsh domstats`, Cockpit, PCP.
- Windows : **virtio-win**, UEFI, TPM (`swtpm`), `--os-variant win11`.
- RHV est **en fin de vie** ; Red Hat mise sur **OpenShift Virtualization**.
