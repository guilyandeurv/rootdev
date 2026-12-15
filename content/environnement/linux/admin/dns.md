---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="contact" /> Serveur DNS
<ais />

## <RdIcon name="signpost" /> Introduction

Le **DNS** (*Domain Name System*) est un service fondamental d'Internet : il traduit les noms de domaine (ex. `www.example.com`) en **adresses IP** compréhensibles par les machines.

Il fonctionne comme un annuaire automatique : quand on saisit une URL, le DNS trouve l'adresse IP correspondante pour établir la connexion. Sans lui, il faudrait mémoriser l'adresse IP de chaque site. Il repose sur une structure **hiérarchique** et **décentralisée**.

Les composants principaux :

- **Nom de domaine** : un nom facile à retenir, comme `www.google.com`
- **Adresse IP** : l'identifiant numérique correspondant (ex. `142.250.190.46`)
- **Serveur DNS** : l'infrastructure qui convertit les noms en adresses IP

> 📖 Le fonctionnement général du DNS (TLD, domaines, déroulement d'une requête) est détaillé dans la page [Le Domain Name System](/reseaux/dns). Ce cours se concentre sur la mise en place d'un serveur sous Linux.

### 🗂️ `/etc/hosts` ou serveur DNS ?

Linux dispose de deux moyens principaux pour associer noms d'hôtes et adresses IP :

| | **Fichier `/etc/hosts`** | **Service DNS** |
| --- | --- | --- |
| **Principe** | Table locale nom ↔ IP, lue en premier | Réseau hiérarchique et distribué de serveurs |
| **Points forts** | Local, rapide, indépendant de tout autre service | Un seul endroit à administrer ; peut transmettre la requête à un autre serveur |
| **Faiblesses** | Doit être synchronisé à la main sur **tous** les hôtes à chaque modification | Sa panne entraîne celle des services qui en dépendent ; latence de résolution |

Le fichier `/etc/resolv.conf` indique quels serveurs DNS la machine interroge. Dans tous les cas, les faiblesses du DNS se surmontent en mettant en place de la **redondance** (serveur primaire + secondaire).

## <RdIcon name="download" /> Installer BIND

**BIND** (*Berkeley Internet Name Domain*) est le serveur DNS de référence sous Linux. Son démon s'appelle `named`.

### 🐧 Debian / Ubuntu

```bash
sudo apt update
sudo apt install bind9 bind9utils bind9-doc
```

### 🟥 Red Hat / Rocky / Fedora

```bash
sudo dnf install bind bind-utils
```

### 🔧 Vérification et activation

```bash
sudo systemctl status named      # le service s'appelle named (bind9 est un alias sur Debian)
sudo systemctl enable --now named
dig @localhost example.com       # interroger le serveur local
```

## <RdIcon name="file-cog" /> Configurer une zone DNS

Une **zone DNS** est une partie de l'arborescence DNS dont le serveur a la charge : elle contient les **enregistrements** d'un domaine (A pour les adresses IP, CNAME pour les alias, MX pour la messagerie…).

### 📝 Fichiers de configuration

| Debian / Ubuntu | Red Hat | Rôle |
| --- | --- | --- |
| `/etc/bind/named.conf` | `/etc/named.conf` | Fichier principal, qui inclut les autres |
| `/etc/bind/named.conf.options` | *(dans `named.conf`)* | Options globales du serveur |
| `/etc/bind/named.conf.local` | *(dans `named.conf`)* | Déclaration des zones locales |
| `/etc/bind/zones/` *(à créer)* | `/var/named/` | Fichiers de zone |

### 🔧 Déclarer la zone

Dans `/etc/bind/named.conf.local` :

```bash
zone "example.com" {
    type master;
    file "/etc/bind/zones/db.example.com";
};
```

La zone `example.com` est déclarée comme **zone maître** (primaire), avec son fichier de zone associé.

### 🔧 Créer le fichier de zone

```bash
sudo mkdir -p /etc/bind/zones
sudo nano /etc/bind/zones/db.example.com
```

```bash
$TTL    86400
@       IN      SOA     ns1.example.com. admin.example.com. (
                    2025041601 ; Serial
                    3600       ; Refresh
                    1800       ; Retry
                    1209600    ; Expire
                    86400 )    ; Minimum TTL

; Serveurs de noms de la zone
@       IN      NS      ns1.example.com.
@       IN      NS      ns2.example.com.

; Serveur de messagerie du domaine
@       IN      MX 10   mail.example.com.

; Adresses
ns1     IN      A       192.168.1.10
ns2     IN      A       192.168.1.11
@       IN      A       192.168.1.20
www     IN      A       192.168.1.20
mail    IN      A       192.168.1.30
```

::: info 🔍 Lire un fichier de zone
- `@` désigne le domaine de la zone lui-même (`example.com`).
- Un nom **sans point final** est complété par le domaine : `www` devient `www.example.com`. Un nom **avec point final** (`mail.example.com.`) est absolu : oublier ce point est une erreur classique.
- Une ligne qui ne commence pas par un nom reprend le nom de la ligne **précédente**. C'est pourquoi le `MX` est écrit avec `@` : placé sous la ligne `mail`, il aurait été rattaché à `mail.example.com` et non au domaine.
- Dans le SOA, `admin.example.com.` est l'adresse mail de l'administrateur (`admin@example.com`).
:::

### 📋 Types d'enregistrements

| Type | Rôle |
| --- | --- |
| **SOA** | Autorité sur la zone et ses paramètres (numéro de série, délais de rafraîchissement) |
| **NS** | Serveurs DNS faisant autorité pour la zone |
| **A** / **AAAA** | Nom → adresse IPv4 / IPv6 |
| **CNAME** | Alias vers un autre nom |
| **MX** | Serveur de messagerie du domaine (avec une priorité) |
| **PTR** | Adresse IP → nom (résolution inverse) |

> ⚠️ À **chaque modification** d'une zone, il faut incrémenter le **numéro de série** (`Serial`), sinon les serveurs secondaires ne récupèrent pas les changements. Format courant : `AAAAMMJJnn`.

### 🔁 Zone inverse (facultatif)

Pour que la résolution inverse (`dig -x`) fonctionne, on déclare aussi une zone `in-addr.arpa`, avec les octets du réseau **à l'envers** :

```bash
zone "1.168.192.in-addr.arpa" {
    type master;
    file "/etc/bind/zones/db.192.168.1";
};
```

```bash
$TTL    86400
@       IN      SOA     ns1.example.com. admin.example.com. (
                    2025041601 3600 1800 1209600 86400 )
@       IN      NS      ns1.example.com.
10      IN      PTR     ns1.example.com.
20      IN      PTR     www.example.com.
30      IN      PTR     mail.example.com.
```

### ✅ Vérifier puis recharger

On vérifie toujours la syntaxe **avant** de recharger le service :

```bash
sudo named-checkconf
sudo named-checkzone example.com /etc/bind/zones/db.example.com
sudo systemctl reload named      # ou : sudo rndc reload
```

## <RdIcon name="search-check" /> Tester le serveur DNS

### 🔧 Outils

- **`dig`** : outil principal, réponse détaillée
- **`nslookup`** : alternative simple
- **`host`** : requêtes rapides

### 🔍 Tests essentiels

```bash
dig @192.168.1.10 example.com          # enregistrement A (par défaut)
dig @192.168.1.10 www.example.com A
dig @192.168.1.10 example.com MX
dig @192.168.1.10 example.com NS
dig @192.168.1.10 -x 192.168.1.20      # résolution inverse (zone in-addr.arpa requise)
dig @192.168.1.10 example.com +short   # réponse seule
```

La syntaxe `@serveur` force l'interrogation d'un serveur précis, sans passer par ceux de `/etc/resolv.conf`. Dans la sortie, le statut `NOERROR` et le drapeau `aa` (*authoritative answer*) confirment que le serveur répond bien pour sa zone.

```bash
nslookup example.com 192.168.1.10
host example.com 192.168.1.10
```

Pour un domaine public, la propagation peut être vérifiée avec des services en ligne comme [DNSstuff](https://www.dnsstuff.com/) ou [MXToolbox](https://mxtoolbox.com/).

## <RdIcon name="shield" /> Sécuriser le serveur DNS

Un serveur DNS mal protégé est exposé à l'**empoisonnement de cache**, au **DDoS** (notamment par amplification) et aux **fuites d'informations** sur l'infrastructure.

### 1. Mises à jour régulières

```bash
sudo apt update && sudo apt install --only-upgrade bind9
```

### 2. Contrôle d'accès et récursion

On définit une **ACL** des clients de confiance, puis on limite à elle les requêtes et la récursion. Si le serveur sert uniquement ses propres zones (serveur faisant autorité), on **désactive la récursion**.

Exemple de `/etc/bind/named.conf.options` (un seul bloc `options` par serveur) :

```bash
acl "trusted" {
    192.168.1.0/24;
    localhost;
};

options {
    directory "/var/cache/bind";

    // N'écouter que sur certaines interfaces
    listen-on { 127.0.0.1; 192.168.1.10; };

    // Qui peut interroger le serveur, et lui demander de résoudre pour lui
    allow-query { trusted; };
    allow-recursion { trusted; };
    // recursion no;   // si le serveur ne fait qu'autorité sur ses zones

    // Pas de transfert de zone par défaut
    allow-transfer { none; };

    // Valider les signatures DNSSEC des réponses reçues
    dnssec-validation auto;
};
```

### 3. Transferts de zone

Un transfert de zone copie **toute** la zone : on le limite aux seuls serveurs secondaires.

```bash
zone "example.com" {
    type master;
    file "/etc/bind/zones/db.example.com";
    allow-transfer { 192.168.1.11; };
};
```

### 4. DNSSEC

**DNSSEC** signe cryptographiquement les réponses DNS pour garantir leur authenticité. `dnssec-validation auto;` fait vérifier ces signatures par le serveur.

::: info 🔍 `dnssec-enable`
On trouve encore `dnssec-enable yes;` dans de nombreux tutoriels : cette option a été **supprimée** des versions récentes de BIND (9.16 et suivantes), où DNSSEC est toujours actif. La garder provoque une erreur au démarrage.
:::

### 5. Journalisation

```bash
logging {
    channel default_file {
        file "/var/log/named/named.log" versions 3 size 5m;
        severity info;
        print-time yes;
    };
    category default { default_file; };
};
```

```bash
sudo mkdir -p /var/log/named && sudo chown bind:bind /var/log/named
```

### 6. Chiffrement : DNS over TLS

Depuis BIND 9.18, le serveur peut chiffrer les échanges avec ses clients (**DoT**, port **853**) :

```bash
tls local-tls {
    cert-file "/etc/bind/tls/cert.pem";
    key-file  "/etc/bind/tls/key.pem";
};

options {
    listen-on port 853 tls local-tls { any; };
};
```

### 7. Pare-feu

Le DNS utilise le port **53** en **UDP** (requêtes) et en **TCP** (grosses réponses, transferts de zone). On ne l'ouvre qu'aux sources fiables :

```bash
sudo ufw allow from 192.168.1.0/24 to any port 53
```

## <RdIcon name="bandage" /> Dépannage

### 🔧 Outils de diagnostic

- **`dig`**, **`nslookup`**, **`host`** : tester la résolution
- **`systemctl status named`**, **`journalctl -u named`** : état et journaux du service
- **`named-checkconf`**, **`named-checkzone`** : vérification de la syntaxe

### 🔍 Problèmes et solutions

**Résolution lente ou impossible**

- Vérifier la connectivité réseau : `ping 8.8.8.8`
- Vérifier la configuration : `named-checkconf` et `named-checkzone`
- Consulter les journaux : `journalctl -u named` ou `/var/log/named/named.log`

**Le serveur ne répond pas**

- Redémarrer le service : `sudo systemctl restart named`
- Vérifier qu'il écoute sur le port 53 :

    ```bash
    sudo ss -tulnp | grep ':53'
    ```

**Cache DNS corrompu ou obsolète**

```bash
sudo rndc flush
```

**Erreurs de zone**

- Vérifier la syntaxe avec `named-checkzone`.
- Vérifier le SOA et penser à incrémenter le numéro de série.

## <RdIcon name="clipboard-check" /> À retenir

- **DNS** : traduction nom ↔ IP, structure hiérarchique ; `/etc/hosts` pour du local, DNS pour du centralisé, redondance indispensable.
- **BIND** (`named`) : `apt install bind9` / `dnf install bind`.
- **Configuration** : `named.conf.options` (options globales), `named.conf.local` (zones), fichiers de zone (SOA, NS, A, MX, CNAME, PTR) ; incrémenter le **Serial** à chaque modification.
- **Vérification** : `named-checkconf`, `named-checkzone`, puis `dig @serveur nom type`.
- **Sécurité** : mises à jour, ACL, récursion limitée, transferts restreints, DNSSEC, journalisation, DoT, pare-feu (port 53 UDP/TCP).
- **Dépannage** : `journalctl -u named`, `ss -tulnp`, `rndc flush`.
