---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="ethernet-port" /> Service DHCP
<ais />

Un serveur **DHCP** (*Dynamic Host Configuration Protocol*) attribue automatiquement aux machines du réseau leur adresse IP et leurs paramètres réseau (masque, passerelle, DNS…). Ce cours montre comment le mettre en place sous Linux avec **ISC DHCP Server**.

> 📖 ***Rappel : l'échange DORA***
>
> L'obtention d'une adresse se fait en quatre messages, en **UDP** :
>
> 1. **D**iscover : le client cherche un serveur DHCP (diffusion broadcast)
> 2. **O**ffer : le serveur propose une adresse
> 3. **R**equest : le client demande l'adresse proposée
> 4. **A**ck : le serveur confirme et accorde un **bail** (*lease*) d'une durée limitée
>
> Le serveur écoute sur le port **67**, le client sur le port **68**.

## <RdIcon name="download" /> Installation du serveur DHCP

**Prérequis** : un accès root (ou `sudo`), un système à jour et une connexion Internet.

### 1️⃣ Mettre à jour le système

```bash
sudo apt update && sudo apt upgrade -y
```

### 2️⃣ Installer le paquet

```bash
sudo apt install isc-dhcp-server -y
```

### 3️⃣ Vérifier l'installation

```bash
dhcpd --version
```

> ⚠️ Juste après l'installation, le service échoue souvent à démarrer : c'est normal, il **doit être configuré** avant de fonctionner.

::: info 🔍 ISC DHCP et Kea
L'ISC a arrêté la maintenance d'**ISC DHCP Server** fin 2022. Il reste très répandu et présent dans les dépôts, mais son successeur est **Kea** (`kea-dhcp4-server`), configuré en JSON. Les concepts vus ici (sous-réseaux, plages, baux, réservations) restent identiques.
:::

## <RdIcon name="settings-2" /> Configuration du DHCP

### 📂 Fichiers de configuration

- **`/etc/dhcp/dhcpd.conf`** : configuration principale (paramètres globaux, sous-réseaux, réservations)
- **`/etc/default/isc-dhcp-server`** : interface(s) réseau sur lesquelles le serveur écoute

```bash
sudo nano /etc/dhcp/dhcpd.conf
```

### ⚙️ 1. Paramètres globaux

Ils définissent la configuration de base, valable pour tous les sous-réseaux : domaine, serveurs DNS, durée des baux.

```bash
option domain-name "exemple.local";
option domain-name-servers 8.8.8.8, 8.8.4.4;
default-lease-time 600;      # durée d'un bail par défaut (secondes)
max-lease-time 7200;         # durée maximale d'un bail
ddns-update-style none;      # pas de mise à jour dynamique du DNS
authoritative;               # serveur officiel de ce réseau
```

### 🖧 2. Sous-réseaux

```bash
subnet 192.168.1.0 netmask 255.255.255.0 {
  range 192.168.1.100 192.168.1.200;
  option routers 192.168.1.1;
  option subnet-mask 255.255.255.0;
  option broadcast-address 192.168.1.255;
}
```

### 🏷️ 3. Adresses IP fixes (réservations)

Pour les appareils qui doivent toujours avoir la même adresse (imprimante, serveur…), on associe une IP à leur **adresse MAC** :

```bash
host imprimante_bureau {
  hardware ethernet 00:1A:2B:3C:4D:5E;
  fixed-address 192.168.1.50;
}
```

> 💡 On choisit l'adresse réservée **en dehors** de la plage `range`, pour éviter qu'elle soit aussi distribuée dynamiquement.

### 🔌 4. Interface d'écoute

Dans `/etc/default/isc-dhcp-server`, on indique l'interface reliée au réseau à servir :

```bash
INTERFACESv4="ens5"
```

L'interface doit avoir une **adresse IP statique** appartenant à l'un des sous-réseaux déclarés.

### 🔄 5. Vérification

```bash
sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf
```

- Pas d'erreur : la syntaxe est correcte.
- Erreur : la ligne fautive est indiquée, on corrige avant de continuer.

### 🚀 6. Activation

```bash
sudo systemctl restart isc-dhcp-server   # démarrer (ou redémarrer) immédiatement
sudo systemctl enable isc-dhcp-server    # démarrer automatiquement au boot
sudo systemctl status isc-dhcp-server
```

Les baux attribués sont consignés dans `/var/lib/dhcp/dhcpd.leases`.

## <RdIcon name="list-ordered" /> Gérer les plages d'adresses IP

Les **plages d'adresses** (*pools*) définissent les adresses que le serveur peut distribuer. Par exemple, dans le réseau `192.168.1.0/24`, on peut réserver `192.168.1.100` à `192.168.1.200` aux connexions dynamiques et garder le reste pour les équipements à adresse fixe.

### 📌 Les directives d'un sous-réseau

| Directive | Rôle |
| --- | --- |
| `subnet … netmask …` | Déclare le sous-réseau (`192.168.1.0/255.255.255.0`) |
| `range` | Plage d'adresses attribuables (`192.168.1.100` → `192.168.1.200`) |
| `option routers` | Passerelle par défaut, pour sortir du réseau local |
| `option subnet-mask` | Masque transmis aux clients |
| `option broadcast-address` | Adresse de diffusion du réseau |

### 📌 Plusieurs plages dans un sous-réseau

Utile pour réserver des plages à différents groupes d'appareils :

```bash
subnet 192.168.1.0 netmask 255.255.255.0 {
  range 192.168.1.50 192.168.1.100;
  range 192.168.1.150 192.168.1.200;
  option routers 192.168.1.1;
  option subnet-mask 255.255.255.0;
  option broadcast-address 192.168.1.255;
}
```

### 🔒 Bonnes pratiques

