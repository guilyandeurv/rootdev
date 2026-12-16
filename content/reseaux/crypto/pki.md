---
sidebar: auto
date: 2026-12-16
---

# <RdIcon name="file-badge-2" /> Public key infrastructure
<ais />

## <RdIcon name="user-x" /> Pourquoi des certificats ?

Le chiffrement asymétrique permet d'envoyer des messages confidentiels et signés. Mais il suppose que l'on connaisse **la bonne clé publique** de son correspondant. Sans moyen de le vérifier, il reste vulnérable à l'attaque de l'**homme du milieu** *(Man-In-The-Middle, MITM)*.

![Attaque de l'homme du milieu : Charlie remplace la clé publique d'Alice par la sienne et intercepte les échanges](./img/mitm.svg)

1. Alice envoie sa clé publique à Bob.
2. Charlie, placé entre eux, intercepte l'échange et transmet **sa propre clé publique** à Bob, en la faisant passer pour celle d'Alice.
3. Bob chiffre ses messages pour « Alice » avec la clé de Charlie : Charlie les **déchiffre**, les lit, éventuellement les **modifie**, puis les rechiffre avec la vraie clé d'Alice.
4. Charlie peut aussi **signer** des messages au nom d'Alice : Bob vérifie la signature avec la clé de Charlie, qu'il croit être celle d'Alice.

Ni Alice ni Bob ne s'aperçoivent de rien. La confidentialité, l'intégrité et l'authenticité sont compromises.

La parade : un **certificat numérique**, signé par un **tiers de confiance**, qui atteste que telle clé publique appartient bien à Alice.

## <RdIcon name="id-card" /> Le certificat numérique

Un certificat numérique est un fichier qui **lie une identité à une clé publique**. Cette association est garantie par la **signature** d'une **autorité de certification** (AC, ou CA en anglais), dont la clé publique est connue et reconnue.

> 📖 ***Certificat autosigné***
>
> Un certificat signé avec sa **propre** clé privée, et non par une autorité. Il n'apporte aucune garantie d'identité à un tiers : les navigateurs affichent un avertissement. C'est en revanche normal pour le certificat d'une autorité racine.

### 🧾 Le format X.509

Le format standard est **X.509 version 3**, normalisé par l'UIT (recommandation X.509) et profilé pour Internet par la **RFC 5280** (qui remplace la RFC 3280). La version 3 ajoute des **extensions** qui précisent l'usage du certificat.

