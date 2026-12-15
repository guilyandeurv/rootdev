---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-redhat" /> Red Hat Enterprise Linux : le parcours
<ais />

## <RdIcon name="compass" /> Qu'est-ce que RHEL ?

**Red Hat Enterprise Linux** (RHEL) est la distribution Linux commerciale de **Red Hat** (groupe IBM), destinée aux serveurs d'entreprise. Elle se distingue par :

- un **cycle de vie de 10 ans** par version majeure, avec correctifs de sécurité et support éditeur ;
- des **certifications** matérielles et logicielles (éditeurs, constructeurs, sécurité : FIPS, Critères communs) ;
- un écosystème d'outils intégrés : **Satellite**, **Insights**, **Ansible**, **OpenShift**.

| Distribution | Rapport avec RHEL |
| --- | --- |
| **Fedora** | Distribution communautaire, terrain d'essai des nouveautés |
| **CentOS Stream** | Branche de développement **en amont** de la prochaine version mineure de RHEL |
| **RHEL** | Version stable, supportée et certifiée |
| **Rocky Linux**, **AlmaLinux** | Reconstructions communautaires compatibles avec RHEL, sans support Red Hat |

> 📖 ***Bon à savoir*** 
>
> Pour s'entraîner, l'abonnement gratuit **Red Hat Developer for Individuals** donne accès à RHEL (jusqu'à 16 systèmes). Rocky Linux ou AlmaLinux conviennent aussi : les commandes de ce parcours y sont identiques, sauf l'abonnement (`subscription-manager`) et Insights.

### 🆚 RHEL et Debian / Ubuntu

Les cours [Administration des systèmes Linux](/environnement/linux/admin/reseau) utilisent surtout Debian et Ubuntu. Les principes restent les mêmes, mais les outils diffèrent :

| Domaine | Debian / Ubuntu | RHEL |
| --- | --- | --- |
| Paquets | `apt`, `.deb`, `dpkg` | `dnf`, `.rpm`, `rpm` |
| Réseau | Netplan, `/etc/network/interfaces` | **NetworkManager** (`nmcli`) |
| Pare-feu | `ufw`, iptables | **firewalld** (nftables) |
| Contrôle d'accès obligatoire | AppArmor | **SELinux** |
| Groupe des administrateurs | `sudo` | `wheel` |
| Système de fichiers par défaut | ext4 | **XFS** |
| Interface web | — | **Cockpit** (port 9090) |
| Conteneurs | Docker | **Podman** |
| Mise à niveau majeure | `do-release-upgrade` | **Leapp** |

### 🔢 Les versions

| Version | Sortie | Noyau | Fin de maintenance |
| --- | --- | --- | --- |
| RHEL 8 | 2019 | 4.18 | 2029 |
| RHEL 9 | 2022 | 5.14 | 2032 |
| RHEL 10 | 2025 | 6.12 | 2035 |

Ce parcours s'appuie sur **RHEL 9** et signale les différences notables de **RHEL 10**. Le cycle de vie est détaillé dans [Maintenance et cycle de vie](./cycle-de-vie).

## <RdIcon name="map" /> Le parcours

Chaque thème renvoie au cours qui le traite : un cours existant du site pour les notions générales, et un cours de cette section pour ce qui est propre à RHEL.

**Priorités** : **P1** à maîtriser en premier, **P2** ensuite, **P3** en complément.

### 1️⃣ Bases Linux (P1)

| Thème | Cours |
| --- | --- |
| Shell, pipes, redirections, `man`, `grep`, `find`, `tar`, `vim` | [Commandes de base](/environnement/linux/intro/commandes-base), [Les fondamentaux de Linux](/environnement/linux/linux), [Bases Linux sur RHEL](./bases) |
| Arborescence FHS, liens, `/etc`, `/var`, `/proc` | [Histoire et principes clés](/environnement/linux/intro/histoire-principes), [Bases Linux sur RHEL](./bases) |
| Utilisateurs, groupes, `sudo`, `chage` | [Histoire et principes clés](/environnement/linux/intro/histoire-principes), [Bases Linux sur RHEL](./bases) |
| Permissions : ugo, ACL, umask, setuid / setgid / sticky bit | [Bases Linux sur RHEL](./bases) |

### 2️⃣ Système et services (P1)

| Thème | Cours |
| --- | --- |
| systemd : units, targets, drop-ins, `systemctl` | [Système et services](./systeme) |
| `journalctl`, journal persistant, rsyslog, logrotate | [Système et services](./systeme), [Troubleshooting](/environnement/linux/admin/troubleshoot) |
| Démarrage : GRUB2, mode rescue, réinitialisation du mot de passe root | [Système et services](./systeme) |
| Planification : cron, `at`, timers systemd | [Gestion des programmes](/environnement/linux/intro/gestion-programmes), [Système et services](./systeme) |
| Processus, `nice`, signaux, `tuned` | [Gestion des programmes](/environnement/linux/intro/gestion-programmes), [Gérer les performances](/environnement/linux/admin/performances), [Système et services](./systeme) |

### 3️⃣ Paquets et dépôts (P1)

| Thème | Cours |
| --- | --- |
| `dnf`, historique, modules, BaseOS et AppStream | [Paquets et dépôts](./paquets) |
| `rpm` et signatures | [Paquets et dépôts](./paquets) |
| `subscription-manager`, dépôts locaux, Satellite | [Paquets et dépôts](./paquets) |
| Mises à jour, errata, `dnf-automatic`, `needs-restarting` | [Paquets et dépôts](./paquets) |

### 4️⃣ Stockage (P1)

| Thème | Cours |
| --- | --- |
| Partitions GPT, `parted`, `fdisk` | [Organiser et partager son stockage](/environnement/linux/admin/stockage), [Stockage sur RHEL](./stockage) |
| XFS, ext4, `fstab`, UUID, extension à chaud | [Stockage sur RHEL](./stockage) |
| LVM : extension, snapshots, thin provisioning | [Organiser et partager son stockage](/environnement/linux/admin/stockage), [Stockage sur RHEL](./stockage) |
| Swap, RAID `mdadm`, quotas | [Stockage sur RHEL](./stockage) |
| NFS, autofs, iSCSI, stockage partagé du cluster KVM | [Stockage sur RHEL](./stockage), [KVM avancé](./kvm-avance) |
| LUKS | [Stockage sur RHEL](./stockage) |

### 5️⃣ Réseau (P1)

| Thème | Cours |
| --- | --- |
| NetworkManager : `nmcli`, `nmtui`, fichiers keyfile | [Réseau sur RHEL](./reseau) |
| IP, routes, DNS, `hostnamectl` | [Maitriser le réseau & les firewalls](/environnement/linux/admin/reseau), [Réseau sur RHEL](./reseau) |
| Bonding, VLAN, ponts (base du réseau KVM) | [Réseau sur RHEL](./reseau) |
| firewalld : zones, services, rich rules, nftables | [Réseau sur RHEL](./reseau) |
| Diagnostic : `ip`, `ss`, `tcpdump`, `ethtool`, `mtr` | [Maitriser le réseau & les firewalls](/environnement/linux/admin/reseau), [Réseau sur RHEL](./reseau) |
| chrony, DNS, DHCP, durcissement SSH | [Réseau sur RHEL](./reseau), [Serveur DNS](/environnement/linux/admin/dns), [Service DHCP](/environnement/linux/admin/dhcp) |

### 6️⃣ Sécurité (P1 pour SELinux, P2 pour le reste)

| Thème | Cours |
| --- | --- |
| SELinux : modes, contextes, booléens, `semanage`, `restorecon`, `audit2why` | [Sécurité sur RHEL](./securite) |
| SSH : clés, `sshd_config`, politiques cryptographiques, FIPS | [Sécurité sur RHEL](./securite) |
| auditd, OpenSCAP, SCAP Security Guide | [Sécurité sur RHEL](./securite) |
| PAM, faillock, SSSD, Active Directory, IdM | [Sécurité sur RHEL](./securite), [Gestion d'annuaire](/environnement/linux/admin/annuaire) |

### 7️⃣ KVM et virtualisation (P1, priorité absolue)

| Thème | Cours |
| --- | --- |
| Concepts : KVM, QEMU, libvirt, VT-x / AMD-V, virtio | [KVM](/environnement/linux/virtualisation/kvm), [KVM sur RHEL](./kvm) |
| Installation : `qemu-kvm`, libvirt, Cockpit, démons modulaires | [KVM sur RHEL](./kvm) |
| Création de VM : ISO, Kickstart, cloud-init, qcow2, `--os-variant` | [KVM sur RHEL](./kvm) |
| `virsh` : cycle de vie, XML, démarrage automatique, console | [KVM](/environnement/linux/virtualisation/kvm), [KVM sur RHEL](./kvm) |
| Stockage : pools, volumes, `qemu-img`, *backing files* | [KVM sur RHEL](./kvm) |
| Réseau : NAT, pont, macvtap, VLAN, SR-IOV | [KVM sur RHEL](./kvm) |
| Ressources : pinning, NUMA, hugepages, ballooning | [KVM avancé](./kvm-avance) |
| Snapshots, clones, sauvegarde | [KVM avancé](./kvm-avance) |
| Migration à chaud, virtualisation imbriquée | [KVM avancé](./kvm-avance) |
| sVirt, supervision, invités Windows, écosystème | [KVM avancé](./kvm-avance), [Proxmox VE](/environnement/linux/virtualisation/proxmox/intro) |

### 8️⃣ Haute disponibilité (P2)

| Thème | Cours |
| --- | --- |
| Pacemaker, Corosync, quorum, fencing | [Haute disponibilité](./haute-dispo) |
| keepalived, HAProxy, NFS hautement disponible | [Haute disponibilité](./haute-dispo) |

### 9️⃣ Automatisation (P2)

| Thème | Cours |
| --- | --- |
| Bash : variables, boucles, fonctions, `set -euo pipefail` | [Scripting](/environnement/linux/intro/scripting), [Automatisation sur RHEL](./automatisation) |
| Kickstart, cloud-init, `virt-customize` | [Automatisation sur RHEL](./automatisation) |
| Ansible, RHEL System Roles | [Ansible](/environnement/linux/ansible/intro), [Automatisation sur RHEL](./automatisation) |
| Image Builder, mode image (bootc) | [Automatisation sur RHEL](./automatisation) |

### 🔟 Conteneurs (P3)

| Thème | Cours |
| --- | --- |
| Podman sans root, images, registres, Quadlet, Buildah, Skopeo | [Conteneurs avec Podman](./conteneurs), [LXC](/environnement/linux/virtualisation/lxc) |

### 1️⃣1️⃣ Supervision et dépannage (P1)

| Thème | Cours |
| --- | --- |
| `top`, `vmstat`, `iostat`, `sar`, `free` | [Gérer les performances](/environnement/linux/admin/performances), [Supervision et dépannage](./depannage) |
| `dmesg`, `strace`, `lsof`, kdump | [Supervision et dépannage](./depannage) |
| Pannes classiques | [Troubleshooting](/environnement/linux/admin/troubleshoot), [Supervision et dépannage](./depannage) |
| sosreport, base de connaissances, Insights | [Supervision et dépannage](./depannage) |

### 1️⃣2️⃣ Maintenance et cycle de vie (P2)

| Thème | Cours |
| --- | --- |
| Versions, EUS, Leapp | [Maintenance et cycle de vie](./cycle-de-vie) |
| Sauvegarde : ReaR, rsync, snapshots LVM | [Sauvegarde et restauration](/environnement/linux/admin/sauvegarde), [Maintenance et cycle de vie](./cycle-de-vie) |
| Traçabilité des changements, ED-109 | [Maintenance et cycle de vie](./cycle-de-vie) |

## <RdIcon name="graduation-cap" /> Certifications

Ce parcours recoupe les programmes des certifications Red Hat :

| Certification | Contenu |
| --- | --- |
| **RHCSA** (EX200) | Administration système : thèmes 1 à 6 |
| **RHCE** (EX294) | Automatisation avec Ansible |
| **EX316** | OpenShift Virtualization |
| **EX436** | Haute disponibilité (Pacemaker) |

## <RdIcon name="clipboard-check" /> À retenir

- RHEL est une distribution **d'entreprise**, supportée **10 ans**, compatible avec Rocky Linux et AlmaLinux.
- Les grands changements par rapport à Debian : **dnf/rpm**, **NetworkManager**, **firewalld**, **SELinux**, **XFS**, **Podman**.
- Les priorités : **KVM** d'abord, puis les bases, le système, les paquets, le stockage, le réseau, **SELinux** et le dépannage.
