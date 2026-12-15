---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-aws" /> AWS : infrastructure mondiale et calcul
<ais />

## <RdIcon name="globe" /> Présentation d'Amazon Web Services

**Amazon Web Services** (AWS) est le leader mondial du cloud. Lancé en 2006, il propose plus de **200 services** à la demande : calcul, stockage, bases de données, analyse, sécurité… le tout facturé **à l'usage**.

Ses atouts :

- l'**élasticité** : les ressources s'ajustent à la hausse comme à la baisse ;
- une **gamme très large**, qui couvre tous les domaines du cloud ;
- un **réseau mondial** de data centers, pour la haute disponibilité et une faible latence ;
- la **tarification à l'usage**, sans investissement initial ;
- des **services managés**, qui libèrent les équipes de l'exploitation ;
- de nombreux **outils de sécurité**.

## <RdIcon name="map" /> Régions, zones et emplacements périphériques

### 🌍 Les régions

AWS construit ses **régions** (Paris, Francfort, Dublin, Tokyo, Ohio, São Paulo…) au plus près des zones d'activité économique. Chaque région regroupe plusieurs data centers, et les régions sont reliées entre elles par un réseau de fibre optique privé.

Les régions sont **isolées** les unes des autres : aucune donnée ne quitte une région sans l'**autorisation explicite** du client. Des données stockées à Francfort restent en Allemagne. Cette isolation est essentielle pour la **souveraineté des données**, soumises aux lois locales.

Le choix d'une région repose sur **quatre critères** :

1. **La conformité** : certaines données doivent rester dans un pays donné (par exemple, des données britanniques dans la région de Londres) ;
2. **La proximité** : une région proche des clients réduit la latence ;
3. **Les services disponibles** : les nouveautés AWS arrivent progressivement, région par région ;
4. **Le prix** : les tarifs varient d'une région à l'autre, selon la fiscalité et les coûts locaux.

### 🔲 Les zones de disponibilité

Une **zone de disponibilité** *(Availability Zone, AZ)* est un data center, ou un groupe de data centers, à l'intérieur d'une région. Les zones sont distantes de **plusieurs dizaines de kilomètres** : assez proches pour garder une latence faible entre elles, assez éloignées pour qu'un sinistre ne les touche pas toutes.

![La région us-west-1 (Californie du Nord) et ses trois zones de disponibilité, reliées par des liaisons à faible latence](../img/aws-region-zones.svg)

Prenons une application hébergée sur **Amazon EC2** dans la région us-west-1 :

1. **Une seule instance** en us-west-1a : si la zone tombe, l'application tombe avec elle ;
2. **Deux instances**, en us-west-1a et us-west-1b : c'est la **bonne pratique** ;
3. **Panne de us-west-1a** : l'application continue de tourner en us-west-1b.

