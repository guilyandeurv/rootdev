---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="link" /> VPN
<ais />

## <RdIcon name="book-open" /> Qu'est-ce qu'un VPN ?

Un **VPN** *(Virtual Private Network)* est un **tunnel sécurisé** qui permet à deux entités de communiquer à travers un réseau non sûr, comme Internet, comme si elles étaient sur le même réseau privé.

Pour se représenter le principe, on peut penser à un **sac postal scellé** envoyé entre deux agences : il circule par la poste publique, mais son contenu est protégé pendant tout le transport, et seuls l'expéditeur et le destinataire peuvent l'ouvrir.

Dans un VPN, chaque paquet d'origine est **encapsulé** dans un nouveau paquet qui traverse Internet. L'équipement à chaque extrémité du tunnel se charge de l'**encapsulation** à l'entrée et de la **désencapsulation** à la sortie.

![Tunnel VPN entre deux sites : le paquet d'origine est chiffré et encapsulé dans un nouveau paquet pour traverser Internet](./img/vpn-tunnel.svg)

Un simple tunnel ne suffit pas à faire un VPN. Il doit garantir quatre propriétés :

| **Propriété** | **Rôle** |
| --- | --- |
| **Authentification** | Vérifier l'**identité** des extrémités du tunnel |
| **Intégrité** | Garantir que le **contenu** n'a pas été modifié |
| **Confidentialité** | Garder le contenu **secret** grâce au chiffrement |
| **Anti-rejeu** | Garantir l'**unicité** des paquets : un paquet capturé ne peut pas être renvoyé plus tard |

On distingue deux approches :

- le **Secure VPN** chiffre et authentifie le trafic : il est conçu pour traverser des réseaux **non sûrs** comme Internet (IPsec, TLS, WireGuard) ;
- le **Trusted VPN** s'appuie sur la confiance accordée au réseau d'un **opérateur**, qui isole le trafic de chaque client sans forcément le chiffrer (MPLS). Il privilégie les performances.

## <RdIcon name="building-2" /> Le VPN d'entreprise

Selon qui gère les tunnels, on distingue le **VPN d'entreprise** et le **VPN d'opérateur**. Les deux ne s'excluent pas : une entreprise utilise souvent les deux.

Dans un VPN d'entreprise, l'entreprise gère **elle-même** les connexions entre ses sites, et entre ses postes nomades et ses sites.

![Les trois types de VPN d'entreprise : site à site, poste à site et poste à poste](./img/vpn-types.svg)

### 🏢 Site à site

Le VPN site à site relie **deux réseaux** : deux implantations d'une même entreprise, ou une entreprise et un partenaire. Les machines des deux réseaux communiquent avec leurs adresses IP privées.

Le tunnel est établi entre deux **équipements de bordure** (routeurs ou pare-feu), qui gèrent le chiffrement, l'authentification et le routage, parfois avec des processeurs dédiés.

| **Avantages** | **Inconvénients** |
| --- | --- |
| **Transparent** pour les postes utilisateurs | Nécessite des **équipements compatibles** aux deux extrémités |
| Fonctionne avec **tous types d'équipements** (imprimantes, téléphones IP…) | Le trafic entre sites doit être **filtré** strictement |
| **Performances** élevées | Le trafic n'est protégé **qu'entre les deux passerelles**, pas sur les réseaux locaux |
| Configuration **souple** et **contrôle fin** du trafic | Les extrémités doivent être identifiées précisément (adresses IP fixes recommandées) |

### 🧳 Poste à site (nomade)

Le VPN poste à site permet aux **utilisateurs distants** (télétravailleurs, commerciaux en déplacement) d'accéder aux ressources de l'entreprise.

Il nécessite un **équipement central** (pare-feu, routeur ou concentrateur VPN) et un **client VPN** sur le poste distant, parfois intégré au système d'exploitation.

| **Avantages** | **Inconvénients** |
| --- | --- |
| Accès depuis **n'importe quelle connexion Internet** | **Logiciel** à installer et à maintenir sur chaque poste |
| Chiffrement dès le **poste de l'utilisateur** | Baisse de **performances** due au chiffrement |
| | Certains réseaux (hôtels, Wi-Fi publics) **bloquent** les protocoles ou ports utilisés |
| | **Incompatibilités** possibles entre clients et concentrateurs |
| | Le chiffrement s'arrête au concentrateur central |
| | Un poste **volé** donne un point d'entrée vers le SI : authentification forte indispensable |

### 💻 Poste à poste

Le VPN poste à poste établit une connexion sécurisée entre **deux machines** (deux ordinateurs, ou un ordinateur et un serveur), sur le même réseau ou non. Il repose uniquement sur des **logiciels**.

| **Avantages** | **Inconvénients** |
| --- | --- |
| Protection de **bout en bout** des communications | Baisse de **performances** due au chiffrement logiciel |
| | Contraintes réseau : ports, pare-feu, traduction d'adresses (NAT) |
| | Inadapté aux **équipements simples** sur lesquels on ne peut rien installer |

### ⚖️ Bilan du VPN d'entreprise

| **Bénéfices** | **Limites** |
| --- | --- |
| **Indépendance** vis-à-vis des opérateurs, sans contrat spécifique | Adresses IP **fixes** recommandées |
| **Coûts** limités aux abonnements Internet | **Compétences** techniques nécessaires en interne |
| Grande **souplesse** de configuration | **Aucune garantie** de disponibilité |
| **Maîtrise** totale de la sécurité, authentification forte possible | **Performances** variables selon les connexions Internet |
| Adapté aux connexions **temporaires** | |

## <RdIcon name="radio-tower" /> Le VPN d'opérateur

Pour les entreprises qui ont des besoins élevés en **performances** et en **disponibilité**, le recours à un **opérateur** est recommandé, malgré un coût plus élevé.

L'opérateur construit un **réseau privé** entre les sites de l'entreprise. Il s'agit davantage d'un réseau de tunnels isolés que d'un VPN chiffré au sens strict : c'est un *Trusted VPN*.

Chaque site se raccorde à un **point de présence** *(POP)* de l'opérateur, par fibre, SDSL ou ADSL. L'opérateur relie ensuite les sites par des tunnels, le plus souvent avec la technologie **MPLS**. Trois topologies sont possibles :

![Topologies d'un VPN MPLS : en étoile, maillage complet et mixte](./img/mpls-topologies.svg)

- **en étoile** *(hub)* : tous les sites secondaires passent par le **site central** ;
- **maillage complet** *(full mesh)* : **tous les sites** communiquent directement entre eux ;
- **mixte** : seuls les **sites principaux** communiquent directement, les autres passent par eux.

L'opérateur gère le réseau et peut **prioriser** certains flux (voix, visioconférence).

| **Avantages** | **Inconvénients** |
| --- | --- |
| **Transparent** pour les utilisateurs | **Abonnements** coûteux |
| **Performances garanties** par contrat | Offres limitées sur les accès bas de gamme |
| Gestion de la **qualité de service** (QoS) | **Contraintes contractuelles** |
| **Interlocuteur unique** | **Dépendance** envers un seul opérateur |
| **Supervision** proactive par l'opérateur | **Pas de chiffrement natif** : il faut ajouter IPsec pour protéger les données |

## <RdIcon name="layers" /> Les principaux protocoles

Les protocoles VPN se classent selon la couche du modèle OSI à laquelle ils travaillent.

![Protocoles VPN classés par couche OSI, de la couche liaison à la couche application](./img/vpn-osi.svg)

### 2️⃣ Les VPN de couche 2

Ils encapsulent des **trames** de niveau 2. Ils sont progressivement remplacés par des protocoles de couche 3 et plus, plus souples.

- **PPTP** *(Point-to-Point Tunneling Protocol)* : protocole Microsoft, simple à mettre en place. Son authentification (MS-CHAPv2) et son chiffrement (MPPE) sont **cassés** : il ne doit plus être utilisé.
- **L2F** *(Layer 2 Forwarding)* : protocole Cisco de 1996, proche de PPTP. **Obsolète**.
- **L2TP** *(Layer 2 Tunneling Protocol)* : successeur de PPTP et L2F. Il ne chiffre rien lui-même : on l'associe à **IPsec** (L2TP/IPsec). Il est longtemps resté populaire grâce à sa prise en charge native par Windows.

### 👽 MPLS

**MPLS** *(Multiprotocol Label Switching)* se situe entre les couches 2 et 3 (on parle de « couche 2,5 »). Les paquets sont acheminés selon des **étiquettes** *(labels)* plutôt que selon leur adresse IP, ce qui permet d'isoler le trafic de chaque client. MPLS n'offre **aucun chiffrement** : on le couple souvent à IPsec.

### 3️⃣ Les VPN de couche 3 et plus

Ces protocoles travaillent directement sur les **paquets** IP ou au-dessus, ce qui les rend plus souples et explique leur popularité.

- **IPsec** *(IP Security)* : protocole de couche 3 normalisé, qui garantit la confidentialité, l'intégrité et l'authenticité des paquets IP. C'est la référence des VPN site à site. Il est détaillé dans le cours [VPN - IPSEC](./ipsec).
- **WireGuard** : protocole de couche 3 récent, au code très court et aux algorithmes modernes (ChaCha20-Poly1305, Curve25519). Il est intégré au noyau Linux depuis 2020.
- **SSL/TLS** : les « VPN SSL » utilisent **TLS** sur le port **443**, le même que HTTPS, ce qui leur permet de traverser la plupart des pare-feu. Ils sont accessibles par un client léger ou par le navigateur. **OpenVPN** repose sur TLS.
- **SSH** *(Secure Shell)* : surtout utilisé pour l'administration à distance et le transfert de fichiers, il permet aussi de créer des tunnels ponctuels (redirection de ports).

> ✅ **À retenir :** pour un nouveau déploiement, on privilégie **IPsec avec IKEv2**, **WireGuard** ou un VPN **TLS** (OpenVPN, TLS 1.2 minimum, idéalement 1.3). PPTP et L2F sont à proscrire.

## <RdIcon name="clipboard-check" /> À retenir

- Un VPN est un **tunnel** qui garantit l'**authentification**, l'**intégrité**, la **confidentialité** et l'**anti-rejeu**.
- Le **VPN d'entreprise** est géré en interne : **site à site**, **poste à site** (nomades) ou **poste à poste**.
- Le **VPN d'opérateur** (MPLS) garantit les performances, mais ne chiffre pas : il faut lui ajouter IPsec.
- Les protocoles de **couche 2** (PPTP, L2F) sont obsolètes ; L2TP s'utilise avec IPsec.
- Les protocoles modernes sont **IPsec/IKEv2**, **WireGuard** et les VPN **TLS**.
