---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="shield" /> Introduction à la sécurité du cloud
<ais />

## <RdIcon name="message-circle-question" /> Les cinq mythes de la sécurité du cloud

### 1️⃣ « Une infrastructure sur site sera toujours plus sûre »

C'est à nuancer. La sécurité d'une infrastructure **sur site** *(on-premise)* dépend de la qualité de sa mise en œuvre, de l'**expertise** des équipes et de la pertinence de l'**analyse de risques**. Celle d'une solution cloud dépend du **modèle de service** (IaaS, PaaS, SaaS), du **fournisseur** choisi et de l'expertise en sécurité cloud.

Les grands fournisseurs investissent massivement dans la sécurité, bien plus que la plupart des entreprises ne peuvent le faire. **Le niveau de sécurité dépend davantage de la mise en œuvre que du type d'infrastructure.**

Ce mythe persiste en partie à cause des **OIV** *(Opérateurs d'Importance Vitale)* : pour des raisons réglementaires et de sécurité nationale, ils doivent garder un contrôle total sur certaines de leurs infrastructures.

### 2️⃣ « Il n'y a aucun risque, mes données sont chiffrées »

Le chiffrement seul ne suffit pas. Il doit être bien fait à quatre niveaux :

| **Niveau** | **Points de vigilance** |
| --- | --- |
| **Algorithmes** | Éviter les algorithmes faibles ou « maison » ; suivre les recommandations de l'ANSSI, de l'ENISA ou du NIST |
| **Implémentation** | S'assurer de l'absence de failles ; privilégier les produits certifiés |
| **Administration** | Installer et configurer correctement ; **gérer les clés** avec rigueur |
| **Utilisation** | Définir des procédures claires ; former le personnel |

Et surtout : **qui détient les clés ?** Un chiffrement dont le fournisseur garde les clés ne protège pas contre le fournisseur lui-même. Voir [Le chiffrement dans le cloud](./chiffrement).

### 3️⃣ « Mon fournisseur est certifié ISO 27001, je suis rassuré »

La certification **ISO 27001** atteste qu'un **système de management de la sécurité de l'information** (SMSI) est en place, avec un processus d'amélioration continue, **sur un périmètre choisi par le fournisseur lui-même**. **Elle n'atteste pas d'un niveau de sécurité.**

- Elle ne garantit ni la pertinence de l'**analyse de risques**, ni l'adéquation des **mesures de sécurité**.
- Le certificat est **peu transparent** : il ne dit rien des mesures réellement appliquées, ni des **risques résiduels**.
- L'analyse porte sur les risques **du fournisseur**, pas sur ceux qui pèsent sur **les données de ses clients**.

La certification reste utile : elle apporte une **crédibilité commerciale** et elle est devenue **indispensable**. Aujourd'hui, seuls les très petits fournisseurs ne l'ont pas.

> ⚠️ **Attention :** toujours vérifier le **périmètre** d'une certification. Un fournisseur peut être certifié pour un seul data center, ou pour un seul de ses services.

### 4️⃣ « La sécurité, c'est l'affaire de mon fournisseur »

Non : la sécurité du cloud est une **responsabilité partagée** entre le client et le fournisseur (CSP, *Cloud Service Provider*). Le fournisseur sécurise l'infrastructure, le client sécurise ce qu'il y installe. Voir [le modèle de responsabilité partagée](#le-modele-de-responsabilite-partagee) plus bas.

### 5️⃣ « Le graal, c'est le cloud souverain »

Le **cloud souverain** est apparu en France au début des années 2010 avec le projet **Andromède**, porté par Orange, Thales et Dassault Systèmes, pour bâtir une infrastructure nationale indépendante des fournisseurs américains.

- **2009-2012** : le projet, doté de 150 millions d'euros de fonds publics, se scinde en deux : **Cloudwatt** (Orange, Thales) et **Numergy** (SFR, Bull).
- **Vers 2015-2020** : faute de clients face à la concurrence des géants américains et à cause de coûts d'infrastructure élevés, les deux projets échouent : Numergy est repris par SFR, et Cloudwatt ferme définitivement en 2020.

L'État change alors de stratégie, avec le **cloud de confiance**, lancé en **2021** : utiliser les technologies des leaders (Microsoft, Google), mais **opérées en France par des entreprises européennes**, à l'abri des lois extraterritoriales. Les conditions :

- une exploitation **depuis l'Europe**, par une entité **européenne** ;
- **aucun lien** avec une entreprise soumise à des lois extraterritoriales (comme le Cloud Act américain) ;
- un hébergement des données **dans l'Union européenne**.

Concrètement, ce niveau de confiance se prouve par la qualification **SecNumCloud** de l'ANSSI (voir [Les référentiels de sécurité](./referentiels)). Deux coentreprises sont nées de cette stratégie :

- **Bleu** (Orange et Capgemini), qui opère les technologies **Microsoft** ;
- **S3NS** (Thales), qui opère les technologies **Google Cloud**.

> 💡 Un cloud souverain n'est pas automatiquement plus **sûr** : la souveraineté protège d'un accès juridique étranger aux données, pas d'une mauvaise configuration ou d'une attaque.

## <RdIcon name="octagon-alert" /> La sécurité, premier frein au cloud

Selon une étude d'**Aptum**, la sécurité est à la fois la **première raison d'adopter le cloud** (51 % des répondants) et son **premier frein** (38 %). Les entreprises s'inquiètent surtout du **contrôle et de la gouvernance** (82 %), de la **visibilité depuis une console unique** (81 %) et de leur capacité à **satisfaire les audits de conformité** (80 %).

Les principaux freins :

1. **Confidentialité** : peur des accès non autorisés et des fuites de données ;
2. **Conformité** : respect des réglementations sur la protection des données ;
3. **Contrôle** : réticence à déléguer la gestion de l'infrastructure ;
4. **Sécurité technique** : protéger applications et données dans un environnement **partagé** ;
5. **Migration** : risques liés au transfert des données ;
6. **Complexité** : garder une sécurité cohérente dans un environnement cloud, souvent multicloud.

## <RdIcon name="handshake" /> Le modèle de responsabilité partagée

Dans le cloud, la sécurité est **partagée** : le fournisseur sécurise **le cloud lui-même**, le client sécurise **ce qu'il met dans le cloud**. La frontière dépend du modèle de service : plus on monte de l'IaaS vers le SaaS, plus le fournisseur prend en charge.

![Répartition des responsabilités entre client et fournisseur, sur site puis en IaaS, PaaS et SaaS](../img/responsabilites-modeles.svg)

| **Le fournisseur (CSP)** | **Le client** |
| --- | --- |
| Sécurité physique des data centers, contrôle d'accès aux locaux | Configuration sécurisée des applications et des services |
| Sécurité de l'infrastructure : réseau, pare-feu, détection d'intrusion | Protection des données sensibles, gestion des droits d'accès |
| Mise à disposition des services de chiffrement et d'identité (IAM) | Utilisation de ces services : gestion des clés, des identités, supervision, sauvegardes |

Pour que cela fonctionne :

- les **rôles** de chacun doivent être clairement établis ;
- les **garanties de sécurité** doivent être écrites dans des **SLA** détaillés ;
- le client doit appliquer les **bonnes pratiques** recommandées par le fournisseur.

> ✅ **À retenir :** dans tous les modèles, même en SaaS, **les données et les accès restent sous la responsabilité du client**.

## <RdIcon name="book-open" /> Le cadre normatif ISO 27000

### 📘 ISO 27001 et ISO 27002

L'**ISO/IEC 27001** définit les **exigences** d'un **SMSI** : un système de management qui protège la **confidentialité**, l'**intégrité** et la **disponibilité** de l'information. Ce SMSI doit être **pertinent**, **exploitable** et **évolutif**. C'est la norme sur laquelle une organisation se fait **certifier**.

L'**ISO/IEC 27002** la complète par un **guide de bonnes pratiques** : elle détaille les mesures de sécurité à mettre en place. Depuis la version 2022, elle compte **93 mesures**, réparties en **quatre thèmes** :

| **Thème** | **Exemples de mesures** |
| --- | --- |
| **Organisationnel** (37 mesures) | Politiques de sécurité, gouvernance, gestion des fournisseurs, sécurité du cloud |
| **Humain** (8) | Sensibilisation, formation, sélection du personnel |
| **Physique** (14) | Protection des locaux et du matériel |
| **Technologique** (34) | Identités, journaux, sauvegardes, réseaux, vulnérabilités, changements, chiffrement |

### 📚 La famille ISO 27000

| **Norme** | **Titre** | **Type** |
| --- | --- | --- |
| ISO/IEC 27000 | Vue d'ensemble et vocabulaire | Vocabulaire |
| ISO/IEC 27001 | SMSI : exigences | Exigences |
| ISO/IEC 27002 | Mesures de sécurité de l'information | Guide |
| ISO/IEC 27003 | Lignes directrices pour la mise en œuvre du SMSI | Guide |
| ISO/IEC 27004 | Surveillance, mesure, analyse et évaluation | Guide |
| ISO/IEC 27005 | Gestion des risques liés à la sécurité de l'information | Guide |
| ISO/IEC 27006 | Exigences pour les organismes de certification | Exigences |
| ISO/IEC 27007 | Lignes directrices pour l'audit des SMSI | Guide |
| ISO/IEC 27008 | Lignes directrices pour l'évaluation des mesures de sécurité | Guide |
| ISO/IEC 27017 | Mesures de sécurité pour les services cloud | Guide |
| ISO/IEC 27018 | Protection des données personnelles dans le cloud public | Guide |
| ISO/IEC 27701 | Système de management de la protection de la vie privée | Exigences |

> 💡 Depuis son édition **2025**, l'**ISO 27701** est une norme autonome : une organisation peut se faire certifier sans être d'abord certifiée ISO 27001.

## <RdIcon name="cloud" /> Les normes ISO 27017 et 27018 pour le cloud

### 📕 ISO/IEC 27017

L'**ISO/IEC 27017** (2015) se consacre à la **sécurité des services cloud**. Elle s'adresse **à la fois aux fournisseurs et à leurs clients**, et complète l'ISO 27002 de deux façons :

- des **recommandations cloud** ajoutées à **37 mesures** existantes de l'ISO 27002 ;
- **7 nouvelles mesures** propres au cloud :
    1. le **partage des responsabilités** entre client et fournisseur ;
    2. la **restitution et la suppression des actifs** en fin de contrat ;
    3. la **protection et la séparation des environnements virtuels** ;
    4. le **durcissement des machines virtuelles** ;
    5. la sécurité des **opérations d'administration** ;
    6. la **surveillance** des activités du client dans le cloud ;
    7. la cohérence entre la sécurité des **réseaux virtuels et physiques**.

### 📙 ISO/IEC 27018

L'**ISO/IEC 27018** (publiée en 2014, révisée en 2019) protège les **données personnelles** dans le **cloud public**. Elle guide les fournisseurs qui traitent ces données pour le compte de leurs clients :

- en ajoutant des **recommandations de confidentialité** aux mesures de l'ISO 27002 ;
- en introduisant des **mesures nouvelles**, dédiées aux données personnelles (consentement, transparence, notification des violations, restitution).

### ❌ Les limites de ces normes

Beaucoup de fournisseurs affichent des « certifications » ISO 27017 et 27018. Or ce sont des **guides de bonnes pratiques**, pas des normes d'exigences : **on ne peut pas être certifié** ISO 27017 ou 27018 en tant que tel.

En réalité, un organisme certificateur atteste que la **déclaration d'applicabilité** (DdA) du SMSI ISO 27001 **intègre** les mesures des ISO 27017 et 27018. Ces « certificats » servent surtout à compenser les limites de l'ISO 27001 pour le cloud, avec une forte dimension **marketing**.

![Exemple de certificat : l'AFNOR atteste que le SMSI d'un fournisseur intègre les mesures ISO 27017 et ISO 27018 dans sa déclaration d'applicabilité](../img/certificat-iso27018.png)

*Dans cet exemple, l'AFNOR certifie que le SMSI d'Orange Business a intégré les recommandations de l'ISO 27017 et de l'ISO 27018 dans sa déclaration d'applicabilité.*

### 🔎 Le cas de la gestion des clés

L'ISO 27017 émet des recommandations sur la **gestion des clés de chiffrement**, côté client et côté fournisseur. Mais sur ce point pourtant crucial pour la sécurité du cloud, ses exigences portent **sur le client** : elle ne fixe **aucun critère précis** au fournisseur. C'est une limite importante.

## <RdIcon name="clipboard-check" /> À retenir

- Le cloud n'est **ni plus ni moins sûr** que le sur site : tout dépend de la **mise en œuvre**.
- Le chiffrement ne protège que si les **algorithmes**, l'**implémentation**, l'**administration des clés** et l'**usage** sont maîtrisés.
- **ISO 27001** certifie un **processus** (le SMSI), pas un niveau de sécurité ; vérifiez toujours son **périmètre**.
- La sécurité est une **responsabilité partagée** : le client reste toujours responsable de ses **données** et de ses **accès**.
- Le **cloud de confiance** (Bleu, S3NS) succède aux échecs du cloud souverain (Cloudwatt, Numergy), et s'appuie sur la qualification **SecNumCloud**.
- **ISO 27017** (sécurité du cloud) et **ISO 27018** (données personnelles) sont des **guides** : elles ne se certifient pas seules.
