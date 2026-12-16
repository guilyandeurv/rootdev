---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="book-lock" /> Introduction
<ais />

## <RdIcon name="library" /> La cryptologie

La **cryptologie** est la « science du secret ». Elle regroupe trois disciplines :

- la **cryptographie** : l'art de **protéger** un message pour qu'il ne soit lisible que par son destinataire ;
- la **cryptanalyse** : l'art de **casser** cette protection, c'est-à-dire de retrouver le message sans connaître le secret ;
- la **stéganographie** : l'art de **dissimuler** un message dans un autre support (une image, un son, un texte anodin), pour qu'on ne soupçonne même pas son existence.

> 📖 ***Cryptographie vs stéganographie***
>
> La cryptographie rend un message **illisible**, mais tout le monde voit qu'il existe. La stéganographie le rend **invisible**, mais il reste lisible dès qu'on l'a trouvé. Les deux peuvent se combiner : on chiffre le message, puis on le cache.

Cryptographes et cryptanalystes progressent ensemble : chaque nouvel algorithme pousse les attaquants à innover, et chaque attaque réussie pousse à concevoir des algorithmes plus solides.

## <RdIcon name="book-a" /> Le vocabulaire

Le vocabulaire de la cryptographie est précis, et certains termes courants sont incorrects.

| **Terme** | **Définition** |
| --- | --- |
| **Texte clair** | Le message original, lisible par tous |
| **Chiffrer** | Transformer un texte clair en texte chiffré à l'aide d'une **clé** |
| **Texte chiffré** (ou cryptogramme) | Le résultat du chiffrement, illisible sans la clé |
| **Déchiffrer** | Retrouver le texte clair **à l'aide de la clé** |
| **Décrypter** | Retrouver le texte clair **sans connaître la clé** : c'est le travail du cryptanalyste |
| **Coder / décoder** | Changer la représentation d'une donnée **sans secret** (Base64, ASCII, morse) |

> ⚠️ **Attention :** « crypter », « cryptage », « encrypter » et « chiffrage » ne sont pas corrects en français.
> - « Crypter » sous-entendrait de chiffrer sans clé, ce qui n'a pas de sens.
> - Le « chiffrage » désigne l'estimation d'un coût.
>
> On dit **chiffrer**, **chiffrement**, **déchiffrer** et, pour un attaquant, **décrypter**.

> 📖 ***Obfuscation***
>
> L'obfuscation consiste à rendre un code ou une donnée **difficile à comprendre** (renommer les variables, compliquer la logique, encoder des chaînes) sans utiliser de clé. Elle ralentit l'analyse, mais n'apporte **aucune garantie** de confidentialité : ce n'est pas du chiffrement.

## <RdIcon name="target" /> Les objectifs de la cryptographie

La cryptographie répond à quatre besoins de sécurité :

| **Objectif** | **Question posée** | **Outils** |
| --- | --- | --- |
| **Confidentialité** | Seul le destinataire peut-il lire le message ? | Chiffrement symétrique et asymétrique |
| **Intégrité** | Le message a-t-il été modifié en chemin ? | Fonctions de hachage, HMAC |
| **Authenticité** | Le message vient-il bien de l'expéditeur annoncé ? | HMAC, signature numérique, certificats |
| **Non-répudiation** | L'expéditeur peut-il nier l'avoir envoyé ? | Signature numérique |

Ces outils sont détaillés dans les cours suivants : [chiffrement symétrique](./symetrique), [chiffrement asymétrique](./asymetrique), [fonctions de hachage](./hash) et [PKI](./pki).

## <RdIcon name="key-round" /> Les clés

La **clé** est le paramètre secret qui personnalise un algorithme de chiffrement. Le même algorithme, utilisé avec deux clés différentes, produit deux textes chiffrés totalement différents.

- En **chiffrement symétrique**, la **même clé** sert à chiffrer et à déchiffrer. Elle doit rester secrète entre les deux correspondants.
- En **chiffrement asymétrique**, on utilise une **paire de clés** : une clé **publique**, que l'on peut diffuser, et une clé **privée**, qui ne doit jamais être partagée.

