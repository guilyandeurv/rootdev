---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="spline" /> VPN - IPSEC
<ais />

## <RdIcon name="shield" /> IPsec en bref

**IPsec** *(IP Security)* est une suite de protocoles normalisés par l'IETF qui sécurise le trafic **au niveau IP** (couche 3). Toutes les applications en profitent sans modification. Il garantit :

- la **confidentialité** des données, par le chiffrement ;
- l'**intégrité** et l'**authenticité** de chaque paquet, par un HMAC ;
- la protection contre le **rejeu**, grâce à un numéro de séquence.

IPsec est la référence des VPN **site à site** entre routeurs ou pare-feu, et il est aussi utilisé pour les accès nomades.

## <RdIcon name="package" /> AH et ESP

IPsec propose deux protocoles de protection des paquets :

| | **AH** *(Authentication Header)* | **ESP** *(Encapsulating Security Payload)* |
| --- | --- | --- |
| **Protocole IP** | 51 | 50 |
| **Intégrité, authenticité** | ✅ (y compris l'en-tête IP) | ✅ (hors en-tête IP externe) |
| **Confidentialité** | ❌ Aucun chiffrement | ✅ Chiffrement |
| **Compatible NAT** | ❌ Le NAT modifie l'en-tête protégé | ✅ Avec NAT-Traversal (UDP 4500) |
| **Usage** | Rare | **Quasi systématique** |

> ✅ **À retenir :** en pratique, on utilise **ESP** avec un algorithme authentifié (AES-GCM) ou un couple chiffrement + HMAC (AES-CBC + SHA-256).

## <RdIcon name="layers" /> Les modes transport et tunnel

![Modes IPsec : en transport, l'en-tête IP d'origine est conservé ; en tunnel, tout le paquet est chiffré et encapsulé derrière un nouvel en-tête](./img/ipsec-modes.svg)

- **Mode transport** : l'en-tête IP d'origine est **conservé**, seule la charge utile (TCP/UDP et données) est protégée. Il est utilisé **de poste à poste**, quand les deux machines communiquent directement.
- **Mode tunnel** : le paquet d'origine **entier**, en-tête compris, est chiffré puis encapsulé derrière un **nouvel en-tête IP** qui porte les adresses des passerelles. Il est utilisé **entre passerelles**, pour un VPN site à site. Les adresses internes des réseaux restent cachées.

## <RdIcon name="handshake" /> IKE et les associations de sécurité

> 📖 ***Association de sécurité (SA)***
>
> Une SA *(Security Association)* est l'ensemble des paramètres convenus entre deux pairs pour protéger un flux : algorithmes, clés, durée de vie, numéros de séquence. Une SA est **unidirectionnelle** : un tunnel IPsec en utilise au moins deux, une par sens.

Les SA ne sont pas configurées à la main : elles sont négociées automatiquement par le protocole **IKE** *(Internet Key Exchange)*, sur le port **UDP 500**. La négociation se déroule en deux phases.

![Négociation IKE : la phase 1 établit un canal sécurisé entre les passerelles, la phase 2 négocie les SA IPsec qui protégeront les données](./img/ike-phases.svg)

### 1️⃣ Phase 1 : le canal de négociation (SA IKE)

Les deux passerelles établissent un **canal sécurisé** pour négocier la suite :

1. **Propositions** : l'initiateur propose des jeux de paramètres (chiffrement, intégrité, groupe Diffie-Hellman, durée de vie).
2. **Accord** : le répondeur choisit un jeu compatible ; les deux réalisent un **échange Diffie-Hellman**.
3. **Authentification** mutuelle, par **clé pré-partagée** (PSK) ou par **certificats**.
4. **Dérivation des clés** : la **SA IKE** est établie.

### 2️⃣ Phase 2 : les SA IPsec

Protégées par le canal de la phase 1, les passerelles négocient les **SA IPsec** qui chiffreront les données :

1. Choix du **transform-set** : protocole (ESP), algorithmes de chiffrement et d'intégrité.
2. Définition du **trafic à protéger** (réseaux source et destination).
3. Création des **SA IPsec**, avec leur durée de vie.
4. Les données circulent dans le tunnel **ESP**. À l'expiration de la durée de vie, de nouvelles clés sont négociées.

> 💡 **IKEv1 ou IKEv2 ?** IKEv2 (RFC 7296) simplifie la négociation (4 messages au lieu de 6 à 9), intègre NAT-Traversal et la détection de pair inactif, et résiste mieux aux attaques par déni de service. L'ANSSI recommande **IKEv2** ; IKEv1 est considéré comme obsolète.

## <RdIcon name="terminal" /> Exemple de configuration sur Cisco IOS

### 🗺️ La topologie

Un PC du réseau A doit joindre un serveur du réseau B. Les deux réseaux sont reliés par trois routeurs. Le tunnel est monté entre **R1** et **R3** ; **R2**, qui joue le rôle d'Internet, ne voit passer que des paquets chiffrés.

![Topologie : PC, R1, R2, R3 et serveur, avec un tunnel IPsec entre R1 et R3](./img/ipsec-topologie.svg)

| **Équipement** | **Interface** | **Adresse** |
| --- | --- | --- |
| PC | — | 192.168.1.10/24, passerelle 192.168.1.1 |
| R1 | Fa0/1 (LAN A) | 192.168.1.1/24 |
| R1 | Fa0/0 (vers R2) | 10.1.1.1/30 |
| R2 | Fa0/0 / Fa0/1 | 10.1.1.2/30 / 10.2.2.1/30 |
| R3 | Fa0/0 (vers R2) | 10.2.2.2/30 |
| R3 | Fa0/1 (LAN B) | 192.168.3.1/24 |
| Serveur | — | 192.168.3.10/24, passerelle 192.168.3.1 |

### 🧭 Le routage de base

Avant le VPN, les réseaux doivent se joindre. Ici, on utilise **RIP version 2** ; OSPF ou des routes statiques conviendraient aussi. Exemple sur R1 :

```
R1(config)# router rip
R1(config-router)# version 2
R1(config-router)# no auto-summary
R1(config-router)# network 192.168.1.0
R1(config-router)# network 10.1.1.0
```

La commande `no auto-summary` empêche RIP de résumer les réseaux à leur classe d'origine, ce qui fausserait le routage avec des sous-réseaux comme 10.1.1.0/30. R2 annonce `10.1.1.0` et `10.2.2.0` ; R3 annonce `10.2.2.0` et `192.168.3.0`.

Un `ping 192.168.3.10` depuis le PC doit réussir **avant** de configurer le VPN.

### 🔐 La configuration IPsec de R1

La configuration ne concerne que **R1 et R3**. Le contenu suit les six étapes classiques d'un VPN IOS en IKEv1.

**1. Activer ISAKMP** (activé par défaut sur les IOS qui intègrent la cryptographie) :

```
R1(config)# crypto isakmp enable
```

**2. Définir la politique de phase 1 :**

```
R1(config)# crypto isakmp policy 10
R1(config-isakmp)# authentication pre-share
R1(config-isakmp)# encryption aes 256
R1(config-isakmp)# hash sha256
R1(config-isakmp)# group 14
R1(config-isakmp)# lifetime 3600
```

| **Commande** | **Rôle** |
| --- | --- |
| `authentication pre-share` | Authentification par clé pré-partagée |
| `encryption aes 256` | Chiffrement AES avec une clé de 256 bits |
| `hash sha256` | Intégrité par SHA-256 |
| `group 14` | Groupe Diffie-Hellman 14 (2 048 bits) |
| `lifetime 3600` | La SA IKE est renégociée toutes les heures |

> ⚠️ **Attention :** les anciens supports de cours utilisent souvent `hash sha` (SHA-1) et `group 5` (1 536 bits). Ces valeurs sont aujourd'hui **trop faibles** : on utilise SHA-256 ou plus, et le groupe **14** au minimum, idéalement **19** ou **20** (courbes elliptiques). Certains simulateurs, comme Packet Tracer, ne proposent pas ces valeurs.

**3. Déclarer la clé pré-partagée** et l'adresse du pair :

```
R1(config)# crypto isakmp key UneCleLongueEtAleatoire address 10.2.2.2
```

**4. Définir le transform-set** (paramètres de la phase 2) :

```
R1(config)# crypto ipsec transform-set 50 esp-aes 256 esp-sha256-hmac
R1(cfg-crypto-trans)# mode tunnel
```

`esp` désigne le protocole ESP. Le transform-set doit être **identique** sur les deux routeurs.

**5. Créer l'ACL du trafic à protéger :**

```
R1(config)# access-list 101 permit ip 192.168.1.0 0.0.0.255 192.168.3.0 0.0.0.255
```

Le trafic qui correspond à cette ACL passera dans le tunnel ; le reste sera routé normalement.

**6. Créer la crypto map et l'appliquer à l'interface de sortie :**

```
R1(config)# crypto map VPN-R1-R3 10 ipsec-isakmp
R1(config-crypto-map)# set peer 10.2.2.2
R1(config-crypto-map)# set transform-set 50
R1(config-crypto-map)# set security-association lifetime seconds 900
R1(config-crypto-map)# match address 101
R1(config-crypto-map)# exit
R1(config)# interface FastEthernet0/0
R1(config-if)# crypto map VPN-R1-R3
```

La crypto map rassemble tout : le **pair** distant, le **transform-set**, la **durée de vie** des SA IPsec (15 minutes) et l'**ACL** du trafic. Le routeur confirme l'activation par le message `ISAKMP is ON`.

### 🔁 La configuration de R3

R3 reçoit la configuration **symétrique** : mêmes paramètres de phase 1 et 2, même clé, mais le pair et l'ACL sont inversés.

```
R3(config)# crypto isakmp policy 10
R3(config-isakmp)# authentication pre-share
R3(config-isakmp)# encryption aes 256
R3(config-isakmp)# hash sha256
R3(config-isakmp)# group 14
R3(config-isakmp)# lifetime 3600
R3(config)# crypto isakmp key UneCleLongueEtAleatoire address 10.1.1.1
R3(config)# crypto ipsec transform-set 50 esp-aes 256 esp-sha256-hmac
R3(config)# access-list 101 permit ip 192.168.3.0 0.0.0.255 192.168.1.0 0.0.0.255
R3(config)# crypto map VPN-R3-R1 10 ipsec-isakmp
R3(config-crypto-map)# set peer 10.1.1.1
R3(config-crypto-map)# set transform-set 50
R3(config-crypto-map)# set security-association lifetime seconds 900
R3(config-crypto-map)# match address 101
R3(config)# interface FastEthernet0/0
R3(config-if)# crypto map VPN-R3-R1
```

### ✅ Vérifications

Lancer un `ping 192.168.3.10` depuis le PC : le premier paquet peut être perdu pendant la négociation du tunnel. Puis, sur R1 et R3 :

| **Commande** | **Ce qu'elle montre** |
| --- | --- |
| `show crypto isakmp sa` | La SA de phase 1 ; l'état `QM_IDLE` indique qu'elle est établie |
| `show crypto ipsec sa` | Les SA de phase 2 et les compteurs `#pkts encaps` / `#pkts decaps`, qui augmentent avec le trafic chiffré |
| `show crypto map` | La crypto map : pair, transform-set, ACL et interface |

Si l'on capture le trafic entre R1 et R2, on ne voit plus que des paquets **ESP** entre 10.1.1.1 et 10.2.2.2 : les adresses du PC et du serveur ne sont plus visibles.

### 🆕 L'équivalent en IKEv2

Sur un IOS récent, la phase 1 se configure en IKEv2 avec des blocs dédiés. Exemple sur R1 :

```
crypto ikev2 proposal PROP-R1
 encryption aes-cbc-256
 integrity sha256
 group 19
crypto ikev2 policy POL-R1
 proposal PROP-R1
crypto ikev2 keyring KR-R1
 peer R3
  address 10.2.2.2
  pre-shared-key UneCleLongueEtAleatoire
crypto ikev2 profile PROFIL-R1
 match identity remote address 10.2.2.2 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KR-R1
crypto map VPN-R1-R3 10 ipsec-isakmp
 set ikev2-profile PROFIL-R1
```

Le transform-set, l'ACL et l'application de la crypto map sur l'interface restent identiques. La vérification se fait avec `show crypto ikev2 sa`.

> 💡 En production, on préfère souvent des interfaces tunnel (**VTI**, *Virtual Tunnel Interface*) aux crypto maps : le tunnel devient une interface routable, plus simple à superviser et compatible avec les protocoles de routage dynamique.

## <RdIcon name="clipboard-check" /> À retenir

- IPsec sécurise le trafic **IP** : confidentialité, intégrité, authenticité et anti-rejeu.
- **ESP** chiffre et authentifie ; **AH** authentifie seulement et n'est pas compatible avec le NAT.
- Le mode **transport** protège la charge utile (poste à poste) ; le mode **tunnel** encapsule tout le paquet (entre passerelles).
- **IKE** négocie les SA en deux phases : **phase 1** (canal sécurisé, SA IKE), puis **phase 2** (SA IPsec).
- Paramètres actuels : **IKEv2**, **AES-256** (ou AES-GCM), **SHA-256** ou plus, groupe DH **14** au minimum (19 ou 20 de préférence).
- Sur Cisco IOS : politique ISAKMP, clé, transform-set, ACL, crypto map appliquée à l'interface, puis `show crypto isakmp sa` et `show crypto ipsec sa`.
