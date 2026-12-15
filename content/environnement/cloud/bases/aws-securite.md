---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-aws" /> AWS : sécurité, supervision et coûts
<ais />

## <RdIcon name="shield-check" /> La sécurité sur AWS

### 🧑‍🤝‍🧑 AWS IAM

**AWS IAM** *(Identity and Access Management)* contrôle **qui** peut accéder **à quoi** dans un compte AWS. Il repose sur trois notions :

1. **Les identités**
    - un **utilisateur IAM** représente une personne ou une application ;
    - un **groupe IAM** rassemble des utilisateurs qui partagent les mêmes autorisations ;
    - un **rôle IAM** donne des autorisations **temporaires**, à endosser au besoin (par un service, une instance EC2, un utilisateur d'un autre compte).
2. **Les politiques IAM** : des documents JSON qui listent les actions **autorisées ou refusées** sur chaque ressource.
3. **L'authentification multifacteur** (MFA) : un second facteur ajouté au mot de passe.

> ✅ **À retenir :** appliquez le **principe du moindre privilège** : chaque identité ne reçoit que les droits strictement nécessaires. N'utilisez jamais le compte **root** au quotidien, et protégez-le par MFA.

### 📚 AWS Artifact

**AWS Artifact** donne accès aux **documents de conformité** d'AWS. Il comprend deux sections :

1. **Artifact Agreements** : la gestion des **accords** propres à certaines réglementations, comme HIPAA pour les données de santé américaines ;
2. **Artifact Reports** : les **rapports d'auditeurs tiers** qui attestent la conformité d'AWS (certifications ISO, rapports PCI DSS et SOC), avec leur période de validité.

En complément, le **centre de conformité client** d'AWS propose des témoignages, des guides, une liste de contrôle pour les audits et un parcours de formation pour les auditeurs.

### 🗝️ AWS KMS

**AWS KMS** *(Key Management Service)* crée et gère les **clés de chiffrement** utilisées pour chiffrer et déchiffrer les données dans AWS. L'accès aux clés se contrôle finement par les utilisateurs et rôles IAM, et une clé peut être **désactivée** temporairement. Les clés ne quittent jamais KMS.

### 🔥 AWS WAF

**AWS WAF** est un **pare-feu applicatif web**. Il inspecte les requêtes qui arrivent sur les applications, en amont de **CloudFront**, d'un **Application Load Balancer** ou d'**API Gateway**.

Il fonctionne avec des **ACL web** : des listes de règles qui autorisent ou bloquent des requêtes. *Exemple : une application reçoit des requêtes malveillantes ; une ACL web bloque les adresses IP suspectes, tandis que les utilisateurs légitimes gardent leur accès.* WAF peut aussi filtrer les injections SQL, le XSS ou les robots.

### 👮 Amazon Inspector

**Amazon Inspector** **analyse automatiquement les vulnérabilités** des instances EC2, des images de conteneurs et des fonctions Lambda : logiciels obsolètes, failles connues (CVE), exposition réseau non souhaitée. Il fournit une liste de problèmes **classés par gravité**, avec des recommandations de correction.

> ⚠️ **Attention :** selon le **modèle de responsabilité partagée**, la sécurité des applications reste à la charge du client. Inspector aide à la détecter, il ne corrige rien à votre place.

### 💂 Amazon GuardDuty

**Amazon GuardDuty** **détecte les menaces** en continu. Une fois activé, il analyse sans aucun agent à installer les journaux d'AWS : **journaux de flux VPC**, **requêtes DNS**, **événements CloudTrail**… Il repère les comportements suspects : appels depuis une IP malveillante, minage de cryptomonnaie, identifiants compromis.

Chaque menace fait l'objet d'un rapport détaillé dans la console, avec des recommandations. La réponse peut être **automatisée** avec AWS Lambda.

| **Service** | **Question à laquelle il répond** |
| --- | --- |
| **IAM** | Qui a le droit de faire quoi ? |
| **KMS** | Qui détient et utilise les clés de chiffrement ? |
| **WAF** | Cette requête web doit-elle passer ? |
| **Inspector** | Mes ressources ont-elles des vulnérabilités ? |
| **GuardDuty** | Une activité malveillante est-elle en cours ? |
| **Artifact** | Comment prouver la conformité d'AWS ? |

## <RdIcon name="activity" /> Supervision et audit

### ⌚ Amazon CloudWatch

**Amazon CloudWatch** est le service de **supervision** d'AWS. Il collecte les **métriques** des ressources (utilisation processeur, trafic réseau, latence…), les affiche sous forme de graphiques et déclenche des **alarmes** quand un seuil est franchi.

Une alarme peut lancer une **action automatique**. *Exemple : arrêter une instance EC2 dont l'utilisation processeur reste très basse, pour éviter de payer pour rien.*

Les **tableaux de bord** CloudWatch centralisent la surveillance de toutes les ressources, avec des vues personnalisées selon les applications ou les besoins métier.

![Tableau de bord Amazon CloudWatch](../img/cloudwatch-tableau-de-bord.png)

### 📱 AWS CloudTrail

**AWS CloudTrail** enregistre **tous les appels d'API** effectués sur un compte : l'identité de l'appelant, l'heure, l'adresse IP source, l'action effectuée. C'est le **journal d'audit** du compte. L'historique se filtre par date, utilisateur, type de ressource ou action.

*Exemple : un administrateur découvre un nouvel utilisateur IAM, Mary, sans savoir qui l'a créé. Dans l'historique CloudTrail, il filtre sur l'action `CreateUser` et trouve :*

| **Question** | **Réponse** |
| --- | --- |
| **Quoi ?** | Un nouvel utilisateur IAM, Mary, a été créé |
| **Qui ?** | L'utilisateur IAM John |
| **Quand ?** | Le 1er janvier 2020 à 9 h |
| **Comment ?** | Depuis la console de gestion AWS |

**CloudTrail Insights**, une option, détecte automatiquement les **activités inhabituelles**, comme un nombre anormal d'instances EC2 lancées.

> ✅ **À retenir :** **CloudWatch** répond à « comment vont mes ressources ? », **CloudTrail** à « qui a fait quoi, et quand ? ».

## <RdIcon name="wallet" /> Tarification et gestion des coûts

### 💳 Les principes de tarification

AWS facture selon trois principes :

- **paiement à l'utilisation** : on paie la consommation réelle, sans engagement ;
- **remises sur engagement** : jusqu'à **72 %** d'économie avec les instances réservées ou les Savings Plans, par rapport aux tarifs à la demande ;
- **remises sur volume** : le prix unitaire baisse quand la consommation augmente (par exemple pour le stockage S3).

Le **calculateur de prix AWS** *(AWS Pricing Calculator)* estime le coût d'une architecture avant de la déployer. On y compare les configurations (système d'exploitation, mémoire, entrées/sorties), les régions et les types d'instances, et on regroupe les estimations par centre de coûts. Les estimations s'enregistrent et se partagent.

