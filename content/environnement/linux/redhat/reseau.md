---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="network" /> Réseau sur RHEL
<ais />

> 📖 ***Rappel*** 
>
> Les interfaces, les adresses, les commandes `ip` et les notions de pare-feu sont présentées dans [Maitriser le réseau & les firewalls](/environnement/linux/admin/reseau). Sur RHEL, la configuration passe par **NetworkManager**, et le pare-feu par **firewalld**.

## <RdIcon name="cable" /> NetworkManager

**NetworkManager** gère toute la configuration réseau de RHEL. On le pilote avec :

- **`nmcli`** : en ligne de commande, scriptable ;
- **`nmtui`** : interface texte en menus ;
- **Cockpit** : interface web (onglet *Réseau*).

Il distingue deux notions :

| Notion | Définition |
| --- | --- |
| **Device** (périphérique) | Une interface réelle ou virtuelle : `enp1s0`, `bond0`, `br0` |
| **Connection** (connexion) | Un **profil** de configuration appliqué à un périphérique : adresse, passerelle, DNS… |

Un même périphérique peut avoir plusieurs profils (par exemple « bureau » et « labo »), dont **un seul actif** à la fois.

### 🔍 Consulter

```bash
nmcli device status
nmcli connection show
nmcli connection show "enp1s0"       # tous les paramètres du profil
nmcli -f ipv4 connection show enp1s0
ip -br addr                          # vue rapide des adresses
```

### ✏️ Configurer une adresse statique

```bash
nmcli connection add type ethernet con-name lan ifname enp1s0 \
  ipv4.method manual \
  ipv4.addresses 192.168.10.21/24 \
  ipv4.gateway 192.168.10.1 \
  ipv4.dns "192.168.10.53 192.168.10.54" \
  ipv4.dns-search example.com \
  connection.autoconnect yes
nmcli connection up lan
```

Modifier un profil existant :

```bash
nmcli connection modify lan ipv4.addresses 192.168.10.22/24
nmcli connection modify lan +ipv4.addresses 192.168.10.30/24   # ajouter une 2e adresse
nmcli connection modify lan +ipv4.routes "10.20.0.0/16 192.168.10.254"   # route statique
nmcli connection modify lan ipv6.method disabled
nmcli connection up lan                # appliquer : réactiver le profil
nmcli connection reload                # relire les fichiers modifiés à la main
```

Repasser en DHCP : `nmcli connection modify lan ipv4.method auto ipv4.addresses "" ipv4.gateway ""`.

> ⚠️ **Attention :** à distance, une erreur sur le profil actif coupe la session SSH. On garde un accès console (iDRAC, iLO, console de VM) avant de toucher au réseau d'un serveur.

### 📁 Les fichiers keyfile

Depuis RHEL 9, les profils sont enregistrés au format **keyfile**, dans **`/etc/NetworkManager/system-connections/`** :

```ini
# /etc/NetworkManager/system-connections/lan.nmconnection
[connection]
id=lan
type=ethernet
interface-name=enp1s0
autoconnect=true

[ipv4]
method=manual
address1=192.168.10.21/24,192.168.10.1
dns=192.168.10.53;192.168.10.54;
dns-search=example.com;

[ipv6]
method=disabled
```

Le fichier doit avoir les droits **600** et appartenir à root. Après une modification manuelle : `nmcli connection reload`.

> 📖 ***Bon à savoir*** 
>
> L'ancien format **ifcfg** (`/etc/sysconfig/network-scripts/ifcfg-*`) est encore lu par RHEL 9 mais **déprécié**, et n'est plus pris en charge par RHEL 10. `nmcli connection migrate` convertit les anciens profils en keyfile.

### 🏷️ Nom d'hôte et DNS

```bash
hostnamectl                                 # nom, OS, noyau, matériel
hostnamectl set-hostname srv-web01.example.com
cat /etc/resolv.conf                        # généré par NetworkManager : ne pas éditer
```

