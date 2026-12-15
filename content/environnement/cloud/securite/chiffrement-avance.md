---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="key-round" /> Chiffrement avancé et pseudonymisation
<ais />

## <RdIcon name="key" /> Garder la main sur ses clés : BYOK, HYOK et BYOE

### 🔑 BYOK (Bring Your Own Key)

Avec le **BYOK**, l'organisation **génère elle-même ses clés**, puis les **importe** dans le service de gestion de clés (KMS) du fournisseur. Le fournisseur les utilise pour chiffrer les données, mais le client garde la main sur leur cycle de vie.

| ✅ **Avantages** | ⚠️ **Points d'attention** |
| --- | --- |
| **Contrôle** : le client gère et **révoque** ses clés selon ses politiques | **Complexité** : la gestion des clés demande des compétences dédiées |
| **Conformité** : plus simple de respecter les exigences réglementaires | **Fonctionnalités** : certains services cloud ne sont pas compatibles |
| **Séparation des responsabilités** entre client et fournisseur | La clé est **stockée et utilisée chez le fournisseur** |

Exemples : **AWS KMS**, **Azure Key Vault**, **Google Cloud KMS**.

### 🔐 HYOK (Hold Your Own Key)

Avec le **HYOK**, les clés **ne quittent jamais l'organisation** : elles restent sur site, ou chez un tiers de confiance. Les données sont **chiffrées avant d'être envoyées** dans le cloud, ou le service cloud doit interroger un **KMS externe** à chaque opération.

![BYOK : le client importe sa clé dans le KMS du fournisseur ; HYOK : la clé reste dans l'organisation et les données sont chiffrées avant l'envoi](../img/byok-hyok.svg)

| ✅ **Avantages** | ⚠️ **Limites** |
| --- | --- |
| **Contrôle total** : les clés restent dans l'environnement de l'organisation | **Complexité** : demande des changements d'infrastructure importants |
| **Protection** accrue contre les fuites et les accès du fournisseur | **Performances** : chaque opération peut dépendre d'un appel au KMS externe |
| **Souplesse** dans le choix du lieu de stockage des clés | **Disponibilité** : si le KMS externe tombe, les données sont inaccessibles |

Exemples : **Thales CipherTrust Manager** *(qui a succédé à SafeNet KeySecure et à Vormetric)*, ainsi que les options de clés externes des grands fournisseurs (**AWS KMS External Key Store**, **Google Cloud External Key Manager**, **Azure Managed HSM** associé à une double clé).

### 🪪 BYOE (Bring Your Own Encryption)

Le **BYOE** va plus loin : l'organisation choisit aussi ses **propres algorithmes et outils de chiffrement**, en combinaison avec BYOK ou HYOK. Elle maîtrise alors à la fois les algorithmes et les clés.

| ✅ **Avantages** | ⚠️ **Points d'attention** |
| --- | --- |
| **Personnalisation** des algorithmes et des protocoles | Demande une réelle **expertise en cryptographie** |
| **Indépendance** vis-à-vis des outils du fournisseur | **Interopérabilité** : l'intégration aux services cloud est difficile |
| **Conformité** à des exigences spécifiques | Un algorithme « maison » est dangereux : on reste sur des standards éprouvés |

Exemples : **Fortanix Data Security Manager**, ou les solutions de chiffrement intégrées aux **CASB** (voir [Les solutions de sécurité du cloud](./solutions)).

## <RdIcon name="cpu" /> Le confinement matériel des clés

Le **confinement matériel** consiste à stocker et utiliser les clés dans un **composant physique sécurisé**, conçu pour qu'elles ne puissent jamais en être extraites. Il protège contre les menaces physiques comme logiques.

### 💳 Les cartes à puce et jetons

Une **carte à puce** *(smart card)*, ou un jeton USB, intègre une puce qui stocke des clés de façon sécurisée. On l'utilise pour l'**authentification forte** et la **signature électronique**, en situation de mobilité.

