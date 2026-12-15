---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-ovh" /> OVHcloud
<ais />

## <RdIcon name="info" /> Présentation

**OVHcloud** (OVH jusqu'en 2019) est une entreprise **française** d'hébergement et de cloud, fondée en **1999** par Octave Klaba, et dont le siège est à **Roubaix**. C'est le **premier fournisseur cloud européen**, et l'un des rares acteurs non américains de cette taille.

Ses points forts :

- **Infrastructure propriétaire** : OVHcloud conçoit et assemble lui-même ses serveurs, et exploite **plus de 40 data centers** sur plusieurs continents ;
- **Refroidissement** : un système de **refroidissement liquide** maison, qui limite la consommation d'énergie et d'eau ;
- **Souveraineté** : une entreprise européenne, non soumise au **Cloud Act** américain, avec des offres qualifiées **SecNumCloud** ;
- **Prix** : des tarifs compétitifs et une **bande passante** généralement incluse, sans frais de trafic sortant sur la plupart des offres ;
- **Sécurité** : une protection **anti-DDoS** incluse dans les offres.

### 🔢 Quelques repères

- **Environ 1,6 million de clients** dans le monde ;
- un chiffre d'affaires proche du **milliard d'euros** (993 M€ sur l'exercice 2024, clos fin août), en croissance d'environ **10 %** par an ;
- une croissance portée par le **cloud public**, l'**IA** et les **offres souveraines** ;
- une expansion internationale continue : Inde, Amérique du Nord, Asie-Pacifique.

> 💡 L'incendie du data center **SBG2** de Strasbourg, en mars 2021, a marqué l'histoire de l'entreprise et du secteur. Voir [Les faits marquants du cloud](./faits-marquants).

## <RdIcon name="layout-grid" /> Les offres

### 🏢 Web Cloud

La gamme **Web Cloud** s'adresse aux sites web et aux petites structures :

- l'**hébergement mutualisé** : une solution économique, où les ressources d'un serveur sont partagées entre plusieurs sites ;
- les **noms de domaine**, souvent inclus dans les offres d'hébergement ;
- les services complémentaires : certificats **SSL/TLS**, **sauvegardes** automatiques, outils d'optimisation ;
- des solutions de messagerie (e-mail, Exchange).

### 🖥️ Les serveurs dédiés (Bare Metal)

Un **serveur dédié** est un serveur physique **réservé à un seul client** : toutes ses ressources (processeur, mémoire, stockage) lui appartiennent.

- **Puissance** : aucune ressource partagée avec d'autres clients ;
- **Flexibilité** : configuration matérielle au choix ;
- **Isolation** : un environnement séparé, avec des options de sécurité avancées ;
- **Contrôle total** : le client administre lui-même son serveur.

Plusieurs gammes existent selon les usages : serveurs **Game** (faible latence, pour les serveurs de jeu), serveurs de **stockage** (grande capacité, RAID), serveurs **GPU** (IA, calcul graphique), ainsi que les gammes d'entrée de gamme **Kimsufi** et **So you Start**.

### ☁️ Le Public Cloud

Le **Public Cloud** d'OVHcloud fournit des ressources **à la demande**, facturées **à l'usage**. Il repose sur **[OpenStack](./openstack)**.

- **Instances** : des machines virtuelles de différentes tailles, dont des instances GPU ;
- **Stockage** bloc, objet (compatible **S3**) et archive ;
- **Bases de données managées** : PostgreSQL, MySQL, MongoDB, Redis… ;
- **Kubernetes managé** et registre de conteneurs ;
- **Réseau** : réseaux privés (**vRack**), répartiteurs de charge ;
- **IA** : entraînement de modèles et points d'accès à des modèles d'IA (AI Endpoints).

Le tout se gère depuis l'**espace client**, ou par API et avec Terraform.

### 🔐 Le Hosted Private Cloud

Le **Hosted Private Cloud** est une infrastructure cloud **dédiée et isolée**, pour les entreprises qui ont besoin d'un contrôle et d'une sécurité renforcés :

- **isolation complète** : matériel, ressources et données réservés au client ;
- **personnalisation** du réseau, du stockage et du calcul ;
- **sécurité renforcée** : pare-feu dédiés, contrôle d'accès, chiffrement, audits.

Il est proposé avec plusieurs technologies de virtualisation : **VMware** (VCF), **Nutanix**, ou des solutions open source. Certaines versions sont qualifiées **SecNumCloud** par l'ANSSI.

> 💡 Ne pas confondre avec les **VPS** (serveurs privés virtuels) : un VPS est une machine virtuelle sur un serveur **partagé**, une offre d'entrée de gamme simple et bon marché.

### 👨‍✈️ Les services managés

OVHcloud et son réseau de partenaires proposent de **déléguer l'exploitation** de l'infrastructure :

- **gestion des serveurs** : installation, configuration, surveillance ;
- **bases de données managées** ;
- **sécurité managée** : pare-feu, protection contre les menaces ;
- **optimisation** continue des performances.

L'entreprise gagne du temps, s'appuie sur des experts et réduit ses risques, pour se concentrer sur son cœur de métier.

## <RdIcon name="award" /> Certifications et conformité

OVHcloud détient de nombreuses certifications et attestations :

| **Certification** | **Domaine** |
| --- | --- |
| **ISO 27001**, **27017**, **27018**, **27701** | Sécurité de l'information, sécurité du cloud, protection des données personnelles |
| **SOC 1 / SOC 2** | Rapports d'audit sur les contrôles de sécurité |
| **HDS** | Hébergement de données de santé (France) |
| **SecNumCloud** | Qualification de l'ANSSI pour les clouds de confiance |
| **PCI DSS** | Données de cartes bancaires |
| **CSA STAR** | Registre de la Cloud Security Alliance |
| **Code de conduite CISPE** | Engagement RGPD des fournisseurs d'infrastructure cloud européens |

![Certifications et attestations de conformité d'OVHcloud](../img/ovh-certifications.png)

Plus de détails sur [la page conformité d'OVHcloud](https://www.ovhcloud.com/fr/compliance/).

## <RdIcon name="shield-check" /> Les mesures de sécurité

- **Chiffrement** des données en transit (TLS) et au repos ;
- **Protection anti-DDoS** et pare-feu réseau ;
- **Surveillance continue**, pour détecter les menaces et y réagir vite ;
- **Gestion des identités** : authentification forte, contrôle d'accès (IAM) ;
- **Sensibilisation** régulière du personnel à la sécurité ;
- **Réplication** entre data centers, et **sauvegardes** proposées en option ;
- **Politiques de sécurité** strictes de gestion des données.

> ⚠️ **Attention :** l'incendie de SBG2 l'a rappelé : la **sauvegarde** des données reste de la responsabilité du client si elle n'est pas prévue au contrat. Une sauvegarde hébergée dans le **même data center** que les données ne protège pas d'un sinistre.

## <RdIcon name="clipboard-check" /> À retenir

- **OVHcloud** est un fournisseur **français**, fondé en 1999 à Roubaix, **premier cloud européen**.
- Il fabrique ses propres serveurs et utilise un **refroidissement liquide**.
- Offres : **Web Cloud**, **serveurs dédiés**, **Public Cloud** (basé sur OpenStack), **Hosted Private Cloud**, services managés.
- Atouts : **souveraineté** (non soumis au Cloud Act, offres **SecNumCloud**), anti-DDoS inclus, bande passante incluse.
- Certifications : ISO 27001/27017/27018/27701, SOC, **HDS**, **SecNumCloud**, PCI DSS.
