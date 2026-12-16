---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="square-asterisk" /> Chiffrement symétrique
<ais />

## <RdIcon name="key-round" /> Le principe

En chiffrement symétrique, **la même clé** sert à chiffrer et à déchiffrer. L'expéditeur et le destinataire doivent donc partager ce secret **avant** de communiquer.

![Chiffrement symétrique : Alice chiffre avec la clé secrète, Bob déchiffre avec la même clé](./img/symetrique-principe.svg)

**Avantages :**

- très **rapide**, y compris sur de gros volumes, d'autant que les processeurs modernes intègrent des instructions dédiées (AES-NI) ;
- clés **courtes** pour un niveau de sécurité élevé (128 ou 256 bits).

**Inconvénients :**

- le **partage de la clé** : comment la transmettre sans qu'elle soit interceptée ? C'est le rôle du [chiffrement asymétrique](./asymetrique) et de l'échange Diffie-Hellman ;
- le **nombre de clés** : chaque paire de correspondants a besoin de sa propre clé. Pour *n* personnes, il en faut *n(n−1)/2*, soit 4 950 clés pour 100 personnes.

## <RdIcon name="history" /> Les chiffrements historiques

### 🏛️ Le chiffre de César

Chaque lettre est **décalée** d'un nombre fixe de positions dans l'alphabet. Avec un décalage de 3, A devient D, B devient E, etc. La clé est le décalage.

```
Clair :   B O N J O U R
Chiffré : E R Q M R X U   (décalage de 3)
```

Il n'existe que 25 décalages possibles : on les essaie tous en quelques secondes.

Deux variantes sont encore utilisées pour masquer un texte, sans aucune prétention de sécurité :

- **ROT13** : décalage de 13 lettres. Comme l'alphabet en compte 26, appliquer ROT13 deux fois redonne le texte d'origine ;
- **ROT47** : même principe sur les 94 caractères ASCII imprimables (lettres, chiffres, ponctuation).

### 🔤 Le chiffre de Vigenère

Le chiffre de Vigenère utilise un **mot-clé** : chaque lettre de la clé donne un décalage différent (A = 0, B = 1, C = 2…). La clé est répétée sur toute la longueur du message.

| | H | E | L | L | O |
| --- | --- | --- | --- | --- | --- |
| **Clé** | C | L | E | F | C |
| **Décalage** | 2 | 11 | 4 | 5 | 2 |
| **Chiffré** | J | P | P | Q | Q |

Les deux L du message ne donnent pas la même lettre chiffrée : l'analyse de fréquence simple ne suffit plus. Le chiffre a pourtant été cassé au XIXᵉ siècle (méthode de Babbage et Kasiski), en repérant la **longueur de la clé** grâce aux répétitions.

> ✅ **À retenir :** ces chiffrements sont pédagogiques. Ils ne protègent rien aujourd'hui.

## <RdIcon name="blocks" /> Chiffrement par bloc et par flot

Les algorithmes symétriques modernes se rangent en deux familles :

| | **Chiffrement par bloc** | **Chiffrement par flot** |
| --- | --- | --- |
| **Principe** | Découpe le message en **blocs de taille fixe** (128 bits pour AES) et chiffre chaque bloc | Génère une **suite pseudo-aléatoire** (keystream) combinée au message bit à bit |
| **Exemples** | AES, Camellia, (3DES, obsolète) | ChaCha20, (RC4, cassé) |
| **Usage** | Disques, fichiers, TLS, VPN | TLS sur mobiles, VPN WireGuard |

## <RdIcon name="shield" /> AES

**AES** *(Advanced Encryption Standard)* est l'algorithme symétrique de référence. Conçu sous le nom de **Rijndael** par deux chercheurs belges, Joan **Daemen** et Vincent **Rijmen**, il a remporté le concours lancé par le **NIST**, qui l'a normalisé en **2001** pour remplacer DES.

- Taille de bloc : **128 bits**.
- Taille de clé : **128, 192 ou 256 bits** (10, 12 ou 14 tours de transformation).
- Aucune attaque pratique connue à ce jour.

Un algorithme par bloc ne sait chiffrer qu'**un seul bloc**. Pour chiffrer un message plus long, on utilise un **mode opératoire**, qui définit comment enchaîner les blocs.

> 📖 ***Vecteur d'initialisation (IV)***
>
> Valeur aléatoire ou unique, non secrète, utilisée au début du chiffrement. Elle garantit que deux messages identiques chiffrés avec la même clé donnent deux textes chiffrés différents. Un IV ne doit **jamais être réutilisé** avec la même clé.

> ⚠️ **Attention :** le mode le plus simple, **ECB**, chiffre chaque bloc indépendamment. Deux blocs clairs identiques donnent deux blocs chiffrés identiques, ce qui laisse apparaître la structure du message. Il ne doit pas être utilisé.

## <RdIcon name="workflow" /> Les modes opératoires

### 🔗 CBC *(Cipher Block Chaining)*

Chaque bloc clair est combiné par **XOR** avec le bloc chiffré **précédent** avant d'être chiffré. Le premier bloc est combiné avec l'IV.

![Mode CBC : chaque bloc clair est combiné au bloc chiffré précédent avant chiffrement](./img/mode-cbc.svg)

