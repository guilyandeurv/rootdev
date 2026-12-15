---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="bot" /> Automatisation sur RHEL
<ais />

## <RdIcon name="file-code" /> Des scripts Bash robustes

Les bases (variables, boucles, conditions, fonctions) sont présentées dans [Scripting](/environnement/linux/intro/scripting). Pour un script d'exploitation, quelques règles évitent les dégâts.

### 🛑 `set -euo pipefail`

Par défaut, Bash **continue** après une erreur. Un `cd` qui échoue suivi d'un `rm -rf *` efface alors le mauvais répertoire.

| Option | Effet |
| --- | --- |
| `set -e` | Arrêter le script dès qu'une commande échoue |
| `set -u` | Erreur si une variable **non définie** est utilisée (une faute de frappe ne devient pas une chaîne vide) |
| `set -o pipefail` | Un pipeline échoue si **l'une** de ses commandes échoue (et pas seulement la dernière) |

### 🧱 Un modèle de script

```bash
#!/usr/bin/env bash
set -euo pipefail

readonly SCRIPT="$(basename "$0")"
readonly LOG="/var/log/${SCRIPT%.sh}.log"
readonly DEST="${1:?Usage: $SCRIPT <répertoire de destination>}"   # argument obligatoire

log() {
    local niveau="$1"; shift
    printf '%s [%s] %s\n' "$(date '+%F %T')" "$niveau" "$*" | tee -a "$LOG"
}

nettoyage() {
    rm -f "${TMP:-}"
}
trap nettoyage EXIT                       # toujours exécuté, même en cas d'erreur
trap 'log ERREUR "ligne $LINENO : échec"' ERR

[[ $EUID -eq 0 ]] || { log ERREUR "à lancer en root"; exit 1; }

TMP="$(mktemp)"

for service in httpd chronyd sshd; do
    if systemctl is-active --quiet "$service"; then
        log INFO "$service actif"
    else
        log WARN "$service inactif"
    fi
done

rpm -qa --qf '%{NAME}-%{VERSION}-%{RELEASE}\n' | sort > "$TMP"
install -m 0640 "$TMP" "$DEST/paquets-$(hostname -s)-$(date +%F).txt"
log INFO "inventaire enregistré dans $DEST"
```

- **Toujours** mettre les variables entre guillemets (`"$var"`) : un nom de fichier avec un espace ne se coupe pas en deux.
- **`trap ... EXIT`** nettoie les fichiers temporaires dans tous les cas.
- **`${1:?message}`** arrête le script si l'argument manque.
- On vérifie un script avec **`shellcheck`** (dépôt EPEL) et on le teste avec `bash -n` (syntaxe) et `bash -x` (trace).

## <RdIcon name="file-input" /> Kickstart

**Kickstart** automatise l'**installation** de RHEL : le fichier répond à toutes les questions de l'installeur (Anaconda). Chaque installation manuelle laisse un modèle dans **`/root/anaconda-ks.cfg`**.

```text
# /var/www/html/ks/web.cfg
# Source et langue
url --url=http://repo.example.com/rhel9/BaseOS
repo --name=AppStream --baseurl=http://repo.example.com/rhel9/AppStream
lang fr_FR.UTF-8
keyboard fr
timezone Europe/Paris --utc
text
reboot

# Réseau
network --bootproto=static --device=link --ip=192.168.10.31 --netmask=255.255.255.0 --gateway=192.168.10.1 --nameserver=192.168.10.53 --hostname=web02.example.com

# Disques
zerombr
clearpart --all --initlabel
reqpart --add-boot
part pv.01 --size=1 --grow
volgroup rhel pv.01
logvol /     --vgname=rhel --name=root --size=10240 --fstype=xfs
logvol /var  --vgname=rhel --name=var  --size=8192  --fstype=xfs
logvol swap  --vgname=rhel --name=swap --size=2048

# Comptes (empreintes générées avec : openssl passwd -6)
rootpw --lock
user --name=admin --groups=wheel --iscrypted --password=$6$sel$empreinte...
sshkey --username=admin "ssh-ed25519 AAAAC3Nza... admin@poste"

# Sécurité
selinux --enforcing
firewall --enabled --service=ssh,http,https

%packages
@^minimal-environment
httpd
chrony
-iwl*firmware
%end

%post --log=/root/ks-post.log
systemctl enable httpd
echo "Installé par Kickstart le $(date)" > /etc/motd
%end
```

| Section | Rôle |
| --- | --- |
| Commandes | Source, langue, réseau, disques, comptes, sécurité |
| `%packages` | Paquets et groupes (`@^` : environnement, `-` : exclure) |
| `%pre` | Script exécuté **avant** l'installation (détecter les disques…) |
| `%post` | Script exécuté **après**, dans le système installé |
| `%addon` | Extensions, comme le profil de sécurité **OpenSCAP** |

