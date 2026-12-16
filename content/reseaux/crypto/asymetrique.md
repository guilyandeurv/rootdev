---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="key-square" /> Chiffrement asymétrique
<ais />

## <RdIcon name="key-round" /> Le principe

Le chiffrement asymétrique, ou **à clé publique**, répond au problème principal du chiffrement symétrique : **comment échanger une clé** avec quelqu'un sans canal sûr ?

Chaque personne possède une **paire de clés** liées mathématiquement :

- une **clé publique**, diffusée librement : elle sert à **chiffrer** ;
- une **clé privée**, qui ne quitte jamais son propriétaire : elle sert à **déchiffrer**.

![Chiffrement asymétrique : Alice chiffre avec la clé publique de Bob, seul Bob peut déchiffrer avec sa clé privée](./img/asymetrique-principe.svg)

Pour écrire à Bob, Alice récupère sa clé publique et chiffre le message. Seule la clé privée de Bob peut le déchiffrer : même Alice ne peut plus relire le message chiffré.

Il est impossible, en pratique, de retrouver la clé privée à partir de la clé publique. Cette sécurité repose sur des problèmes mathématiques **difficiles** : factoriser un très grand nombre (RSA) ou calculer un logarithme discret (Diffie-Hellman, courbes elliptiques).

L'opération inverse est aussi possible : ce qui est chiffré avec la **clé privée** peut être vérifié par tous avec la **clé publique**. C'est le principe de la **signature numérique**, détaillée dans le cours sur les [fonctions de hachage](./hash).

| | **Symétrique** | **Asymétrique** |
| --- | --- | --- |
| **Clés** | Une clé secrète partagée | Une paire : publique et privée |
| **Vitesse** | Très rapide | Lent (100 à 1 000 fois plus) |
| **Taille de clé** | 128 à 256 bits | 2 048 à 4 096 bits (RSA) |
| **Échange de clé** | Problématique | Résolu : la clé publique peut circuler |
| **Exemples** | AES, ChaCha20 | RSA, ECC, Diffie-Hellman |

## <RdIcon name="sigma" /> RSA

**RSA** est publié en **1977** par Ron **R**ivest, Adi **S**hamir et Leonard **A**dleman. Sa sécurité repose sur la difficulté de **factoriser** le produit de deux grands nombres premiers.

### 🧮 Générer les clés

1. Choisir deux grands nombres premiers **p** et **q**, gardés secrets.
2. Calculer **n = p × q**. C'est le **module**, dont la taille en bits est la taille de la clé.
3. Calculer **φ(n) = (p − 1)(q − 1)**.
4. Choisir un exposant **e**, premier avec φ(n) (en pratique, souvent 65 537).
5. Calculer **d** tel que **d × e ≡ 1 (mod φ(n))**.

La **clé publique** est le couple **(n, e)** ; la **clé privée** est **d**.

### 🔐 Chiffrer et déchiffrer

- Chiffrement : **C ≡ Mᵉ mod n**
- Déchiffrement : **M ≡ Cᵈ mod n**

**Exemple avec de petits nombres :**

| **Étape** | **Calcul** |
| --- | --- |
| Nombres premiers | p = 5, q = 11 |
| Module | n = 5 × 11 = **55** |
| φ(n) | (5 − 1) × (11 − 1) = 40 |
| Exposant public | e = **3** (premier avec 40) |
| Exposant privé | d = **27**, car 3 × 27 = 81 = 2 × 40 + 1 |
| Chiffrement de M = 7 | C = 7³ mod 55 = 343 mod 55 = **13** |
| Déchiffrement | M = 13²⁷ mod 55 = **7** ✔️ |

Un attaquant connaît n = 55 et e = 3. Pour trouver d, il doit retrouver p et q. Avec 55, c'est immédiat ; avec un module de 3 072 bits (plus de 900 chiffres), c'est hors de portée.

> ⚠️ **Attention :** RSA ne s'utilise jamais « tel quel » comme dans cet exemple. On ajoute un **bourrage aléatoire** (OAEP pour le chiffrement, PSS pour la signature), sinon un même message donne toujours le même chiffré.

### 📏 Quelle taille de clé ?

L'ANSSI recommande :

- **2 048 bits** au minimum, pour une utilisation jusqu'en **2030** ;
- **3 072 bits** au-delà de 2030.

Les **courbes elliptiques** (ECC) offrent la même sécurité avec des clés bien plus courtes : une clé de 256 bits (P-256, Curve25519) équivaut à une clé RSA de 3 072 bits.

## <RdIcon name="terminal" /> Manipuler des clés RSA

### 🐧 Avec OpenSSL

Générer une clé privée de 3 072 bits :

```bash
openssl genrsa -out cle.pem 3072
```

En extraire la clé publique, que l'on peut diffuser :

```bash
openssl rsa -in cle.pem -pubout -out pub.pem
```

Chiffrer un court message avec la clé publique (bourrage OAEP), puis le déchiffrer avec la clé privée :

```bash
echo "Message secret" > clair.txt
openssl pkeyutl -encrypt -pubin -inkey pub.pem -pkeyopt rsa_padding_mode:oaep -in clair.txt -out chiffre.bin
openssl pkeyutl -decrypt -inkey cle.pem -pkeyopt rsa_padding_mode:oaep -in chiffre.bin
```

> ⚠️ **Attention :** le fichier `cle.pem` contient la clé privée. Il ne doit jamais être partagé, et il est préférable de le protéger par une phrase de passe.

### 🧑‍🍳 Avec CyberChef