Le DNS se règle sur le **profil** (`ipv4.dns`), pas dans `/etc/resolv.conf`. `/etc/hosts` reste consulté en premier (ordre défini dans `/etc/nsswitch.conf`). La mise en place d'un serveur DNS est traitée dans [Serveur DNS](/environnement/linux/admin/dns).

## <RdIcon name="git-merge" /> Bonding, VLAN et ponts

Ces trois montages sont la base du **réseau d'un hôte KVM** : agréger des cartes pour la redondance, séparer les réseaux par VLAN, et brancher les VM sur un pont.

### 🔗 Le bonding

Un **bond** regroupe plusieurs cartes en une interface logique, pour la **redondance** et parfois le **débit**.

| Mode | Nom | Principe | Configuration du commutateur |
| --- | --- | --- | --- |
| 0 | `balance-rr` | Tourniquet | Agrégation statique |
| 1 | **`active-backup`** | Une carte active, l'autre en secours | **Aucune** |
| 4 | **`802.3ad`** (LACP) | Agrégation négociée, redondance et débit | **LACP** requis |
| 6 | `balance-alb` | Équilibrage adaptatif | Aucune |

```bash
nmcli connection add type bond con-name bond0 ifname bond0 \
  bond.options "mode=active-backup,miimon=100" \
  ipv4.method manual ipv4.addresses 192.168.10.21/24 ipv4.gateway 192.168.10.1
nmcli connection add type ethernet port-type bond controller bond0 con-name bond0-p1 ifname enp1s0
nmcli connection add type ethernet port-type bond controller bond0 con-name bond0-p2 ifname enp2s0
nmcli connection up bond0
cat /proc/net/bonding/bond0          # carte active, état des liens
```

> 📖 ***Bon à savoir*** 
>
> RHEL propose aussi le **teaming** (`teamd`), **déprécié** dans RHEL 9 et retiré de RHEL 10 : on utilise le bonding.

### 🏷️ Les VLAN

```bash
nmcli connection add type vlan con-name vlan20 ifname bond0.20 \
  vlan.parent bond0 vlan.id 20 \
  ipv4.method manual ipv4.addresses 10.20.0.21/24
```

Le port du commutateur doit être en mode **trunk** et laisser passer le VLAN 20 étiqueté.

### 🌉 Les ponts

Un **pont** (*bridge*) est un commutateur virtuel : on y branche la carte physique et les VM, qui apparaissent alors **directement sur le réseau local**.

```bash
nmcli connection add type bridge con-name br0 ifname br0 \
  bridge.stp no \
  ipv4.method manual ipv4.addresses 192.168.10.21/24 \
  ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53
nmcli connection add type ethernet port-type bridge controller br0 con-name br0-port1 ifname enp1s0
nmcli connection down lan            # l'ancienne config de enp1s0 laisse place au pont
nmcli connection up br0
bridge link                          # interfaces branchées au pont
```

L'adresse IP de l'hôte passe **sur le pont**, plus sur la carte physique.

Les montages se combinent : **cartes → bond → VLAN → pont → VM**. Par exemple un pont `br-vlan20` dont le port est `bond0.20` met les VM sur le VLAN 20, avec la redondance du bond.

```text
enp1s0 ─┐
        ├── bond0 ──┬── bond0.10 ── br-vlan10 ── VM du VLAN 10
enp2s0 ─┘           └── bond0.20 ── br-vlan20 ── VM du VLAN 20
```

L'utilisation des ponts par les VM est détaillée dans [KVM sur RHEL](./kvm).

## <RdIcon name="brick-wall" /> firewalld

**firewalld** est le pare-feu de RHEL. Il génère les règles **nftables** du noyau, et permet de les modifier **sans couper** les connexions en cours.

### 🗺️ Les zones