```bash
dnf install pykickstart
ksvalidator /var/www/html/ks/web.cfg      # vérifier la syntaxe
```

On démarre l'installation avec le paramètre **`inst.ks=http://repo.example.com/ks/web.cfg`** : au menu de l'ISO (touche `e` ou `Tab`), par **PXE** pour un parc de serveurs physiques, ou avec `virt-install` pour une VM (voir [KVM sur RHEL](./kvm)).

> 💡 Le **Kickstart Generator** du portail client Red Hat produit un fichier de départ depuis un formulaire.

## <RdIcon name="cloud" /> cloud-init

**cloud-init** configure une machine **au premier démarrage**, à partir d'une image déjà installée (image KVM de RHEL, images des clouds publics). Là où Kickstart **installe**, cloud-init **personnalise**.

```yaml
#cloud-config
hostname: app02
fqdn: app02.example.com
timezone: Europe/Paris

users:
  - name: admin
    groups: wheel
    shell: /bin/bash
    sudo: "ALL=(ALL) NOPASSWD:ALL"
    ssh_authorized_keys:
      - ssh-ed25519 AAAAC3Nza... admin@poste

rh_subscription:
  activation-key: cle-prod
  org: "12345678"

package_upgrade: true
packages:
  - httpd
  - qemu-guest-agent

write_files:
  - path: /var/www/html/index.html
    content: |
      <h1>app02</h1>

runcmd:
  - systemctl enable --now httpd qemu-guest-agent
  - firewall-cmd --permanent --add-service=http
  - firewall-cmd --reload
```

- Le fichier **doit** commencer par `#cloud-config`.
- La configuration arrive par une **source de données** : un petit disque ISO (*NoCloud*, ce que génère `virt-install --cloud-init`), le service de métadonnées d'un cloud, ou OpenStack.
- Le module **`rh_subscription`** enregistre la machine auprès de Red Hat.

```bash
cloud-init status --wait          # dans l'invité : attendre la fin
less /var/log/cloud-init-output.log
cloud-init schema --system        # valider la configuration reçue
```

## <RdIcon name="wand-sparkles" /> `virt-customize`

**`virt-customize`** (paquet `guestfs-tools`) modifie une **image disque** sans démarrer la VM : idéal pour préparer un modèle.

```bash
virt-customize -a rhel9-base.qcow2 \
  --root-password password:'MotDePasseLabo' \
  --hostname modele \
  --timezone Europe/Paris \
  --ssh-inject root:file:/root/.ssh/id_ed25519.pub \
  --copy-in /root/outils:/opt \
  --run-command 'systemctl enable qemu-guest-agent' \
  --selinux-relabel
```

> ⚠️ **Attention :** sur une image RHEL, on termine **toujours** par `--selinux-relabel` : les fichiers ajoutés n'ont pas de contexte SELinux, et la VM ne démarrerait pas correctement.

L'option `--install` installe des paquets, mais suppose que l'image ait accès à des **dépôts** (abonnement enregistré). Les outils associés : **`virt-sysprep`** (nettoyer avant clonage), **`virt-sparsify`** (réduire l'image), **`virt-cat`** / **`virt-edit`** (lire ou modifier un fichier de l'image).

## <RdIcon name="brand-ansible" /> Ansible et RHEL System Roles

Ansible est présenté dans le cours [Ansible](/environnement/linux/ansible/intro) : [inventaire](/environnement/linux/ansible/inventaire), [playbooks](/environnement/linux/ansible/playbook), [rôles](/environnement/linux/ansible/roles), [vault](/environnement/linux/ansible/vault). Sur RHEL, le paquet **`ansible-core`** est inclus dans AppStream ; la plateforme complète (**Ansible Automation Platform** : interface web, planification, droits) est un produit à part.

### 🎭 Les RHEL System Roles

Red Hat fournit des **rôles prêts à l'emploi**, supportés, pour configurer les sous-systèmes de RHEL **de la même façon** sur toutes les versions (8, 9, 10). Ils masquent les différences entre versions.

```bash
dnf install rhel-system-roles
ls /usr/share/ansible/roles/          # rhel-system-roles.*
ls /usr/share/doc/rhel-system-roles/  # documentation et exemples
```

