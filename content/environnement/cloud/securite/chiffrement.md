---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="lock" /> Le chiffrement dans le cloud
<ais />

## <RdIcon name="database" /> Les trois états de la donnée

Une donnée se trouve toujours dans l'un de ces **trois états**. Chacun appelle une protection différente.

![Les trois états de la donnée : au repos, en transit et en traitement](../img/etats-donnee.svg)

- **Au repos** *(at rest)* : la donnée est stockée sur un support **non volatile** (disque dur, SSD, bande), en attente d'être utilisée.
- **En transit** *(in transit)* : la donnée circule sur un **réseau**, à l'intérieur d'un système ou entre deux systèmes (e-mail, navigation web, API, réplication).
- **En traitement** *(in use)* : la donnée est chargée en **mémoire vive** (RAM, cache) pour être manipulée par le processeur.

## <RdIcon name="key-round" /> Le chiffrement et la gestion des clés

Le chiffrement protège la **confidentialité** des données. Son efficacité repose sur deux piliers : des **algorithmes robustes et reconnus**, et une **gestion sécurisée des clés**. Ce cours suppose que les algorithmes des fournisseurs cloud sont fiables, et se concentre sur la **gestion des clés**, plus complexe dans le cloud : les volumes sont énormes, et les ressources sont partagées entre le fournisseur et ses clients.

### 🏬 Des ressources hors du contrôle du client

Le chiffrement rend les données illisibles pour qui n'a pas la clé. Dans le cloud, il faut se protéger de trois types d'accès non autorisés :

| **Qui ?** | **Comment s'en protéger ?** |
| --- | --- |
| **Des personnes internes** sans habilitation | Gestion des habilitations et des droits d'accès |
| **Des personnes malveillantes** | Chiffrement et contrôle d'accès |
| **Le fournisseur cloud** lui-même | Chiffrement **avant** l'envoi des données dans le cloud |

Contrairement au modèle sur site, le client **délègue** une partie de la sécurité au fournisseur, notamment le chiffrement et la gestion des clés.

### ❗ Les risques liés au fournisseur

- accès aux données par le fournisseur ou par l'un de ses **employés** ;
- **réutilisation** des données (maintenance, amélioration de ses services) ;
- **communication** des données à des **autorités**, y compris étrangères ;
- **intrusion** chez le fournisseur.

Le fournisseur peut techniquement accéder aux données dans chacun des trois états :

| **État** | **Moyens d'accès du fournisseur** |
| --- | --- |
| **Au repos** | Accès physique aux supports, accès distant en tant qu'administrateur, accès aux clés de chiffrement |
| **En transit** | Accès aux équipements réseau du data center |
| **En traitement** | Accès administrateur aux machines qui exécutent le service, outils de supervision |

Et le fournisseur dépend lui-même d'**autres prestataires** (hébergement, matériel, logiciels), qui allongent la chaîne de confiance.

### 🔑 Qui contrôle les clés ?

Le client doit comprendre comment la sécurité de ses données est **partagée** avec le fournisseur. Les obligations de chacun doivent être fixées dans un **contrat conforme au RGPD**.

La maîtrise d'une clé recouvre **cinq notions** :

| **Notion** | **Question** |
| --- | --- |
| **Titularité** | À qui appartient juridiquement la clé ? |
| **Contrôle** | Qui gère son cycle de vie (création, rotation, révocation, destruction) ? |
| **Possession** | Qui détient des exemplaires de la clé ? |
| **Accès** | Qui est en mesure de l'utiliser ? |
| **Usage** | Qui l'utilise effectivement pour chiffrer et déchiffrer ? |

Ces responsabilités peuvent se répartir de plusieurs façons :

- **le client gère tout**, sans aucun accès du fournisseur ;
- **le fournisseur gère tout** ;
- une **gestion hybride**, via un service de gestion de clés du fournisseur (KMS) ;
- le **fournisseur génère** les clés, le **client les contrôle** ;
- un **tiers de confiance** indépendant gère les clés.