![Haute disponibilité : une instance unique, puis deux instances réparties sur deux zones, puis la panne d'une zone](../img/aws-haute-disponibilite.svg)

> ✅ **À retenir :** répartir ses ressources sur **au moins deux zones de disponibilité** est la base d'une architecture résiliente.

### 📍 Les emplacements périphériques

Un **emplacement périphérique** *(edge location)* est un site **Amazon CloudFront**, le CDN d'AWS. Il garde en cache des copies du contenu au plus près des utilisateurs.

Exemple : une entreprise stocke ses données au **Brésil**, mais ses clients sont en **Chine**.

1. **Origine** : les données sont stockées au Brésil ;
2. **Emplacement périphérique** : une copie est mise en cache près des clients chinois ;
3. **Client** : quand un client demande un fichier, CloudFront le sert depuis le cache local, bien plus rapidement.

![Fonctionnement de CloudFront : la première requête remonte jusqu'à l'origine, les suivantes sont servies par le cache local](../img/cloudfront-edge.svg)

## <RdIcon name="cpu" /> Amazon EC2

**Amazon EC2** *(Elastic Compute Cloud)* fournit des **serveurs virtuels**, appelés **instances**.

| **Infrastructure traditionnelle** | **Amazon EC2** |
| --- | --- |
| Acheter le matériel | Lancer un serveur en quelques minutes |
| Attendre la livraison | L'arrêter dès qu'il ne sert plus |
| Installer et configurer | Ne payer que l'utilisation réelle |

L'utilisation se résume en trois étapes :

1. **Lancer** : choisir un modèle (système d'exploitation et applications, appelé **AMI**), un type d'instance et les règles de sécurité réseau ;
2. **Se connecter** à l'instance (SSH, RDP, console…) ;
3. **Utiliser** : installer ses logiciels, gérer son stockage et ses fichiers.

### 💻 Les familles d'instances

| **Famille** | **Optimisée pour** | **Cas d'usage** |
| --- | --- | --- |
| **Usage général** (M, T) | Équilibre calcul, mémoire, réseau | Serveurs d'applications, de jeux, backends, petites et moyennes bases de données |
| **Calcul optimisé** (C) | Processeur | Serveurs web à haute performance, calcul intensif, traitement par lots |
| **Mémoire optimisée** (R, X) | Mémoire vive | Bases de données hautes performances, traitement en temps réel |
| **Calcul accéléré** (P, G, Inf) | GPU et accélérateurs | Calcul scientifique, graphisme, apprentissage automatique, streaming |
| **Stockage optimisé** (I, D) | Disques locaux rapides | Systèmes de fichiers distribués, bases de données transactionnelles (OLTP) |

### 💶 Les modèles de tarification

| **Modèle** | **Principe** | **Pour quel usage** |
| --- | --- | --- |
| **À la demande** | Paiement à la seconde, sans engagement | Charges courtes et irrégulières |
| **Instances réservées** | Réduction contre un engagement de 1 ou 3 ans (standard ou convertible) | Charges stables et prévisibles |
| **Savings Plans** | Jusqu'à **72 %** d'économie contre un engagement de dépense horaire sur 1 ou 3 ans | Charges stables, avec plus de souplesse que les réservations |
| **Instances Spot** | Jusqu'à **90 %** d'économie sur la capacité inutilisée d'AWS, mais l'instance peut être reprise | Charges interruptibles : traitements par lots, tests |
| **Hôtes dédiés** | Un serveur physique réservé au client | Licences liées au matériel, conformité ; l'option la plus chère |

## <RdIcon name="trending-up" /> Mise à l'échelle et répartition de charge

### 📈 Amazon EC2 Auto Scaling

Imaginez un café avec un seul serveur, face à une longue file d'attente : c'est un site web qui plante parce que trop de visiteurs arrivent en même temps.

**EC2 Auto Scaling** résout ce problème en **ajoutant ou supprimant automatiquement des instances** selon la charge. Deux approches existent :

- la mise à l'échelle **dynamique** réagit en temps réel à la demande ;
- la mise à l'échelle **prédictive** anticipe les besoins à partir de l'historique.

Un **groupe Auto Scaling** se règle avec trois paramètres :

1. la **capacité minimale** : le nombre d'instances toujours actives (ici, 1) ;
2. la **capacité souhaitée** : le nombre visé en temps normal (ici, 2) ;
3. la **capacité maximale** : le plafond pour absorber les pics (ici, 4).

![Groupe Auto Scaling : capacité minimale de 1, capacité souhaitée de 2, capacité maximale de 4](../img/auto-scaling.svg)

On démarre avec le minimum nécessaire, et on ne paie que ce qui est réellement utilisé.

### 🎈 Elastic Load Balancing

**Elastic Load Balancing** (ELB) **répartit automatiquement le trafic entrant** entre plusieurs instances EC2. C'est le **point d'entrée unique** d'un groupe Auto Scaling : il reçoit les requêtes et les envoie aux instances disponibles, pour qu'aucune ne soit surchargée.

Reprenons le café : quand il y a peu de clients, quelques caisses suffisent. Quand l'affluence monte, on ouvre plus de caisses (**Auto Scaling**), et un employé oriente chaque client vers la caisse la moins occupée (**Load Balancing**).

> ✅ **À retenir :** **Auto Scaling** ajuste le **nombre** d'instances, **ELB** **répartit** le trafic entre elles. Les deux fonctionnent ensemble.

## <RdIcon name="zap" /> Le calcul serverless

Avec EC2, il faut encore **gérer ses serveurs** : les mettre en service, y charger le code, les maintenir en production. Le **serverless** supprime cette charge : on ne pense plus qu'au **code**, et la capacité s'ajuste toute seule.

### 📘 AWS Lambda

**AWS Lambda** est le service serverless d'AWS. Il exécute du code **sans aucun serveur à gérer**, et ne facture que le **temps d'exécution**.

Son fonctionnement :

1. on **charge son code** dans Lambda ;
2. on définit des **déclencheurs** : un service AWS, une application mobile, une API… ;
3. Lambda **exécute le code uniquement quand il est déclenché** ;
4. la facturation porte sur le **temps d'exécution réel**.

*Exemple : une fonction Lambda redimensionne automatiquement chaque image dès qu'elle est déposée dans un compartiment S3.*

## <RdIcon name="container" /> Les conteneurs sur AWS

Un conteneur empaquette le code et ses dépendances (voir [Virtualisation et conteneurs](./virtualisation)). Deux situations se présentent :

1. **un hôte, quelques conteneurs** : un développeur garantit que l'environnement est le même en développement et en production ;
2. **des centaines d'hôtes, des milliers de conteneurs** : il faut alors surveiller la mémoire, la sécurité et les journaux à grande échelle. C'est le rôle d'un **orchestrateur**.

AWS propose trois services :

| **Service** | **Rôle** |
| --- | --- |
| **Amazon ECS** *(Elastic Container Service)* | L'orchestrateur de conteneurs d'AWS, compatible Docker |
| **Amazon EKS** *(Elastic Kubernetes Service)* | Kubernetes managé par AWS |
| **AWS Fargate** | Moteur de calcul **serverless** pour ECS et EKS : AWS gère les serveurs, on ne paie que les ressources des conteneurs |

## <RdIcon name="clipboard-check" /> À retenir

- Une **région** AWS regroupe plusieurs **zones de disponibilité** isolées ; les données ne quittent pas une région sans accord du client.
- On choisit une région selon la **conformité**, la **proximité**, les **services disponibles** et le **prix**.
- Les **emplacements périphériques** (CloudFront) mettent le contenu en cache près des utilisateurs.
- **EC2** fournit des serveurs virtuels, en cinq familles et cinq modèles de prix (à la demande, réservé, Savings Plans, Spot, hôte dédié).
- **Auto Scaling** ajuste le nombre d'instances, **ELB** répartit le trafic.
- **Lambda** exécute du code sans serveur ; **ECS**, **EKS** et **Fargate** gèrent les conteneurs.