| Rôle | Configure |
| --- | --- |
| `network` | NetworkManager : adresses, bonds, VLAN, ponts |
| `firewall` | firewalld |
| `selinux` | Mode, booléens, contextes, ports |
| `timesync` | chrony |
| `storage` | Disques, LVM, systèmes de fichiers, LUKS |
| `sshd` | Configuration du serveur SSH |
| `crypto_policies` | Politiques cryptographiques |
| `ha_cluster` | Cluster Pacemaker |
| `podman` | Conteneurs et Quadlet |
| `logging`, `metrics`, `journald` | Journalisation et supervision |
| `kdump`, `bootloader`, `rhc` | kdump, paramètres du noyau, Insights |

```yaml
# socle.yml
- name: Socle commun des serveurs
  hosts: serveurs
  become: true
  vars:
    timesync_ntp_servers:
      - hostname: ntp1.example.com
        iburst: true
    selinux_state: enforcing
    selinux_booleans:
      - name: httpd_can_network_connect
        state: true
        persistent: true
    firewall:
      - service: [http, https]
        state: enabled
        permanent: true
  roles:
    - rhel-system-roles.timesync
    - rhel-system-roles.selinux
    - rhel-system-roles.firewall
```

```bash
ansible-playbook -i inventaire.ini socle.yml --check    # simulation
ansible-playbook -i inventaire.ini socle.yml
```

Ces rôles existent aussi sous forme de **collection** : `redhat.rhel_system_roles` (Automation Hub) ou `fedora.linux_system_roles` (Galaxy, version communautaire).

## <RdIcon name="image" /> Image Builder et le mode image

### 🏭 RHEL Image Builder

**Image Builder** produit des **images personnalisées** de RHEL (qcow2 pour KVM, ISO, images AWS, Azure, VMware…) à partir d'une description appelée **blueprint**.

```toml
# web.toml
name = "web"
description = "Serveur web standard"
version = "1.0.0"

[[packages]]
name = "httpd"
version = "*"

[[packages]]
name = "qemu-guest-agent"
version = "*"

[customizations]
hostname = "web"

[[customizations.user]]
name = "admin"
groups = ["wheel"]
key = "ssh-ed25519 AAAAC3Nza... admin@poste"

[customizations.services]
enabled = ["httpd", "qemu-guest-agent"]

[customizations.firewall.services]
enabled = ["http", "https"]
```

```bash
dnf install osbuild-composer composer-cli cockpit-composer
systemctl enable --now osbuild-composer.socket
composer-cli blueprints push web.toml
composer-cli blueprints depsolve web
composer-cli compose start web qcow2
composer-cli compose status
composer-cli compose image <UUID>      # télécharger l'image produite
```

L'interface est aussi disponible dans **Cockpit**, et en service hébergé sur la console Red Hat.

### 📦 Le mode image : bootc (concept)

Le **mode image** de RHEL (*image mode*, outil **bootc**) gère le système d'exploitation **comme une image de conteneur** :

1. On décrit le système dans un **Containerfile**, à partir de l'image `rhel-bootc` de Red Hat.
2. On le **construit** avec Podman et on le pousse dans un **registre**, comme une application.
3. Les serveurs **démarrent** sur cette image ; une mise à jour consiste à télécharger la nouvelle image et redémarrer dessus.

```text
# Containerfile
FROM registry.redhat.io/rhel9/rhel-bootc:9.6
RUN dnf -y install httpd && dnf clean all && systemctl enable httpd
COPY index.html /var/www/html/
```

```bash
podman build -t registry.example.com/os/web:1.1 .
podman push registry.example.com/os/web:1.1
# Sur un serveur en mode image :
bootc switch registry.example.com/os/web:1.1   # changer d'image
bootc upgrade                                  # mettre à jour, appliqué au redémarrage
bootc rollback                                 # revenir à l'image précédente
bootc status
```

Les avantages : un système **identique** partout, des mises à jour **atomiques** (tout ou rien), un **retour arrière** immédiat, et le même outillage (CI/CD, registres, signatures) que pour les applications. L'outil **bootc-image-builder** transforme l'image en disque qcow2, ISO ou image cloud pour la première installation.

## <RdIcon name="clipboard-check" /> À retenir

- Scripts Bash : **`set -euo pipefail`**, variables entre guillemets, `trap` pour nettoyer, `shellcheck`.
- **Kickstart** installe RHEL sans intervention (`inst.ks=`, `ksvalidator`) ; **cloud-init** personnalise une image au premier démarrage.
- **`virt-customize`** modifie une image hors ligne, toujours avec `--selinux-relabel`.
- Les **RHEL System Roles** (`rhel-system-roles`) configurent réseau, SELinux, pare-feu, stockage… de façon identique sur toutes les versions.
- **Image Builder** (`composer-cli`, blueprints) produit des images personnalisées ; le **mode image** (bootc) gère l'OS comme un conteneur.