Dans tous les cas, le client doit s'assurer que les **outils** de gestion sont fiables et **vérifiables**, que les clés sont **correctement attribuées**, et que le chiffrement est **bien mis en œuvre**.

> ✅ **À retenir :** le client choisit son niveau de contrôle sur les clés selon ses besoins de sécurité et de conformité, surtout face à un fournisseur **hors de l'UE**. **Seul un contrôle total des clés par le client** garantit techniquement que le fournisseur ne peut pas accéder aux données.

### 📚 Les standards

Il existe des standards internationaux pour la gestion des clés, comme le **NIST SP 800-57** (recommandations sur la gestion des clés) ou la norme **FIPS 140-3** (qui a remplacé la FIPS 140-2) pour la certification des modules cryptographiques. Mais peu de standards visent spécifiquement le **cloud** : le NIST a ouvert la voie en 2013 avec un premier guide sur la gestion des clés dans le cloud.

## <RdIcon name="hard-drive" /> Le chiffrement des données au repos

Chiffrer les données stockées les protège des accès **physiques** (vol d'un disque) et **logiques** (intrusion) : même volées, elles restent illisibles.

Il existe **quatre niveaux** de chiffrement au repos :

1. le chiffrement du **disque** ;
2. le chiffrement des **fichiers** ;
3. le chiffrement de la **base de données** ;
4. le chiffrement **applicatif**.

Plus le niveau est **bas** (disque), plus il est **simple** à mettre en œuvre. Plus il est **haut** (application), plus il est **complexe**, mais **mieux il protège**. Quand c'est le fournisseur qui chiffre, il a accès, au moins temporairement, aux clés et aux données en clair.

### 💽 Le chiffrement de disque (IaaS)

Le serveur chiffre les données **avant de les écrire** sur le disque, et les déchiffre **à la lecture**. C'est souvent un chiffrement matériel, transparent pour le client.

![Chiffrement de disque : le client envoie des données en clair, le fournisseur les chiffre sur un disque dont il gère la clé](../img/chiffrement-disque.svg)

Il protège contre le **vol physique** des supports, mais **pas contre le fournisseur**, qui détient les clés.

> ⚠️ **Attention :** le chiffrement de disque seul ne protège pas contre un accès du fournisseur, y compris lorsqu'il répond à la demande d'une **autorité étrangère**.

### 📁 Le chiffrement de fichiers (IaaS, PaaS, SaaS de stockage)

Chaque fichier est chiffré **individuellement** lors de son écriture, et déchiffré à la demande. Les services de stockage proposent deux modes : le chiffrement **côté client** et le chiffrement **côté serveur**.

#### 🏚️ Côté client

Le client **chiffre ses fichiers avant de les envoyer** dans le cloud, et les déchiffre après les avoir récupérés. Les clés restent **chez le client**, ou dans son propre gestionnaire de clés. Le fournisseur ne voit **ni les clés, ni les données en clair** : il ne sert que d'espace de stockage distant pour des fichiers chiffrés.

![Chiffrement côté client : le client chiffre le fichier avec sa propre clé, le fournisseur ne stocke que des fichiers chiffrés](../img/chiffrement-client.svg)

> ✅ **À retenir :** le chiffrement **côté client**, avec un **contrôle exclusif des clés**, empêche tout accès du fournisseur aux données, même sur demande d'une autorité étrangère.

#### 🖥️ Côté serveur

Le fichier est **envoyé en clair** (protégé seulement par le chiffrement du transport), puis **chiffré par le serveur** avant d'être stocké, et déchiffré avant d'être rendu. Le fournisseur a besoin des clés, par exemple pour **indexer** les fichiers.

Plusieurs options de gestion des clés existent :

| **Schéma** | **Gestion de la clé** |
| --- | --- |
| **A** | Le fournisseur génère, stocke et utilise la clé (option **par défaut**) |
| **B** | Le client pilote la clé dans le **KMS** *(Key Management Service)* du fournisseur |
| **C** | Le client **importe sa propre clé** dans le KMS ou le HSM du fournisseur : c'est le **BYOK** *(Bring Your Own Key)* |
| **D** | La clé reste **hors du cloud**, chez le client ou un tiers, dans un **KMS externe** : c'est le **HYOK** *(Hold Your Own Key)* |

![Chiffrement côté serveur : quatre schémas de gestion de clés, du fournisseur seul (A) au KMS externe (D)](../img/chiffrement-serveur.svg)

> 📖 ***HSM*** *(Hardware Security Module)* 
>
> Un boîtier matériel sécurisé qui génère, stocke et utilise des clés cryptographiques sans jamais les exposer. Même avec un HSM hébergé chez le fournisseur, celui-ci peut techniquement garder un accès aux clés.

> ⚠️ **Attention :** quel que soit le schéma, le serveur doit utiliser la clé pour chiffrer et déchiffrer : le fournisseur a donc **accès aux données en clair** à un moment donné. Le chiffrement côté serveur **ne protège pas** contre un accès du fournisseur, notamment à la demande d'une autorité étrangère soumise à une loi extraterritoriale.

### 🗄️ Le chiffrement de base de données (PaaS)

Les bases de données cloud utilisent le **TDE** *(Transparent Data Encryption)* : les données sont chiffrées à l'**écriture sur le disque** et déchiffrées à la **lecture en mémoire**. Elles circulent en clair entre la base et l'application. Certains moteurs permettent aussi de chiffrer **certaines colonnes** ou **certains champs**.

Le TDE est un chiffrement **côté serveur** : les options de gestion des clés sont les mêmes que pour les fichiers (KMS, HSM, BYOK, HYOK), et la limite aussi : **le fournisseur accède aux clés et aux données en clair**.

### 📱 Le chiffrement applicatif (PaaS, SaaS)

Ici, le chiffrement est **intégré à l'application** : elle chiffre les données avant de les stocker et les déchiffre après les avoir lues. Accéder au stockage ne suffit plus : seule l'application peut lire les données.

- En **chiffrement applicatif côté client**, les données sont chiffrées **sur le poste du client**, avant leur envoi. Le client garde les clés, le fournisseur ne voit jamais les données en clair.
- En **chiffrement applicatif côté serveur**, c'est le serveur d'application qui chiffre, avant le stockage.

Le chiffrement côté client a un prix :

- les **traitements** ne peuvent se faire que chez le client ;
- le serveur ne fait que **stocker** ;
- les fonctions **collaboratives** sont limitées (recherche, édition partagée, aperçu…) ;
- le serveur garde accès aux **métadonnées** (noms des fichiers, tailles, dates).

### 🔲 Récapitulatif

Que protège chaque méthode **contre un accès du fournisseur** ?

| **Méthode** | **Qui chiffre ?** | **Le fournisseur voit-il les données en clair ?** |
| --- | --- | --- |
| Chiffrement de disque | Le fournisseur | ❌ Oui |
| Fichiers côté serveur (schémas A à D) | Le fournisseur | ❌ Oui, quelle que soit la gestion des clés |
| Base de données (TDE) | Le fournisseur | ❌ Oui |
| Applicatif côté serveur | L'application, chez le fournisseur | ❌ Oui |
| Fichiers côté client, clés chez le client | Le client | ✅ Non |
| Applicatif côté client, clés chez le client | Le client | ✅ Non (sauf les métadonnées) |

Ces protections peuvent se justifier **même avec un fournisseur soumis uniquement au droit européen** : pour limiter les accès administrateurs non autorisés, ou si le fournisseur prévoit de traiter certaines données pour son propre compte.

## <RdIcon name="arrow-left-right" /> Le chiffrement des données en transit

Cela concerne les données qui circulent **entre un terminal et le cloud**, et celles qui circulent **entre deux machines du cloud**.

Le chiffrement en transit crée un **tunnel chiffré** : les données sont chiffrées à l'entrée du tunnel et déchiffrées à la sortie.

![Chiffrement en transit : un tunnel chiffré entre le client et le cloud, où les données redeviennent lisibles](../img/chiffrement-transit.svg)

- **Protocoles** : **TLS** (HTTPS), **SSH**, **IPsec**, **MACsec**.
- **Fonctionnement** : un chiffrement **asymétrique** (à clé publique) établit le tunnel et échange une **clé de session** ; un chiffrement **symétrique**, plus rapide, chiffre ensuite les données.
- **Authentification** : des **certificats** signés par une autorité de certification valident les clés publiques, ce qui empêche les attaques de l'**homme du milieu**.

> ⚠️ **Attention :** ce **n'est pas** du chiffrement de bout en bout : à la sortie du tunnel, le service cloud a accès aux données **en clair**.

## <RdIcon name="cpu" /> Le chiffrement des données en traitement

Les données en traitement posent un dilemme :

1. elles doivent être **lisibles** pour que le service puisse les traiter (recherche, analyse, calcul) ;
2. elles doivent être **chiffrées** pour rester confidentielles.

Avec le chiffrement classique, il faut choisir entre l'**utilité** des données et leur **confidentialité**. C'est le cas typique du **SaaS** : le service doit lire les données pour les traiter. Le chiffrement au repos et en transit ne protège donc **pas** contre le fournisseur, qui voit les données en clair pendant leur traitement. Des solutions plus avancées existent ; elles sont présentées dans [Chiffrement avancé et pseudonymisation](./chiffrement-avance).

## <RdIcon name="message-square-lock" /> Le chiffrement de bout en bout

Le **chiffrement de bout en bout** *(E2EE, End-to-End Encryption)* protège une communication pour que **seuls l'émetteur et le destinataire** puissent la lire. Toutes les opérations cryptographiques se font **sur les terminaux** : le fournisseur ne fait que transporter et stocker des données chiffrées.

![Chiffrement de bout en bout : Alice chiffre avec la clé publique de Bob, le cloud transporte un message illisible, Bob le déchiffre avec sa clé privée](../img/chiffrement-bout-en-bout.svg)

Il convient aux communications entre personnes : **messagerie**, **visioconférence**, **partage de fichiers**, **travail collaboratif**. Il nécessite un logiciel dédié sur chaque terminal, et reste difficile à appliquer à une architecture client-serveur classique, où le serveur doit traiter les données.

En pratique, la gestion des clés est souvent confiée au **fournisseur**, par l'intermédiaire de l'application qu'il installe sur les terminaux. Ce qui réduit la protection.

| ✅ **Bonne pratique** | ❌ **Ce n'est pas du bout en bout** |
| --- | --- |
| Chiffrement de bout en bout avec un **contrôle total des clés par le client** : aucun accès possible du fournisseur, même sur demande d'une autorité étrangère | Le **chiffrement en transit seul**, sauf si le fournisseur est le seul destinataire |
| | La **combinaison transit + repos**, si le fournisseur accède aux données en clair à un moment donné |

## <RdIcon name="clipboard-check" /> À retenir

- Une donnée est **au repos**, **en transit** ou **en traitement** : chaque état a sa protection.
- La question clé est : **qui contrôle les clés ?** Seul un **contrôle total par le client** empêche techniquement tout accès du fournisseur.
- Chiffrement de **disque**, **côté serveur** et **TDE** : le fournisseur voit les données en clair, même avec **BYOK** ou **HYOK**.
- Le chiffrement **côté client** protège vraiment, au prix de fonctionnalités en moins.
- Le chiffrement **en transit** (TLS, SSH, IPsec) n'est **pas** du chiffrement de bout en bout.
- Le **chiffrement de bout en bout** protège les communications, si le client garde la maîtrise des clés.
