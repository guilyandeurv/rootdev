---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-aws" /> AWS : réseau, stockage et bases de données
<ais />

## <RdIcon name="network" /> La mise en réseau

### 🔐 Amazon VPC

**Amazon VPC** *(Virtual Private Cloud)* crée une **section isolée du cloud AWS**, dans laquelle on déploie ses ressources sur un réseau virtuel personnalisé. Ce réseau se découpe en **sous-réseaux**, publics ou privés, qui hébergent par exemple des instances EC2.

Deux passerelles ouvrent le VPC vers l'extérieur :

- la **passerelle Internet** *(Internet Gateway)* : c'est la **porte d'entrée** du VPC depuis Internet. Sans elle, les ressources du VPC sont inaccessibles du public ;
- la **passerelle de réseau privé virtuel** *(Virtual Private Gateway)* : elle établit un **tunnel VPN chiffré** entre le VPC et un réseau privé (data center sur site, réseau d'entreprise). Le trafic emprunte Internet, mais il est protégé, et seuls les réseaux approuvés sont autorisés.

![Connexion VPN entre le data center d'une entreprise et un sous-réseau privé d'un VPC, via une passerelle VPN](../img/vpc-vpn.svg)

### 🚤 AWS Direct Connect

**AWS Direct Connect** établit une **liaison privée dédiée** entre le data center d'une entreprise et un VPC.

Imaginez un couloir privé qui relie un immeuble à un café, réservé aux résidents : on ne passe plus par la rue. Le trafic ne traverse **jamais l'Internet public**, ce qui augmente la bande passante disponible, stabilise les performances et peut réduire les coûts réseau.

| | **VPN** | **Direct Connect** |
| --- | --- | --- |
| **Support** | Internet public, trafic chiffré | Liaison physique dédiée |
| **Mise en place** | Quelques minutes | Plusieurs semaines |
| **Performances** | Variables, selon Internet | Stables et prévisibles |
| **Coût** | Faible | Plus élevé |

### 🛣️ Amazon Route 53

**Amazon Route 53** est le **service DNS** d'AWS. Il oriente les requêtes des utilisateurs vers les applications, qu'elles soient hébergées sur AWS ou ailleurs, et centralise la gestion des enregistrements DNS des domaines. Il permet aussi d'acheter des noms de domaine.

Voici comment Route 53 et CloudFront travaillent ensemble, pour une application qui tourne sur des instances EC2 dans un groupe Auto Scaling, derrière un équilibreur de charge :

1. le client demande le site, et **Route 53 résout** son nom en adresse IP ;
2. la requête est dirigée vers **CloudFront**, qui sert le contenu en cache s'il l'a ;
3. sinon, CloudFront transmet la requête à l'**équilibreur de charge** ;
4. l'équilibreur la confie à une **instance EC2** du groupe Auto Scaling.

![Parcours d'une requête : résolution DNS par Route 53, CloudFront, équilibreur de charge, puis groupe Auto Scaling](../img/route53-cloudfront.svg)

## <RdIcon name="hard-drive" /> Le stockage

### 💿 Stockage d'instance et Amazon EBS

Le **stockage d'instance** est un disque **temporaire**, physiquement attaché au serveur qui héberge une instance EC2. Ses données **disparaissent** quand l'instance est arrêtée : au redémarrage, elle peut se retrouver sur un autre serveur physique.

![Stockage d'instance : l'instance tourne avec son stockage, s'arrête, et les données sont supprimées](../img/stockage-instance.svg)

> ⚠️ **Attention :** AWS réserve le stockage d'instance aux **données temporaires** : cache, tampons, fichiers de travail.

**Amazon EBS** *(Elastic Block Store)* fournit au contraire des **volumes persistants** : les données restent disponibles même après l'arrêt de l'instance. On définit la taille et le type du volume, puis on l'attache à une instance EC2. Un volume EBS vit dans **une seule zone de disponibilité**.

Pour protéger ces données, on crée des **instantanés** *(snapshots)* EBS. Ce sont des **sauvegardes incrémentielles** : le premier instantané copie toutes les données, les suivants ne copient que les **blocs modifiés** depuis le précédent.

![Instantanés EBS : le premier jour, toutes les données sont sauvegardées ; ensuite, seuls les blocs modifiés](../img/ebs-snapshots.svg)

### 💽 Amazon S3

Dans le **stockage objet**, chaque **objet** réunit trois éléments :

- les **données** : n'importe quel fichier (image, vidéo, document, sauvegarde…) ;
- les **métadonnées** : des informations sur le fichier ;
- une **clé** : son identifiant unique.

Contrairement au stockage en bloc, **modifier un fichier oblige à réécrire tout l'objet**.

**Amazon S3** *(Simple Storage Service)* est le service de stockage objet d'AWS. Les objets sont rangés dans des **compartiments** *(buckets)*. L'espace total est illimité, et un objet peut aujourd'hui atteindre **50 To** (contre 5 To jusqu'à fin 2025). S3 offre le contrôle d'accès, le **versionnage** des objets et la facturation à l'usage.

Les **classes de stockage** se choisissent selon la **fréquence d'accès** aux données et la **disponibilité** requise :

| **Classe** | **Usage** | **Particularité** |
| --- | --- | --- |
| **S3 Standard** | Données consultées fréquemment | Répliquée sur au moins 3 zones de disponibilité |
| **S3 Express One Zone** | Accès très fréquent, latence minimale | Une seule zone, performances les plus élevées |
| **S3 Standard-IA** | Données peu consultées | Stockage moins cher, récupération plus chère |
| **S3 One Zone-IA** | Données peu consultées et faciles à recréer | Une seule zone, prix réduit |
| **S3 Intelligent-Tiering** | Accès imprévisibles | Déplacement automatique entre classes, frais de surveillance mensuels |
| **S3 Glacier Instant Retrieval** | Archives à consulter immédiatement | Récupération en millisecondes |
| **S3 Glacier Flexible Retrieval** | Archivage économique | Récupération en minutes ou en heures |
| **S3 Glacier Deep Archive** | Archivage à long terme | La moins chère, récupération en 12 h environ |
| **S3 on Outposts** | Données à garder sur site | Stockage S3 sur le matériel AWS Outposts installé chez le client |

### 📁 Amazon EFS

Le **stockage de fichiers** permet à de nombreux clients (utilisateurs, applications, serveurs) d'accéder **en même temps** aux mêmes données, par des chemins de fichiers partagés.

**Amazon EFS** *(Elastic File System)* est un système de fichiers managé qui **grandit et rétrécit automatiquement**, jusqu'à plusieurs pétaoctets, sans interruption de service. C'est un **service régional** : il stocke les données dans plusieurs zones de disponibilité.

| | **Stockage d'instance** | **EBS** | **EFS** | **S3** |
| --- | --- | --- | --- | --- |
| **Type** | Bloc | Bloc | Fichiers | Objet |
| **Persistance** | Non | Oui | Oui | Oui |
| **Portée** | Le serveur hôte | Une zone | Une région (plusieurs zones) | Une région |
| **Accès** | Une instance | Une instance (en général) | Des milliers d'instances | Par API, depuis partout |

## <RdIcon name="database" /> Les bases de données

### 📀 Amazon RDS

Une **base de données relationnelle** stocke des données reliées entre elles, dans des tables, et se manipule en **SQL**. Un café peut par exemple y enregistrer ses produits (nom, taille, prix) et suivre les achats de ses clients :

| **ID** | **Nom du produit** | **Taille** | **Prix** |
| --- | --- | --- | --- |
| 1 | Café moulu torréfié moyen | 350 ml | 5,30 USD |
| 2 | Café moulu torréfié foncé | 600 ml | 9,27 USD |

**Amazon RDS** *(Relational Database Service)* fait tourner ces bases dans le cloud AWS. Il **automatise l'administration** (installation, correctifs, sauvegardes), propose le **chiffrement** au repos et en transit, et s'intègre aux autres services AWS comme Lambda.

RDS prend en charge plusieurs moteurs : **Amazon Aurora**, **PostgreSQL**, **MySQL**, **MariaDB**, **Oracle Database**, **Microsoft SQL Server** et **IBM Db2**.

### 🚲 Amazon DynamoDB

**Amazon DynamoDB** est une base de données **NoSQL clé-valeur**, entièrement **serverless** : aucun serveur ni logiciel à gérer. Elle répond en **quelques millisecondes**, quelle que soit la charge, et s'adapte automatiquement à la capacité nécessaire.

Elle utilise des **schémas souples** : les données sont rangées dans des tables, où chaque élément est identifié par une **clé** et porte des **attributs** qui peuvent varier d'un élément à l'autre.

| **Clé** | **Valeur** |
| --- | --- |
| 1 | Nom : John Doe · Adresse : 123 Any Street · Boisson préférée : latte moyen |
| 2 | Nom : Mary Major · Adresse : 100 Main Street · Anniversaire : 5 juillet 1994 |

Les deux éléments n'ont pas les mêmes attributs : c'est ce qui distingue une base NoSQL d'une base relationnelle.

| | **RDS (relationnel)** | **DynamoDB (NoSQL)** |
| --- | --- | --- |
| **Structure** | Tables et schéma fixes | Clé-valeur, schéma souple |
| **Langage** | SQL | API |
| **Points forts** | Requêtes complexes, jointures, transactions | Très forte montée en charge, latence faible et constante |
| **Gestion** | Service managé (instances de base de données) | Serverless |

## <RdIcon name="clipboard-check" /> À retenir

- Un **VPC** isole ses ressources dans un réseau privé ; la **passerelle Internet** l'ouvre au public, la **passerelle VPN** le relie à un réseau d'entreprise.
- **Direct Connect** offre une liaison privée dédiée, sans passer par Internet.
- **Route 53** est le DNS d'AWS ; il travaille avec **CloudFront** pour diriger et accélérer le trafic.
- Le **stockage d'instance** est temporaire ; **EBS** est persistant, et ses **instantanés** sont incrémentiels.
- **S3** stocke des objets dans des compartiments, avec des classes allant de **Standard** à **Glacier Deep Archive**.
- **EFS** est un système de fichiers partagé et régional.
- **RDS** gère des bases relationnelles, **DynamoDB** une base NoSQL clé-valeur serverless.