![Le calculateur de prix AWS](../img/aws-calculateur-prix.png)

### 🏦 AWS Budgets et Cost Explorer

**AWS Budgets** fixe des **budgets** et envoie des **alertes** quand la consommation, réelle ou prévue, dépasse un seuil. *Exemple : pour un budget EC2 de 200 USD par mois, une alerte à 100 USD permet de réagir à temps.* Le tableau de bord compare l'utilisation réelle et prévisionnelle au montant budgété.

**AWS Cost Explorer** **visualise et analyse les coûts** dans le temps : services les plus chers, évolution mois par mois, détail par type d'instance… Ses filtres aident à comprendre d'où viennent les dépenses et à planifier le budget.

### 🏬 AWS Marketplace

**AWS Marketplace** est un catalogue de milliers de logiciels proposés par des **éditeurs indépendants** (ISV), prêts à tourner sur AWS. On y trouve, teste et achète des solutions, avec pour chacune la tarification, le support et les avis clients.

Le catalogue se parcourt par **secteur d'activité** (santé, finance…) et par **catégorie** : infrastructure, DevOps, données, machine learning, IoT, applications métier, services professionnels.

## <RdIcon name="graduation-cap" /> Les certifications AWS

AWS propose des certifications qui valident les compétences cloud, pour différents rôles et niveaux. Elles renforcent la crédibilité technique, ouvrent des opportunités de carrière et donnent accès à une communauté mondiale.

| **Niveau** | **Exemples de certifications** |
| --- | --- |
| **Fondamental** | Cloud Practitioner, AI Practitioner |
| **Associé** | Solutions Architect, Developer, CloudOps Engineer *(ex-SysOps Administrator)*, Data Engineer, Machine Learning Engineer |
| **Professionnel** | Solutions Architect Professional, DevOps Engineer Professional |
| **Spécialité** | Security, Advanced Networking |

Le catalogue évolue régulièrement : consultez la [liste officielle](https://aws.amazon.com/fr/certification/) avant de choisir.

Pour se préparer, AWS fournit des guides d'examen, des cours en ligne (AWS Skill Builder), des laboratoires pratiques et des **examens blancs**. Les certifications sont valables **3 ans** : il faut ensuite les renouveler.

## <RdIcon name="clipboard-check" /> À retenir

- **IAM** gère les identités et les droits (utilisateurs, groupes, rôles, politiques, MFA), selon le **moindre privilège**.
- **KMS** gère les clés de chiffrement, **WAF** filtre le trafic web, **Inspector** cherche les vulnérabilités, **GuardDuty** détecte les menaces.
- **Artifact** fournit les rapports de conformité d'AWS.
- **CloudWatch** supervise les ressources ; **CloudTrail** journalise chaque appel d'API.
- Les coûts se maîtrisent avec le **calculateur de prix**, **Budgets** et **Cost Explorer**.
- Les certifications AWS vont du niveau **fondamental** au niveau **spécialité**, et se renouvellent tous les 3 ans.