| ✅ **Avantages** | ⚠️ **Limites** |
| --- | --- |
| **Portabilité** | **Capacité** de stockage réduite |
| **Sécurité physique** : la puce résiste aux tentatives d'extraction | Risque de **perte** ou de **vol** |
| **Authentification forte** (quelque chose que l'on possède) | |

Exemples : **Thales SafeNet eToken** et **IDPrime**, **IDEMIA ID-One** *(ex-Oberthur Technologies)*, **HID Crescendo**, **STMicroelectronics STSAFE** pour l'IoT.

### 🧰 Les HSM

Un **HSM** *(Hardware Security Module)* est un équipement dédié qui **génère, stocke et utilise** les clés, dans un boîtier **isolé physiquement et logiquement**. Les clés n'en sortent jamais en clair : ce sont les données qui viennent au HSM pour être chiffrées ou signées.

| ✅ **Avantages** | ⚠️ **Limites** |
| --- | --- |
| **Sécurité** : isolation matérielle, résistance à l'effraction | **Coût** élevé |
| **Haute disponibilité** en grappe | **Complexité** d'administration |
| **Certifications** (FIPS 140-3, Critères communs) | Capacité et performances à dimensionner |

Les prix varient beaucoup selon les performances et le niveau de certification :

| **Gamme** | **Prix indicatif** | **Pour qui ?** |
| --- | --- | --- |
| **Entrée de gamme** | 500 à 5 000 € | Petites structures |
| **Milieu de gamme** | 5 000 à 50 000 € | Entreprises moyennes, fonctions avancées |
| **Haut de gamme** | 50 000 à 500 000 € | Grandes entreprises, très haute sécurité |

Exemples :

- **Thales Luna PCIe HSM** : une carte installée directement dans un serveur ;
- **Thales Luna Network HSM 7** : un HSM réseau, partagé par plusieurs applications ;
- **Eviden Trustway Proteccio** *(ex-Atos)* : un HSM français, qualifié par l'ANSSI.

Les grands fournisseurs proposent aussi des **HSM dans le cloud** : **AWS CloudHSM**, **Azure Managed HSM**, **Google Cloud HSM**.

## <RdIcon name="award" /> Certifications du chiffrement

### 📜 Les Critères communs

Les **Critères communs** *(Common Criteria, ISO/IEC 15408)* sont une norme internationale d'**évaluation de la sécurité des produits**. On définit d'abord la **cible de sécurité** (les exigences), puis des **laboratoires accrédités** vérifient la conception et le fonctionnement du produit.

Le résultat est un niveau d'assurance, de **EAL1 à EAL7** *(Evaluation Assurance Level)* :

| **Niveau** | **Signification** |
| --- | --- |
| **EAL1** | Testé fonctionnellement |
| **EAL2** | Testé structurellement |
| **EAL3** | Testé et vérifié méthodiquement |
| **EAL4** | Conçu, testé et vérifié méthodiquement (le niveau courant des produits commerciaux) |
| **EAL5** | Conçu de façon semi-formelle et testé |
| **EAL6** | Conception vérifiée de façon semi-formelle et testée |
| **EAL7** | Conception vérifiée **formellement** et testée |

> 💡 Un niveau EAL mesure la **rigueur de l'évaluation**, pas la **robustesse** du produit. Il faut toujours lire la **cible de sécurité** : un produit EAL4+ peut avoir été évalué sur un périmètre très réduit.

Depuis février 2025, l'Union européenne applique son propre schéma, l'**EUCC**, fondé sur les Critères communs et issu du **Cybersecurity Act**. Il remplace progressivement les schémas nationaux, comme celui de l'ANSSI.

### 📗 FIPS 140-3

La norme américaine **FIPS 140**, publiée par le **NIST**, fixe les exigences de sécurité des **modules cryptographiques** : algorithmes, fonctions de hachage, générateurs d'aléa, protection physique… Elle comprend **quatre niveaux** de sécurité, et sa validation passe par des tests approfondis. Elle est reconnue dans le monde entier.

La version **FIPS 140-3** a remplacé la FIPS 140-2 : depuis septembre 2026, les dernières certifications FIPS 140-2 sont passées en **historique**.

### 🏵️ Quelle certification pour un produit de chiffrement ?

| **Certification** | **Pertinence pour le chiffrement** |
| --- | --- |
| ❌ **ISO 27001** | Non pertinente : elle certifie un **SMSI**, pas un produit |
| 🆗 **Cybersecurity Act** (schémas européens) | Cadre européen de 2019 pour certifier produits et services |
| 🆗 **Critères communs** / **EUCC** | Valable pour tout type de produit, dont les produits de chiffrement |
| ✅ **FIPS 140-3** | Spécifique aux **modules cryptographiques** |

En France, l'ANSSI délivre aussi des **qualifications** (élémentaire, standard, renforcée) aux produits de sécurité, qui s'ajoutent à la certification.

### 📘 Le projet EUCS

L'**EUCS** *(European Cybersecurity Certification Scheme for Cloud Services)* est le futur schéma européen de certification des **services cloud**, préparé par l'**ENISA** dans le cadre du Cybersecurity Act. Il prévoit **trois niveaux d'assurance** : **élémentaire**, **substantiel** et **élevé**, ce dernier fondé sur la norme **ISO/IEC 17065** de certification des produits et services.

Les premiers projets prévoyaient, pour le niveau le plus élevé, que le fournisseur **ne puisse pas accéder aux clés de chiffrement**, et donc qu'il ne manipule que des données chiffrées, à l'abri de lois extraterritoriales comme le **Cloud Act**. Ces **exigences de souveraineté** ont été retirées du projet en 2024, faute d'accord entre États membres, et le schéma tarde à être adopté.

> ⚠️ **Attention :** l'EUCS évolue encore. Consultez le site de l'[ENISA](https://www.enisa.europa.eu/) pour connaître son état. En France, c'est la qualification **SecNumCloud** qui impose aujourd'hui une immunité aux lois extraterritoriales.

## <RdIcon name="user-x" /> La pseudonymisation par tokenisation

### 📑 Pseudonymiser, tokeniser, anonymiser

La **pseudonymisation** remplace les données personnelles par des **pseudonymes**, pour qu'on ne puisse plus identifier directement une personne **sans informations complémentaires**. Les données restent exploitables pour un traitement légitime.

La **tokenisation** est une technique de pseudonymisation : chaque donnée sensible est remplacée par un **jeton** *(token)*, un identifiant unique **sans lien mathématique** avec la valeur d'origine. Le lien n'existe que dans une **table de correspondance**, stockée à part et très protégée.

![Une même fiche sous trois formes : données personnelles, pseudonymisées puis anonymisées](../img/pseudonymisation.svg)

### ⚙️ Le mécanisme

1. **Identifier** les données sensibles à protéger ;
2. **Créer une table de correspondance** sécurisée, qui associe chaque valeur réelle à un jeton ;
3. **Tokeniser** : remplacer les valeurs par les jetons ;
4. **Traiter** les données tokenisées pour les opérations courantes ;
5. **Contrôler l'accès** à la table de correspondance : c'est elle qu'il faut protéger avant tout.

### 🏬 Exemple : un site de e-commerce

Les clients d'un site marchand créent un compte avec des données personnelles : nom, prénom, adresse, e-mail… Le site veut confier à un **prestataire** l'analyse du **panier moyen par ville**.

Base de données avant pseudonymisation :

| **ID client** | **Nom** | **Prénom** | **Ville** | **ID compte** | **Total commandes HT** |
| --- | --- | --- | --- | --- | --- |
| 45682 | Wayne | Bruce | Marseille | bruce.wayne@email.com | 259,99 € |
| 58562 | Kent | Clark | Lyon | clark.kent@email.com | 129,99 € |
| 49952 | Prince | Diana | Paris | diana.prince@email.com | 229,99 € |

Pour transmettre ces données, le RGPD exige que :

- les données ne permettent plus d'identifier une personne **sans informations supplémentaires** ;
- ces informations supplémentaires soient **conservées séparément** ;
- des **mesures techniques et organisationnelles** garantissent leur confidentialité et leur intégrité.

Base de données transmise, après pseudonymisation :

| **ID client** | **Nom** | **Prénom** | **Ville** | **ID compte** | **Total commandes HT** |
| --- | --- | --- | --- | --- | --- |
| tk-7f3a | Dark | Donnie | Marseille | tk-c91e | 259,99 € |
| tk-2b8d | Blue | Billie | Lyon | tk-5d07 | 129,99 € |
| tk-e46c | Red | Rosie | Paris | tk-a3f2 | 229,99 € |

La **table de correspondance**, conservée par le site, permet de revenir aux valeurs réelles :

| **Pseudonyme** | **Valeur réelle** |
| --- | --- |
| tk-7f3a | 45682 |
| Dark / Donnie | Wayne / Bruce |
| Blue / Billie | Kent / Clark |
| Red / Rosie | Prince / Diana |
| tk-c91e | bruce.wayne@email.com |
| … | … |

Le prestataire peut calculer le panier moyen par ville, sans jamais savoir qui sont les clients.

> ✅ **À retenir :** les **données brutes**, les **données pseudonymisées** et la **table de correspondance** doivent être stockées à **trois endroits distincts**.

### 🆚 Pseudonymisation ou anonymisation ?

L'**anonymisation** rend **impossible**, de façon **irréversible**, toute réidentification. La **pseudonymisation** reste **réversible** pour qui détient la table de correspondance.

| | **Pseudonymisation** | **Anonymisation** |
| --- | --- | --- |
| **Statut des données** | Toujours **personnelles** : soumises au RGPD | **Anonymes** : hors du champ du RGPD |
| **Réutilisation** | Sous conditions | Sans restriction |
| **Utilité des données** | Préservée | Plus ou moins dégradée |
| **Méthodes** | Compteur, générateur aléatoire, hachage, chiffrement à clé secrète, tokenisation | Confidentialité différentielle, randomisation, k-anonymat, l-diversité, t-proximité |
| **Complexité** | Simple à moyenne | Variable, souvent élevée |

*D'après la CNIL.*

> ⚠️ **Attention :** des données **pseudonymisées** restent des **données personnelles**. Les qualifier d'« anonymes » est une erreur fréquente, et un manquement au RGPD.

### ✅ Les avantages de la tokenisation

- **Protection de la vie privée** : les données sensibles sont séparées des données traitées ;
- **Conformité au RGPD** : la pseudonymisation est explicitement recommandée par le règlement ;
- **Sécurité** : un jeton volé ne révèle rien sans la table de correspondance ;
- **Utilité préservée** : les données restent exploitables pour l'analyse.

## <RdIcon name="clipboard-check" /> À retenir

- **BYOK** : le client fournit sa clé, mais elle est stockée **chez le fournisseur**. **HYOK** : la clé **ne quitte jamais** l'organisation. **BYOE** : le client choisit aussi ses algorithmes.
- Les **cartes à puce** et les **HSM** confinent les clés dans du matériel dont elles ne sortent pas.
- Pour un produit de chiffrement, les bonnes références sont **FIPS 140-3** et les **Critères communs** (EUCC), pas l'ISO 27001.
- L'**EUCS** prévoyait d'interdire au fournisseur l'accès aux clés ; ces exigences ont été retirées en 2024.
- La **tokenisation** remplace les données par des **jetons** ; la **table de correspondance** doit être isolée.
- Des données **pseudonymisées** restent **personnelles** ; seules des données **anonymisées** sortent du RGPD.