| Pratique | Détail |
| --- | --- |
| **Éviter les conflits** | Séparer clairement adresses fixes et plages dynamiques |
| **Planifier l'espace** | Organiser les plages selon les besoins (services, départements) |
| **Surveiller l'utilisation** | Contrôler le remplissage des pools et les ajuster |

## <RdIcon name="shield" /> Sécuriser et optimiser le serveur

### 🚫 Limiter l'accès au serveur

Le service DHCP ne doit répondre qu'aux segments réseau autorisés.

- **Pare-feu** : autoriser uniquement le réseau concerné (DHCP utilise **UDP**) :

    ```bash
    sudo ufw allow in on ens5 to any port 67 proto udp
    ```

- **Segmentation** : isoler les zones critiques dans des **VLAN** distincts.

### 📝 Journalisation

Les messages du serveur sont dans `/var/log/syslog` (Debian/Ubuntu) ou `/var/log/messages` (Red Hat) :

```bash
tail -f /var/log/syslog | grep -i dhcp
journalctl -u isc-dhcp-server -f
```

On y surveille les anomalies : volume de requêtes inhabituel, baux expirés, clients inconnus.

### 🏷️ Durée des baux

- **Baux courts sur les réseaux publics** (Wi-Fi invité…) pour libérer vite les adresses et limiter l'exposition :

    ```bash
    default-lease-time 300;   # 5 minutes
    max-lease-time 1200;      # 20 minutes
    ```

- **Réservations fixes** pour les appareils critiques.

### 🛡️ Les attaques contre DHCP

| Attaque | Principe | Protection |
| --- | --- | --- |
| **Spoofing** (*rogue DHCP*) | Un faux serveur DHCP distribue des paramètres malveillants (passerelle ou DNS de l'attaquant) | **DHCP snooping** sur les switchs |
| **Starvation** | L'attaquant épuise toutes les adresses disponibles avec de fausses requêtes | Limitation du nombre d'adresses MAC par port (*port security*) et seuils sur les switchs |

> ✅ **À retenir :** le **DHCP snooping**, activé sur les switchs, n'autorise les réponses DHCP que depuis les ports de confiance (ceux qui mènent au vrai serveur).

### 🚀 Optimisation

- **Redondance DNS** : fournir plusieurs serveurs DNS aux clients :

    ```bash
    option domain-name-servers 8.8.8.8, 8.8.4.4;
    ```

- **Surveillance des ressources** (CPU, mémoire) avec **Nagios**, **Zabbix** ou **Prometheus**, pour garantir le service même en période de forte charge.

## <RdIcon name="bandage" /> Résolution des problèmes courants

### 📵 Aucune adresse n'est attribuée

- Vérifier le service :

    ```bash
    sudo systemctl status isc-dhcp-server
    ```

- Vérifier la connectivité physique entre le client et le serveur.
- Valider la configuration :

    ```bash
    sudo dhcpd -t
    ```

### ❌ Le service ne démarre pas

- Lire les journaux :

    ```bash
    journalctl -u isc-dhcp-server -e
    ```

- Vérifier que `INTERFACESv4` désigne une interface existante, dont l'adresse IP appartient à un `subnet` déclaré.
- Vérifier que le port 67 n'est pas déjà occupé par un autre service :

    ```bash
    sudo ss -ulnp | grep ':67'
    ```

### ⚔️ Conflits d'adresses IP

Deux appareils utilisent la même adresse, souvent une IP statique configurée à la main **dans** la plage dynamique.

- Sortir les adresses statiques de la plage `range`.
- Utiliser des réservations pour les appareils critiques.
- Réduire temporairement la durée des baux :

    ```bash
    default-lease-time 600;   # 10 minutes
    ```

### 📚 Adresses hors plage

Des clients reçoivent des adresses qui ne correspondent pas à la configuration : il y a probablement un **serveur DHCP non autorisé** sur le réseau.

- Détecter les serveurs DHCP présents :

    ```bash
    sudo nmap --script broadcast-dhcp-discover
    ```

- Activer le **DHCP snooping** sur les switchs.

### 🚈 Serveur lent

- Simplifier les options DHCP et éviter de surcharger le serveur.
- Surveiller les ressources avec `top` ou `htop` ; si le serveur sature, ajouter des ressources ou un second serveur.

### 🌐 Dépannage avancé

Capturer le trafic DHCP avec `tcpdump` (ou Wireshark) pour voir les échanges DORA :

```bash
sudo tcpdump -i ens5 -n port 67 or port 68
```

Si le service fonctionne sur certains réseaux et pas sur d'autres, vérifier le routage, les VLAN et la présence d'un **relais DHCP** (*DHCP relay*) sur le routeur.

## <RdIcon name="wrench" /> Maintenance

- **Sauvegarder** `dhcpd.conf`, `/etc/default/isc-dhcp-server` et la configuration réseau du serveur.
- **Surveiller** les baux (`/var/lib/dhcp/dhcpd.leases`) et les journaux pour détecter les anomalies.

## <RdIcon name="clipboard-check" /> À retenir

- **Installation** : `apt install isc-dhcp-server`, `dhcpd --version`.
- **Configuration** : `/etc/dhcp/dhcpd.conf` (paramètres globaux, `subnet`, `range`, `host` + `fixed-address`) et `/etc/default/isc-dhcp-server` (interface).
- **Validation et service** : `dhcpd -t`, `systemctl restart/enable/status isc-dhcp-server`.
- **Ports** : UDP **67** (serveur) et **68** (client).
- **Sécurité** : pare-feu, VLAN, baux courts sur les réseaux publics, **DHCP snooping** contre le spoofing et la starvation.
- **Dépannage** : `journalctl`, `ss -ulnp`, `tcpdump`, `nmap --script broadcast-dhcp-discover`.