- Chaque bloc chiffré dépend de **tous les blocs précédents**.
- Le chiffrement est **séquentiel** et ne peut pas être parallélisé, mais le déchiffrement peut l'être.
- Le message doit être **complété** (padding) jusqu'à un multiple de la taille de bloc. Une mauvaise gestion de ce bourrage a permis des attaques (*padding oracle*).
- **CBC-CS** *(Ciphertext Stealing)* évite le bourrage : le dernier bloc incomplet « emprunte » des octets à l'avant-dernier, et le texte chiffré a exactement la taille du texte clair.

### 🔢 CTR *(Counter)*

On chiffre un **compteur** (un nonce suivi d'un numéro de bloc), puis on combine le résultat par XOR avec le bloc clair.

![Mode CTR : un compteur chiffré produit le flux combiné au texte clair](./img/mode-ctr.svg)

- AES devient un **chiffrement par flot** : pas de bourrage.
- Chaque bloc est **indépendant** : chiffrement et déchiffrement sont parallélisables, et l'on peut déchiffrer un bloc au milieu du message.
- C'est la base de **GCM**, le mode le plus utilisé aujourd'hui (TLS 1.3, IPsec), qui ajoute un contrôle d'intégrité.

### 🔁 OFB *(Output Feedback)*

La sortie du chiffrement est **réinjectée** comme entrée du bloc suivant, en partant de l'IV. Le flux obtenu est combiné par XOR avec le texte clair.

![Mode OFB : la sortie du chiffrement est réinjectée comme entrée du bloc suivant](./img/mode-ofb.svg)

- Le flux ne dépend **que de la clé et de l'IV**, pas du message : il peut être calculé à l'avance.
- Une erreur de transmission ne touche que le bit concerné : elle ne se **propage pas**.
- Le traitement est séquentiel.

### ↪️ CFB *(Cipher Feedback)*

Proche d'OFB, mais c'est le **bloc chiffré** qui est réinjecté, et non la sortie brute du chiffrement.

![Mode CFB : le bloc chiffré est réinjecté comme entrée du chiffrement suivant](./img/mode-cfb.svg)

- Le chiffrement est **séquentiel**, mais le déchiffrement est parallélisable.
- Une erreur sur un bloc chiffré perturbe ce bloc et le **suivant**.

### 💽 XTS

**XTS** *(XEX-based Tweaked-codebook mode with ciphertext Stealing)* est conçu **exclusivement pour le chiffrement de disques**. Il utilise **deux clés** : la première chiffre les données, la seconde chiffre un **« tweak »** dérivé du numéro de secteur.

![Mode XTS : un tweak dérivé du numéro de secteur personnalise le chiffrement de chaque bloc](./img/mode-xts.svg)

- Deux secteurs au contenu identique produisent des données chiffrées différentes.
- La taille des données ne change pas : un secteur de 512 octets reste un secteur de 512 octets.
- Utilisé par **BitLocker**, **FileVault**, **LUKS** (dm-crypt) et VeraCrypt.

> ⚠️ **Attention :** aucun de ces modes ne garantit l'**intégrité**. Un attaquant peut modifier le texte chiffré sans être détecté. On leur préfère des modes **authentifiés** (AEAD), comme **AES-GCM** ou **ChaCha20-Poly1305**.

## <RdIcon name="waves" /> Le chiffrement par flot

### ⊕ L'opération XOR

Le **OU exclusif** (XOR, noté ⊕) compare deux bits : il donne 1 s'ils sont différents, 0 s'ils sont identiques.

| A | B | A ⊕ B |
| --- | --- | --- |
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

Sa propriété clé : **(A ⊕ B) ⊕ B = A**. Appliquer deux fois le même flux annule l'opération : la même fonction sert à chiffrer et à déchiffrer.

![Chiffrement par flot : un générateur produit un flux pseudo-aléatoire combiné au texte clair par XOR](./img/flot.svg)

> ⚠️ **Attention :** si le même flux est utilisé pour deux messages, un XOR entre les deux textes chiffrés élimine le flux et révèle le XOR des deux messages clairs. Le couple clé et nonce ne doit **jamais** être réutilisé.

### 💃 ChaCha20

**ChaCha20**, conçu par Daniel J. Bernstein, est l'algorithme de flot moderne de référence. Il combine trois éléments :

- une **clé** de 256 bits ;
- un **compteur** de bloc, incrémenté pour chaque bloc de 64 octets ;
- un **nonce** (valeur unique par message) de 96 bits.

Associé à l'authentificateur **Poly1305**, il forme **ChaCha20-Poly1305**, utilisé dans TLS 1.3, SSH et WireGuard. Il est très rapide **en logiciel**, ce qui en fait un bon choix sur les processeurs sans accélération AES (mobiles, objets connectés).

## <RdIcon name="clipboard-check" /> À retenir

- Le chiffrement symétrique utilise **une seule clé** partagée : rapide, mais la clé doit être échangée de façon sûre.
- César, ROT13 et Vigenère sont des chiffrements **historiques**, sans valeur de sécurité.
- **AES** (128, 192 ou 256 bits) est la référence du chiffrement par bloc ; il s'utilise avec un **mode opératoire**.
- **ECB** est à proscrire ; **CBC**, **CTR**, **OFB** et **CFB** nécessitent un **IV** unique ; **XTS** est réservé aux disques.
- Le chiffrement par flot repose sur le **XOR** avec un flux pseudo-aléatoire ; **ChaCha20** en est la référence.
- On privilégie les modes **authentifiés** : **AES-GCM** et **ChaCha20-Poly1305**.