[CyberChef](https://cyberchef.io/) propose les mêmes opérations dans le navigateur :

- **Generate RSA Key Pair** génère une paire de clés (1 024, 2 048 ou 4 096 bits ; choisir au moins 2 048) ;
- **RSA Encrypt** chiffre un message avec la clé publique. Choisir le schéma **RSA-OAEP** et un *Message Digest* **SHA-256** ou supérieur ;
- **RSA Decrypt** déchiffre avec la clé privée, en reprenant les mêmes paramètres.

Le résultat du chiffrement est binaire : pour le copier-coller sans perte, on le convertit avec **To Hex**, puis on le reconvertit avec **From Hex** avant de le déchiffrer.

> ⚠️ **Attention :** CyberChef est un outil pédagogique. Ne jamais y coller une clé privée réelle.

## <RdIcon name="arrow-left-right" /> L'échange Diffie-Hellman

En **1976**, Whitfield **Diffie** et Martin **Hellman** publient une méthode qui permet à deux personnes de se mettre d'accord sur un **secret commun**, en ne s'échangeant que des valeurs publiques.

> 📖 ***Diffie-Hellman n'est pas un algorithme de chiffrement***
>
> Diffie-Hellman ne chiffre aucun message : c'est un protocole d'**échange de clés**. Le secret commun obtenu sert ensuite de clé à un algorithme **symétrique** comme AES.

L'analogie des pots de peinture illustre le principe :

![Diffie-Hellman expliqué avec des pots de peinture : chacun mélange un secret à une couleur commune, échange le mélange, puis y ajoute à nouveau son secret](./img/diffie-hellman.svg)

1. Alice et Bob conviennent publiquement d'une **couleur commune** (le jaune).
2. Chacun choisit une **couleur secrète** (rouge pour Alice, bleu pour Bob).
3. Chacun mélange sa couleur secrète à la couleur commune, puis **envoie son mélange** à l'autre. Un espion voit passer les deux mélanges.
4. Chacun ajoute **sa couleur secrète** au mélange reçu. Alice et Bob obtiennent la **même couleur finale** (jaune + rouge + bleu).

L'espion connaît le jaune et les deux mélanges, mais il ne sait pas « démélanger » une peinture pour retrouver les couleurs secrètes. En mathématiques, ce mélange correspond à une **exponentiation modulaire**, facile à calculer mais très difficile à inverser.

Aujourd'hui, on utilise surtout sa variante sur courbes elliptiques, **ECDHE** (X25519), avec des clés **éphémères** renouvelées à chaque session. Si une clé privée est volée plus tard, les sessions passées restent protégées : c'est la **confidentialité persistante** *(Perfect Forward Secrecy)*.

## <RdIcon name="combine" /> Le chiffrement hybride

Le chiffrement asymétrique est trop **lent** pour chiffrer de gros volumes. Le chiffrement symétrique est rapide, mais pose le problème de l'**échange de clé**. Le chiffrement hybride combine les deux :

![Chiffrement hybride : une clé de session symétrique chiffre les données, et la clé publique du destinataire chiffre la clé de session](./img/hybride.svg)

1. L'expéditeur génère une **clé de session** symétrique aléatoire.
2. Il chiffre les **données** avec cette clé (AES).
3. Il chiffre la **clé de session** avec la **clé publique** du destinataire (RSA), ou la dérive d'un échange Diffie-Hellman.
4. Le destinataire récupère la clé de session avec sa **clé privée**, puis déchiffre les données.

C'est le fonctionnement de **TLS** (HTTPS), de **SSH**, des **VPN**, de **PGP** et de **S/MIME**.

## <RdIcon name="atom" /> Et l'ordinateur quantique ?

Un ordinateur quantique suffisamment puissant pourrait, grâce à l'algorithme de **Shor**, casser **RSA**, **Diffie-Hellman** et les **courbes elliptiques**. Le chiffrement symétrique est moins exposé : doubler la taille de clé suffit (AES-256).

En **août 2024**, le NIST a publié les premières normes de **cryptographie post-quantique** :

| **Norme** | **Algorithme** | **Usage** |
| --- | --- | --- |
| FIPS 203 | **ML-KEM** (ex-Kyber) | Échange de clés |
| FIPS 204 | **ML-DSA** (ex-Dilithium) | Signature |
| FIPS 205 | **SLH-DSA** (ex-SPHINCS+) | Signature |

L'ANSSI recommande une transition **hybride** : combiner un algorithme classique éprouvé et un algorithme post-quantique, pour rester protégé même si l'un des deux est cassé. Navigateurs et serveurs utilisent déjà l'échange hybride **X25519MLKEM768** dans TLS.

> 💡 La menace est déjà actuelle pour les données à longue durée de vie : un attaquant peut **enregistrer aujourd'hui** des échanges chiffrés pour les **déchiffrer demain** *(harvest now, decrypt later)*.

## <RdIcon name="clipboard-check" /> À retenir

- Le chiffrement asymétrique utilise une **paire de clés** : on chiffre avec la clé **publique**, on déchiffre avec la clé **privée**.
- **RSA** repose sur la difficulté de factoriser n = p × q. Taille minimale : **2 048 bits** jusqu'en 2030, puis **3 072 bits**.
- **Diffie-Hellman** est un protocole d'**échange de clés**, pas un algorithme de chiffrement.
- Le **chiffrement hybride** utilise l'asymétrique pour échanger une clé de session et le symétrique pour chiffrer les données.
- Les algorithmes **post-quantiques** (ML-KEM, ML-DSA, SLH-DSA) préparent le remplacement de RSA et ECC.