![Les champs d'un certificat X.509 v3 : version, numéro de série, algorithme, émetteur, validité, sujet, clé publique, extensions et signature](./img/certificat.svg)

| **Champ** | **Contenu** |
| --- | --- |
| **Version** | v3 |
| **Numéro de série** | Identifiant unique attribué par l'AC |
| **Algorithme de signature** | Algorithme utilisé par l'AC pour signer (ex. `sha256WithRSAEncryption`) |
| **Émetteur** *(Issuer)* | Nom de l'AC qui a signé le certificat |
| **Validité** | Dates de début et de fin |
| **Sujet** *(Subject)* | Identité du détenteur (nom de domaine, personne, machine) |
| **Clé publique du sujet** | Algorithme de la clé (RSA, ECDSA) et clé publique elle-même |
| **Extensions** | Noms alternatifs (SAN), usages autorisés, adresse de la CRL et du répondeur OCSP… |
| **Signature** | Signature de l'AC sur l'ensemble des champs |

> 💡 Pour afficher le certificat d'un site, cliquer sur le cadenas de la barre d'adresse du navigateur. En ligne de commande : `openssl x509 -in certificat.pem -text -noout`.

## <RdIcon name="refresh-cw" /> Le cycle de vie d'un certificat

Un certificat a une **durée de vie limitée**. Il doit être remplacé avant son expiration, sous peine d'interruption de service.

### 🌱 La création

Le demandeur génère sa paire de clés, puis transmet une **demande de certificat** *(CSR)* contenant sa clé publique et son identité. L'autorité vérifie l'identité, puis **signe** le certificat avec une période de validité définie.

### 🚫 La révocation

La révocation **invalide** un certificat avant sa date d'expiration. Motifs courants :

- **compromission** de la clé privée ou de l'algorithme utilisé ;
- **perte** ou **vol** du support de la clé (carte à puce, jeton) ;
- **modification** des informations du certificat (changement de nom, départ d'un salarié) ;
- **compromission de l'autorité de certification** elle-même.

### ⤴️ Le renouvellement

Le renouvellement émet un **nouveau certificat** avec une nouvelle date d'expiration, idéalement avec une **nouvelle paire de clés**.

> ⚠️ **Attention :** les durées de validité des certificats TLS publics raccourcissent. Le CA/Browser Forum a voté leur réduction progressive : **200 jours** maximum depuis le 15 mars 2026, **100 jours** en mars 2027, puis **47 jours** en mars 2029. Le renouvellement doit être **automatisé** (protocole **ACME**, utilisé par Let's Encrypt).

### ✅ Vérifier la validité d'un certificat

Un certificat est valide si :

- il est **signé par une autorité de confiance** ;
- la **chaîne de certification** est complète jusqu'à une racine de confiance ;
- la date du jour est dans sa **période de validité** ;
- il n'est **pas révoqué**.

Deux méthodes permettent de vérifier la révocation :

1️⃣ **CRL** *(Certificate Revocation List)* : l'autorité publie régulièrement la liste signée des certificats révoqués, que le client télécharge.

2️⃣ **OCSP** *(Online Certificate Status Protocol)* : le client interroge en temps réel un **répondeur OCSP** sur le statut d'un certificat précis.

> 💡 OCSP pose des problèmes de confidentialité (l'AC voit quels sites sont visités) et de disponibilité. Depuis 2023, le CA/Browser Forum le rend **facultatif**, et Let's Encrypt a arrêté son service OCSP en 2025 au profit des CRL. Les durées de validité courtes limitent aussi l'impact d'un certificat compromis.

## <RdIcon name="network" /> L'infrastructure de clé publique

Une **PKI** *(Public Key Infrastructure)*, ou **IGC** *(infrastructure de gestion de clés)*, est l'ensemble des composants, des procédures et des personnes qui **délivrent et gèrent les certificats**. Elle garantit qu'une identité numérique est fiable.

Elle permet d'assurer :

- la **confidentialité** : seul le destinataire légitime peut lire le message ;
- l'**authentification** : l'identité de l'émetteur est garantie ;
- l'**intégrité** : le message n'a pas été modifié ;
- la **non-répudiation** : l'émetteur ne peut pas nier son message.

### 🛎️ Les services d'une PKI

| **Service** | **Rôle** |
| --- | --- |
| **Délivrance** | Créer et émettre les certificats |
| **Révocation** | Invalider publiquement les certificats compromis |
| **Publication** | Mettre les certificats et les CRL à disposition dans un annuaire |
| **Recouvrement** | Récupérer les clés de **chiffrement** perdues (séquestre), jamais les clés de signature |

**Usages courants :**

- chiffrement de fichiers et de disques (EFS, BitLocker) ;
- signature de code et de documents ;
- sécurité web (TLS) ;
- VPN, IPsec et Wi-Fi d'entreprise (802.1X) ;
- authentification forte (carte à puce) ;
- sécurité des e-mails (S/MIME).

### 🏛️ Les composants

**L'autorité de certification racine** *(Root CA)* est le sommet de la PKI. Elle possède une paire de clés et un **certificat autosigné**, le **certificat racine**, auquel tous les utilisateurs font confiance. Ses fonctions :

- **générer** des paires de clés pour les clients, si besoin ;
- **délivrer** les certificats après vérification de l'identité du demandeur ;
- **signer** les certificats et les CRL ;
- **publier** les certificats dans l'annuaire ;
- **révoquer** les certificats compromis et tenir à jour la CRL.

**L'autorité d'enregistrement** *(Registration Authority, RA)* recueille les demandes de certificats, **vérifie l'identité** du demandeur et les critères d'attribution, puis transmet la demande à l'AC. C'est le guichet de la PKI.

**L'autorité de dépôt** *(annuaire)* stocke et publie les certificats signés par l'AC, ainsi que la **liste de révocation** (CRL), elle aussi signée par l'AC.

**L'autorité de certification intermédiaire** est signée par la racine, et signe à son tour les certificats des utilisateurs finaux. On obtient une **chaîne de certification**.

![Hiérarchie d'une PKI : l'AC racine hors ligne signe des AC intermédiaires, qui signent les certificats finaux](./img/pki-hierarchie.svg)

> ✅ **À retenir :** la racine est conservée **hors ligne** et ne sert qu'à signer les intermédiaires. Si une intermédiaire est compromise, on la révoque sans toucher à la racine, dont le remplacement serait bien plus lourd.

### 🔄 Le processus de certification

![Processus de certification : demande à l'autorité d'enregistrement, signature par l'AC, publication, puis vérification par un tiers](./img/pki-processus.svg)

1. Le demandeur génère sa paire de clés et envoie une **demande de certificat** (CSR), avec une preuve d'identité, à l'autorité d'enregistrement.
2. L'autorité d'enregistrement **vérifie l'identité** et transmet la demande à l'autorité de certification.
3. L'AC **signe** le certificat et le **publie** dans l'annuaire.
4. Le certificat est **remis** au demandeur.
5. Un tiers qui reçoit le certificat vérifie son **statut** auprès de l'annuaire (CRL) ou du répondeur OCSP.

> 💡 La clé privée devrait être générée **par le demandeur lui-même**, et ne jamais transiter sur le réseau. Si l'autorité génère les clés (pour le séquestre, par exemple), la clé privée doit être remise par un canal protégé.

## <RdIcon name="file-cog" /> Les standards PKCS

Les **PKCS** *(Public Key Cryptography Standards)* ont été créés par la société RSA pour assurer l'interopérabilité des applications. Ils sont aujourd'hui en grande partie repris par l'IETF sous forme de RFC. Ils définissent les **formats** des objets de sécurité et les **interfaces** entre composants.

| **Standard** | **Objet** |
| --- | --- |
| PKCS #1 | Algorithme RSA : opérations, bourrages OAEP et PSS |
| PKCS #3 | Échange de clés Diffie-Hellman |
| PKCS #6 | Certificats étendus (abandonné au profit de X.509 v3) |
| PKCS #7 | Syntaxe des messages signés ou chiffrés (base de S/MIME, devenu CMS) |
| PKCS #8 | Format de stockage d'une clé privée |
| **PKCS #10** | **Demande de certificat (CSR)** |
| **PKCS #11** | **Interface avec les jetons cryptographiques** |
| **PKCS #12** | **Conteneur d'échange de clés et certificats** |
| PKCS #15 | Format des informations stockées sur un jeton |

Les trois plus utilisés :

- **PKCS #10** : le format de la **demande de certificat**. Le demandeur y place son identité et sa clé publique, et signe la demande avec sa clé privée. L'AC vérifie cette signature et l'identité, puis émet un certificat X.509. Les fichiers portent souvent l'extension `.csr` ;
- **PKCS #11** : une **interface standard** entre les applications et les dispositifs cryptographiques (cartes à puce, clés USB, HSM). Une application peut signer ou déchiffrer avec n'importe quel jeton compatible, sans que la clé privée en sorte ;
- **PKCS #12** : un **conteneur** protégé par mot de passe, qui regroupe une clé privée et ses certificats. Il sert à importer ou exporter une identité numérique d'un système à l'autre (extensions `.p12` ou `.pfx`).

Exemple de création d'une demande PKCS #10 avec OpenSSL :

```bash
openssl req -new -newkey rsa:3072 -nodes -keyout serveur.key -out serveur.csr -subj "/CN=www.exemple.fr"
```

> ⚠️ **Attention :** l'option `-nodes` laisse la clé privée **non chiffrée** sur le disque, ce qui est pratique pour un serveur web mais impose de bien protéger le fichier.

## <RdIcon name="clipboard-check" /> À retenir

- Sans certificat, le chiffrement asymétrique est vulnérable à l'**homme du milieu**.
- Un **certificat X.509 v3** lie une identité à une clé publique, sous la signature d'une **autorité de certification**.
- Un certificat est valide s'il est **signé** par une autorité de confiance, que sa **chaîne** est complète, qu'il est **dans ses dates** et **non révoqué** (CRL, OCSP).
- Les certificats TLS publics ont une durée de vie de plus en plus courte (**200 jours** en 2026, **47 jours** en 2029) : il faut automatiser le renouvellement.
- Une PKI comprend une **AC racine** (hors ligne), des **AC intermédiaires**, une **autorité d'enregistrement** et un **annuaire** avec la CRL.
- **PKCS #10** (demande), **PKCS #11** (jeton) et **PKCS #12** (conteneur) sont les standards les plus utilisés.