Une **zone** est un niveau de confiance. Chaque interface (ou plage d'adresses source) appartient à une zone, qui définit ce qui est autorisé **en entrée**.

| Zone | Comportement par défaut |
| --- | --- |
| `drop` | Tout rejeter, sans réponse |
| `block` | Tout rejeter, avec un message ICMP |
| **`public`** | **Zone par défaut** : seulement les services listés (`ssh`, `cockpit`, `dhcpv6-client`) |
| `external` | Pour un routeur : masquage NAT activé |
| `dmz` | Serveurs exposés : SSH seul |
| `work`, `home`, `internal` | Réseaux de confiance croissante |
| `trusted` | Tout accepter |

```bash
firewall-cmd --state
firewall-cmd --get-default-zone
firewall-cmd --get-active-zones
firewall-cmd --list-all                      # règles de la zone par défaut
firewall-cmd --list-all --zone=internal
firewall-cmd --zone=internal --change-interface=enp2s0 --permanent
firewall-cmd --zone=internal --add-source=10.0.0.0/8 --permanent   # zone choisie selon la source
```

### ⏱️ Runtime et permanent

| Mode | Effet |
| --- | --- |
| Sans option | Règle **immédiate**, perdue au rechargement ou au redémarrage |
| `--permanent` | Règle **enregistrée**, appliquée seulement après `--reload` |

```bash
firewall-cmd --permanent --add-service=http --add-service=https
firewall-cmd --reload

firewall-cmd --add-port=8443/tcp             # tester d'abord en runtime…
firewall-cmd --runtime-to-permanent          # …puis enregistrer ce qui fonctionne
```

### 🧩 Services et ports

```bash
firewall-cmd --get-services                  # services prédéfinis
firewall-cmd --info-service=nfs              # ports qu'il ouvre
firewall-cmd --permanent --add-port=5000-5010/tcp
firewall-cmd --permanent --remove-service=cockpit
firewall-cmd --permanent --add-forward-port=port=80:proto=tcp:toport=8080
firewall-cmd --permanent --zone=external --add-masquerade
```

Un service personnalisé se décrit dans `/etc/firewalld/services/monapp.xml`, sur le modèle des fichiers de `/usr/lib/firewalld/services/`.

### 📐 Les rich rules

Les **règles riches** expriment des cas plus précis : une source, un service, une limite, une journalisation.

```bash
# SSH seulement depuis le réseau d'administration
firewall-cmd --permanent --remove-service=ssh
firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="10.99.0.0/24" service name="ssh" accept'

# Journaliser et rejeter une adresse précise
firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="203.0.113.50" log prefix="BLOQUE " level="warning" drop'

# Limiter les connexions HTTP à 30 par minute
firewall-cmd --permanent --add-rich-rule='rule service name="http" accept limit value="30/m"'

firewall-cmd --list-rich-rules
```

### ⚙️ nftables en dessous

```bash
nft list ruleset                 # règles réellement chargées dans le noyau
nft list table inet firewalld
```

On ne mélange pas : soit **firewalld**, soit des règles **nftables** écrites à la main (service `nftables`, fichier `/etc/sysconfig/nftables.conf`). Sur RHEL 9, `iptables` est encore disponible (variante `iptables-nft`), mais **déprécié** ; on lui préfère nftables.

## <RdIcon name="stethoscope" /> Diagnostic

```bash
ip -br link ; ip -br addr          # état des interfaces et adresses
ip route ; ip route get 8.8.8.8    # table de routage, chemin pour une destination
ip neigh                           # table ARP
ss -tulpn                          # ports en écoute et processus
ss -tnp state established          # connexions TCP établies
ethtool enp1s0                     # vitesse, duplex, lien détecté
ethtool -S enp1s0 | grep -i err    # compteurs d'erreurs de la carte
tcpdump -i enp1s0 -nn port 53      # capturer le trafic DNS
tcpdump -i enp1s0 -nn host 192.168.10.50 -w capture.pcap   # enregistrer pour Wireshark
mtr -rwc 20 8.8.8.8                # traceroute et ping combinés, rapport sur 20 cycles
tracepath 8.8.8.8
dig srv-web01.example.com ; dig -x 192.168.10.21
nmcli general ; nmcli device show enp1s0
journalctl -u NetworkManager
```

Une méthode de dépannage réseau complète est dans [Troubleshooting](/environnement/linux/admin/troubleshoot).

## <RdIcon name="server-cog" /> Services réseau de base

### 🕰️ chrony (NTP)

Une heure exacte est indispensable : **Kerberos** et Active Directory refusent les écarts de plus de 5 minutes, les journaux doivent être corrélables, les certificats ont des dates de validité. RHEL utilise **chrony**.

```text
# /etc/chrony.conf (extrait)
server ntp1.example.com iburst
server ntp2.example.com iburst
# Pour servir l'heure au réseau local :
allow 192.168.10.0/24
```

```bash
systemctl enable --now chronyd
chronyc sources -v           # serveurs et état (* = source retenue)
chronyc tracking             # écart avec la référence
timedatectl                  # fuseau, synchronisation active ?
timedatectl set-timezone Europe/Paris
firewall-cmd --permanent --add-service=ntp   # si le serveur sert l'heure
```

### 🌐 DNS et DHCP

Les serveurs **BIND** et **DHCP** sont traités dans [Serveur DNS](/environnement/linux/admin/dns) et [Service DHCP](/environnement/linux/admin/dhcp). Sur RHEL, les paquets sont `bind` (service `named`) et `dhcp-server` (service `dhcpd`), avec les services firewalld `dns` et `dhcp`. **Kea** (paquet `kea`) remplace progressivement l'ancien serveur ISC DHCP, abandonné par son éditeur.

### 🔐 Durcir SSH

Sur RHEL 9, `/etc/ssh/sshd_config` inclut d'abord les fichiers de **`/etc/ssh/sshd_config.d/`**. Pour chaque paramètre, sshd retient la **première valeur rencontrée** : on place donc ses réglages dans un fichier dont le nom passe **avant** `50-redhat.conf` :

```text
# /etc/ssh/sshd_config.d/10-durcissement.conf
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
ClientAliveInterval 300
ClientAliveCountMax 2
AllowGroups sshusers wheel
X11Forwarding no
```

```bash
sshd -t                          # vérifier la syntaxe
sshd -T | grep -i permitroot     # configuration effective
systemctl reload sshd
```

> ⚠️ **Attention :** avant `PasswordAuthentication no`, on vérifie que la **connexion par clé** fonctionne, dans une **seconde session** laissée ouverte.

Changer de port suppose de prévenir **SELinux** et **firewalld** :

```bash
semanage port -a -t ssh_port_t -p tcp 2222
firewall-cmd --permanent --add-port=2222/tcp && firewall-cmd --reload
```

Les clés, les politiques cryptographiques et FIPS sont traités dans [Sécurité sur RHEL](./securite).

## <RdIcon name="clipboard-check" /> À retenir

- NetworkManager sépare **périphériques** et **profils** ; `nmcli connection add|modify|up` ; profils en **keyfile** dans `/etc/NetworkManager/system-connections/`.
- `hostnamectl set-hostname` ; le DNS se règle sur le profil, pas dans `resolv.conf`.
- **Bond** (`active-backup` ou LACP) → **VLAN** → **pont** : le schéma réseau classique d'un hôte KVM.
- firewalld : **zones**, `--permanent` + `--reload` (ou `--runtime-to-permanent`), services, **rich rules** ; nftables en dessous.
- Diagnostic : `ip`, `ss -tulpn`, `ethtool`, `tcpdump`, `mtr`.
- `chronyc sources` pour l'heure ; SSH durci dans `/etc/ssh/sshd_config.d/` avec un fichier lu **en premier**.