La robustesse d'un chiffrement dépend en grande partie de la **longueur de la clé**, exprimée en bits. Chaque bit supplémentaire double le nombre de clés possibles : une clé de 128 bits offre 2¹²⁸ combinaisons, hors de portée d'une attaque par force brute.

## <RdIcon name="scale" /> Les principes de Kerckhoffs

En 1883, Auguste Kerckhoffs publie *La cryptographie militaire*, qui pose six principes pour concevoir un système de chiffrement :

1️⃣ Le système doit être matériellement, sinon mathématiquement, **indéchiffrable**.

2️⃣ Il ne doit pas exiger le **secret**, et il doit pouvoir tomber sans inconvénient entre les mains de l'ennemi.

3️⃣ La **clé** doit pouvoir être communiquée et retenue sans notes écrites, et être **changée** à la volonté des correspondants.

4️⃣ Il doit être applicable à la correspondance **télégraphique**.

5️⃣ Il doit être **portatif**, et son usage ne doit pas nécessiter plusieurs personnes.

6️⃣ Il doit être **simple d'usage**, sans tension d'esprit ni connaissance d'une longue série de règles.

Le **deuxième principe** est le plus célèbre : la sécurité ne doit reposer que sur le **secret de la clé**, jamais sur le secret de l'algorithme. L'ANSSI le résume ainsi : un bon algorithme est un algorithme **public**, largement étudié et éprouvé par la communauté, et seule la clé doit rester secrète.

> ✅ **À retenir :** se méfier de toute solution qui revendique un « algorithme propriétaire secret ». C'est le contraire d'une bonne pratique : on parle de *sécurité par l'obscurité*.

## <RdIcon name="flask-conical" /> Étude de cas : Telnet vs SSH

Telnet et SSH permettent tous deux d'administrer une machine à distance. Telnet transmet tout **en clair**, alors que SSH **chiffre** la session. Une capture réseau permet de constater la différence.

### 🛠️ Préparer l'environnement

Sur une machine Linux (le serveur), installer les deux services :

```bash
sudo apt-get install telnetd openssh-server
```

Sur le poste Windows (le client) :

- activer la fonctionnalité **Client Telnet** dans *Activer ou désactiver des fonctionnalités Windows* ;
- le client SSH est intégré à Windows 10 et 11 (commande `ssh`).

Sur le serveur, lancer Wireshark avec les droits nécessaires à la capture :

```bash
sudo -E wireshark
```

### 🔍 Capturer et comparer

1. Démarrer la capture sur l'interface réseau du serveur, avec le filtre d'affichage `telnet || ssh`.
2. Depuis le client, se connecter en Telnet (`telnet <IP_serveur>`), saisir un identifiant et un mot de passe, puis taper quelques commandes.
3. Recommencer avec SSH (`ssh utilisateur@<IP_serveur>`).
4. Dans Wireshark, faire un clic droit sur un paquet de chaque session, puis **Suivre > Flux TCP**.

**Résultat :**

- **Telnet** : l'identifiant, le **mot de passe** et toutes les commandes apparaissent **en clair** dans le flux. N'importe qui sur le chemin réseau peut les lire.
- **SSH** : après la négociation initiale (versions, algorithmes, échange de clés), le flux n'est plus qu'une suite d'octets **illisibles**.

> ⚠️ **Attention :** Telnet ne doit jamais être utilisé pour administrer un équipement. On lui préfère **SSH version 2**.

## <RdIcon name="clipboard-check" /> À retenir

- La cryptologie regroupe la **cryptographie** (protéger), la **cryptanalyse** (casser) et la **stéganographie** (cacher).
- On **chiffre** et on **déchiffre** avec une clé ; un attaquant **décrypte** sans la clé. « Crypter » n'existe pas.
- La cryptographie assure la **confidentialité**, l'**intégrité**, l'**authenticité** et la **non-répudiation**.
- Selon Kerckhoffs, la sécurité repose sur le **secret de la clé**, pas sur celui de l'algorithme.
- Un protocole en clair comme Telnet expose les mots de passe : il faut utiliser un protocole chiffré comme SSH.
