---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="hash" /> Fonction de hachage
<ais />

## <RdIcon name="fingerprint" /> Les propriétés d'une fonction de hachage

Une **fonction de hachage** transforme une donnée de taille quelconque (un mot, un fichier, un disque entier) en une **empreinte** *(hash, condensat)* de taille fixe, généralement écrite en hexadécimal.

![Fonction de hachage : des entrées de tailles différentes donnent des empreintes de même taille, et un seul caractère modifié change toute l'empreinte](./img/hachage.svg)

Une bonne fonction de hachage respecte quatre propriétés :

- **Irréversible** : impossible de retrouver mathématiquement la donnée d'origine à partir de l'empreinte. Seules la force brute ou la comparaison avec des empreintes précalculées le permettent.
- **Déterministe** : une même donnée donne **toujours** la même empreinte.
- **Sensible** : la moindre modification de l'entrée change **complètement** l'empreinte (effet avalanche).
- **De longueur fixe** : la taille de l'empreinte dépend de la fonction (128 bits pour MD5, 256 bits pour SHA-256), quelle que soit la taille de l'entrée.

**Exemple :** une seule majuscule suffit à tout changer.

| **Entrée** | **MD5** |
| --- | --- |
| `Fichier1` | `18e170467c0fed0eaade8252ca82bb63` |
| `fichier1` | `372f9676ee2c98106e0bbfdcd818bb01` |

> 📖 ***Collision***
>
> Une collision survient quand deux données différentes produisent la **même empreinte**. Elle est inévitable en théorie : il existe une infinité de données possibles, mais « seulement » 2¹²⁸ empreintes MD5 (environ 3 × 10³⁸). Une fonction est considérée comme sûre tant qu'on ne sait pas **fabriquer** volontairement une collision.

### 🗂️ Les principales fonctions

| **Fonction** | **Taille** | **Statut** |
| --- | --- | --- |
| MD5 | 128 bits | ❌ Cassée (collisions en quelques secondes) |
| SHA-1 | 160 bits | ❌ Cassée (collision publiée en 2017) |
| SHA-256, SHA-384, SHA-512 (famille SHA-2) | 256 à 512 bits | ✅ Recommandée |
| SHA3-256, SHA3-512 (famille SHA-3) | 256 à 512 bits | ✅ Recommandée |

> ⚠️ **Attention :** MD5 et SHA-1 ne doivent plus être utilisés à des fins de sécurité. MD5 reste parfois utilisé pour détecter une corruption accidentelle, jamais une modification malveillante.

## <RdIcon name="file-check" /> Le contrôle d'intégrité

Tant qu'un fichier n'est pas modifié, son empreinte reste identique. Pour vérifier qu'un fichier téléchargé n'a pas été altéré, il suffit de comparer son empreinte à celle publiée par l'éditeur. Cette vérification est appelée **somme de contrôle** *(checksum)*.

Sous Windows (PowerShell) :

```powershell
Get-FileHash .\installeur.exe -Algorithm SHA256
```

Sous Linux ou macOS :

```bash
shasum -a 256 installeur.exe
# ou
sha256sum installeur.exe
```

Cette vérification peut aussi être **automatisée** : les EDR et les HIDS calculent régulièrement l'empreinte des fichiers sensibles (binaires système, fichiers de configuration) et alertent en cas de changement.

> 💡 Une empreinte publiée sur le même site que le fichier ne protège que contre une corruption accidentelle. Si le site est compromis, l'attaquant modifie les deux. Seule une **signature numérique** de l'éditeur garantit l'origine du fichier.

## <RdIcon name="key-round" /> Le stockage des mots de passe

Un service ne doit jamais stocker les mots de passe **en clair**. Il stocke leur **empreinte** : à la connexion, il hache le mot de passe saisi et compare le résultat à l'empreinte enregistrée.

Si la base est volée, l'attaquant n'obtient que des empreintes. Il peut cependant tenter de les « casser » :

- **force brute** : tester toutes les combinaisons possibles ;
- **dictionnaire** : tester des listes de mots de passe courants ou déjà divulgués ;
- **tables arc-en-ciel** *(rainbow tables)* : comparer avec d'immenses tables d'empreintes **précalculées**.

Deux parades complètent le hachage :

- le **sel** : une valeur aléatoire **unique pour chaque utilisateur**, ajoutée au mot de passe avant hachage et stockée à côté de l'empreinte. Deux utilisateurs ayant le même mot de passe obtiennent des empreintes différentes, et les tables arc-en-ciel deviennent inutiles ;
- le **poivre** : une valeur secrète **commune au système**, stockée **hors de la base** (dans la configuration ou un HSM). Une base volée seule ne suffit plus.

> ⚠️ **Attention :** les fonctions comme SHA-256 sont conçues pour être **rapides**, ce qui aide l'attaquant : une carte graphique en teste des milliards par seconde. Pour les mots de passe, on utilise des fonctions **volontairement lentes** et coûteuses en mémoire : **Argon2id** (recommandé), **scrypt**, **bcrypt** ou **PBKDF2**.

## <RdIcon name="signature" /> La signature numérique

Le chiffrement asymétrique protège la **confidentialité**, mais il ne prouve pas **qui** a envoyé un message. La signature numérique garantit à la fois l'**authenticité** de l'expéditeur, l'**intégrité** du message et la **non-répudiation**.

![Signature numérique : Alice chiffre l'empreinte du message avec sa clé privée, Bob la déchiffre avec la clé publique d'Alice et compare avec l'empreinte qu'il recalcule](./img/signature.svg)

**Côté Alice (signature) :**

1. Alice calcule l'**empreinte** du message.
2. Elle chiffre cette empreinte avec sa **clé privée** : le résultat est la **signature**.
3. Elle envoie le message accompagné de sa signature.

**Côté Bob (vérification) :**

1. Bob déchiffre la signature avec la **clé publique** d'Alice : il obtient l'empreinte calculée par Alice.
2. Il recalcule lui-même l'empreinte du message reçu.
3. Si les deux empreintes sont **identiques**, le message n'a pas été modifié et seule la clé privée d'Alice a pu le signer.

> 💡 On signe l'**empreinte** plutôt que le message entier, car le chiffrement asymétrique est lent. L'empreinte est courte, quelle que soit la taille du message.

Reste une question : comment Bob est-il sûr que la clé publique appartient bien à Alice ? C'est le rôle des **certificats** et des **tiers de confiance**, présentés dans le cours sur la [PKI](./pki).

> 📖 ***HMAC***
>
> Un HMAC *(Hash-based Message Authentication Code)* combine une fonction de hachage et une **clé secrète partagée**. Il garantit l'intégrité et l'authenticité d'un message entre deux parties qui partagent la clé, mais pas la non-répudiation : les deux peuvent produire le même HMAC. IPsec et TLS l'utilisent pour contrôler chaque paquet.

## <RdIcon name="badge-check" /> Les recommandations de l'ANSSI

L'ANSSI publie des recommandations sur le choix des mécanismes cryptographiques (guide *Mécanismes cryptographiques*, disponible sur [cyber.gouv.fr](https://cyber.gouv.fr/)). Les tailles minimales à retenir :

| **Type** | **Taille minimale de clé ou d'empreinte** | **Taille minimale de bloc** |
| --- | --- | --- |
| **Chiffrement symétrique** | 128 bits | 128 bits |
| **Chiffrement asymétrique** (RSA) | 3 072 bits (2 048 bits tolérés jusqu'en 2030) | — |
| **Hachage** | 256 bits | — |

## <RdIcon name="clipboard-check" /> À retenir

- Une fonction de hachage produit une **empreinte** de taille fixe, **irréversible**, **déterministe** et **sensible** au moindre changement.
- **MD5** et **SHA-1** sont cassés : on utilise **SHA-256** ou plus (SHA-2, SHA-3).
- Les empreintes servent au **contrôle d'intégrité** (`Get-FileHash`, `shasum`), au **stockage des mots de passe** et à la **signature numérique**.
- Les mots de passe se stockent avec un **sel**, éventuellement un **poivre**, et une fonction lente comme **Argon2id**.
- La signature chiffre l'empreinte avec la **clé privée** ; tout le monde la vérifie avec la **clé publique**.
